import {catalog,questionCandidates} from '../content/repository'
import {dayKey} from './preferences'
import {timedEvidence,type SubjectFilter} from './analytics'
import type {ExamSession,StudySession} from './study'

export type WindowDays=7|14|30
const bank=questionCandidates('all','all','all')
const current=new Map(bank.map(q=>[q.id,q]))
const percent=(correct:number,total:number)=>total?Math.round(1000*correct/total)/10:null
const dayOffset=(day:string,offset:number)=>new Date(Date.parse(day+'T00:00:00Z')+offset*86400000).toISOString().slice(0,10)
export function validDay(day:string){return /^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day+'T00:00:00Z'))&&dayOffset(day,0)===day}
type Attempt={id:string,key:string,day:string,at:string,tie:string,correct:boolean,firstAssigned:boolean,level:string,objectives:string[],moduleId:string}
const objectiveKey=(lessonId:string,objectiveId:string)=>lessonId+':'+objectiveId
const order=(a:Attempt,b:Attempt)=>a.at.localeCompare(b.at)||a.tie.localeCompare(b.tie)
const inWindow=(day:string,from:string,to:string)=>day>=from&&day<=to

// Read-only analysis of the saved history. "First assigned" considers ALL
// prior allocated IDs, including review, unanswered, and historical versions.
// It never implies the learner has not encountered the question elsewhere.
export function evaluateLearning(sessions:readonly StudySession[],end:string,days:WindowDays,subject:SubjectFilter='all'){
 if(!validDay(end)||![7,14,30].includes(days)||!['all','A','B'].includes(subject))throw Error('Choose a valid evaluation period.')
 if(sessions.some(s=>s.kind==='exam'&&s.status==='active'))return null
 const matches=(id:string)=>subject==='all'||id[0]===subject
 const firstAssignments=new Map<string,{time:string,sessionId:string,ambiguous:boolean}>()
 for(const s of sessions)if(s.kind!=='learn')for(const slot of s.slots){
  const id=slot.question.id,old=firstAssignments.get(id)
  if(!old||s.startedAt<old.time)firstAssignments.set(id,{time:s.startedAt,sessionId:s.id,ambiguous:false})
  else if(s.startedAt===old.time&&s.id!==old.sessionId)old.ambiguous=true
 }
 const attempts:Attempt[]=[]
 for(const s of sessions){
  if(s.kind==='learn'||s.kind==='exam'&&s.status!=='completed'||s.kind==='practice'&&s.mode==='review')continue
  for(const [i,slot] of s.slots.entries()){
   const q=current.get(slot.question.id),a=slot.answer
   if(!a||!q||q.version!==slot.question.version||!matches(q.id))continue
   const assignment=firstAssignments.get(q.id)!
   // Only an answer in the earliest allocation can count as first-assigned.
   // If assignment times tie across devices, conservatively treat as repeated.
   attempts.push({id:q.id,key:q.id+'@'+q.version,at:a.submittedAt,day:a.day,tie:s.id+':'+i,correct:a.correct,firstAssigned:!assignment.ambiguous&&assignment.sessionId===s.id,level:q.difficulty,objectives:q.objectiveIds.map(o=>objectiveKey(q.lessonId,o)),moduleId:q.lessonId.split('.')[0]})
  }
 }
 attempts.sort(order)
 const lessons=(catalog?.pilots??[]).filter(p=>matches(p.id))
 const objectiveKeys=new Set(lessons.flatMap(p=>p.objectives.map(o=>objectiveKey(p.id,o.id))))
 const questionCount=bank.filter(q=>matches(q.id)).length
 const timed=sessions.filter((s):s is ExamSession=>s.kind==='exam'&&s.status==='completed').map(timedEvidence)
   .filter(e=>subject==='all'||e.subject===subject).sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id))
 const span=(from:string,to:string)=>{
  const rows=attempts.filter(a=>inWindow(a.day,from,to))
  const fresh=rows.filter(a=>a.firstAssigned),latest=new Map<string,Attempt>(),prior=new Map<string,Attempt>()
  for(const a of attempts){if(a.day<from)prior.set(a.key,a);else if(inWindow(a.day,from,to))latest.set(a.key,a)}
  const pairs=[...latest].flatMap(([key,a])=>prior.has(key)?[{previous:prior.get(key)!,recent:a}]:[])
  const counts=(xs:Attempt[])=>({total:xs.length,correct:xs.filter(a=>a.correct).length,accuracy:percent(xs.filter(a=>a.correct).length,xs.length)})
  const objectiveSeen=new Set(rows.flatMap(a=>a.objectives).filter(k=>objectiveKeys.has(k)))
  const lessonVersions=new Map(lessons.map(p=>[p.id,p.version]))
  const completed=new Set(sessions.flatMap(s=>s.kind==='learn'&&s.status==='completed'&&s.endedAt&&lessonVersions.get(s.pilot.id)===s.pilot.version&&inWindow(dayKey(new Date(s.endedAt)),from,to)?[s.pilot.id]:[]))
  return {from,to,activeDays:new Set(rows.map(a=>a.day)).size,independentAttempts:rows.length,distinct:latest.size,
   fresh:counts(fresh),repeated:counts(rows.filter(a=>!a.firstAssigned)),
   paired:{total:pairs.length,improved:pairs.filter(p=>!p.previous.correct&&p.recent.correct).length,regressed:pairs.filter(p=>p.previous.correct&&!p.recent.correct).length,unchanged:pairs.filter(p=>p.previous.correct===p.recent.correct).length},
   byDifficulty:['F','I','I/stretch','A'].map(level=>({level,...counts(fresh.filter(a=>a.level===level))})),
   objectiveSeen:objectiveSeen.size,objectiveTotal:objectiveKeys.size,
   lessonsRead:completed.size,lessonTotal:lessons.length,
   timed:timed.filter(e=>inWindow(e.day,from,to))
  }
 }
 const recentStart=dayOffset(end,1-days),baselineEnd=dayOffset(end,-days),baselineStart=dayOffset(end,1-2*days)
 const baseline=span(baselineStart,baselineEnd),recent=span(recentStart,end)
 const throughEnd=attempts.filter(a=>a.day<=end)
 const covered=new Set(throughEnd.flatMap(a=>a.objectives))
 const gaps=(catalog?.modules??[]).filter(m=>matches(m.id)).map(m=>{
  const objectives=lessons.filter(p=>p.id.startsWith(m.id+'.')).flatMap(p=>p.objectives.map(o=>objectiveKey(p.id,o.id)))
  const seen=objectives.filter(o=>covered.has(o)).length
  return {id:m.id,title:m.title,total:objectives.length,seen,missing:objectives.length-seen}
 }).filter(m=>m.missing>0).sort((a,b)=>b.missing-a.missing||a.id.localeCompare(b.id))
 const sufficient=baseline.fresh.total>=10&&recent.fresh.total>=10
 return {subject,days,end,bankQuestions:questionCount,bankObjectives:objectiveKeys.size,baseline,recent,
  freshDelta:sufficient?Math.round((recent.fresh.accuracy!-baseline.fresh.accuracy!)*10)/10:null,
  minimumFirstAssigned:10,objectiveGaps:gaps,observedQuestionIds:new Set(throughEnd.map(a=>a.id)).size}
}
export type LearningEvaluation=NonNullable<ReturnType<typeof evaluateLearning>>
