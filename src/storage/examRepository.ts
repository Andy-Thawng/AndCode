import {db,validateProfile,type AndCodeDB} from './database'
import {eligible,defaultFilters,shuffle,sessionSchema,unfinished,type ExamSession} from '../domain/study'
import {miniPlan,type ExamPlanId} from '../domain/examPlan'
import {assignmentCounts,selectAssessment} from '../domain/assessment'
import {dayKey} from '../domain/preferences'
export function remainingSeconds(s:ExamSession,now=Date.now()){return Math.max(0,Math.ceil((Date.parse(s.deadline)-now)/1000))}
export function clockLabel(seconds:number){const n=Math.max(0,Math.floor(seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
export async function startExam(planId:ExamPlanId,database=db,clock?:number,expectedProfileId?:string):Promise<ExamSession>{
 const plan=miniPlan(planId)
 if(!plan)throw Error('Unknown timed practice format.')
 const questions=eligible({...defaultFilters,subject:plan.subject})
 if(questions.length<plan.count)throw Error('Insufficient unique pilot questions for this format.')
 return database.transaction('rw',database.profiles,database.sessions,async()=>{
  const now=clock??Date.now()
  const p=validateProfile(await database.profiles.get('personal'))
  if(expectedProfileId!==undefined&&p.profileId!==expectedProfileId)throw Error('Study data was replaced. Reopen the latest state.')
  const rows=(await database.sessions.where('profileId').equals(p.profileId).toArray()).map(v=>sessionSchema.parse(v))
  for(const s of rows){if(s.kind==='exam'&&s.status==='active'&&now>=Date.parse(s.deadline))await database.sessions.put(finalizeExam(s,now))}
  if(rows.some(s=>s.kind!=='learn'&&unfinished(s)&&!(s.kind==='exam'&&now>=Date.parse(s.deadline))))throw Error('Finish or resume your existing practice, review or timed session first.')
  const assessment=selectAssessment(planId,questions,assignmentCounts(rows))
  const startedAt=new Date(now).toISOString()
  const row=sessionSchema.parse({id:crypto.randomUUID(),profileId:p.profileId,kind:'exam',status:'active',classification:'pilot',revision:0,startedAt,updatedAt:startedAt,endedAt:null,planId,deadline:new Date(now+plan.seconds*1000).toISOString(),finishReason:null,position:0,slots:assessment.questions.map(question=>({question,optionOrder:shuffle(question.options.map(o=>o.id)),selected:null,answer:null,skipped:false,flagged:false})),calibration:assessment.calibration}) as ExamSession
  await database.sessions.add(row);return row
 })
}
export function finalizeExam(s:ExamSession,now:number):ExamSession{
 const expired=now>=Date.parse(s.deadline)
 const endedAt=expired?s.deadline:new Date(Math.max(now,Date.parse(s.startedAt))).toISOString()
 return sessionSchema.parse({...s,status:'completed',revision:s.revision+1,updatedAt:new Date(now).toISOString(),endedAt,finishReason:expired?'expired':'manual',slots:s.slots.map(slot=>({...slot,skipped:slot.selected===null,answer:slot.selected===null?null:{optionId:slot.selected,correct:slot.selected===slot.question.correctOptionId,submittedAt:endedAt,day:dayKey(new Date(endedAt))}}))}) as ExamSession
}
export type ExamAction={type:'select',optionId:string|null}|{type:'goto',position:number}|{type:'flag',flagged:boolean}|{type:'submit'}|{type:'expire'}
export async function actExam(id:string,revision:number,action:ExamAction,database:AndCodeDB=db,clock?:number,expectedProfileId?:string):Promise<ExamSession>{
 return database.transaction('rw',database.profiles,database.sessions,async()=>{
  const now=clock??Date.now()
  const p=validateProfile(await database.profiles.get('personal')),s=sessionSchema.parse(await database.sessions.get(id))
  if(s.kind!=='exam'||s.profileId!==p.profileId||expectedProfileId!==undefined&&p.profileId!==expectedProfileId)throw Error('Timed session not available.')
  if(s.status==='completed')return s
  // Deadline wins over stale tab or UI action. Never apply an expired answer change.
  if(now>=Date.parse(s.deadline)){const row=finalizeExam(s,now);await database.sessions.put(row);return row}
  if(action.type==='expire')return s
  if(s.revision!==revision)throw Error('Session changed in another view. Reopen the latest saved state.')
  if(action.type==='submit'){const row=finalizeExam(s,now);await database.sessions.put(row);return row}
  const slot=s.slots[s.position]
  if(action.type==='select'){
   if(action.optionId!==null&&!slot.optionOrder.includes(action.optionId))throw Error('Invalid answer option.')
   slot.selected=action.optionId
  }else if(action.type==='goto'){
   if(!Number.isInteger(action.position)||action.position<0||action.position>=s.slots.length)throw Error('Invalid question position.')
   s.position=action.position
  }else if(action.type==='flag')slot.flagged=action.flagged
  s.revision++;s.updatedAt=new Date(now).toISOString()
  const row=sessionSchema.parse(s) as ExamSession;await database.sessions.put(row);return row
 })
}
