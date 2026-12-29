import {z} from 'zod'
import {pilotSchema,questionSchema,type Question} from '../content/schema'
import {catalog,questionCandidates,lessonCompletionKey,revisedQuestionIds} from '../content/repository'
import {miniPlan,planIds,isLegacyPlan} from './examPlan'
import {calibrationVersion,matchesBlueprint} from './assessment'
import {dayKey} from './preferences'
const time=z.iso.datetime()
const status=z.enum(['active','paused','completed','abandoned'])
const base={id:z.uuid(),profileId:z.uuid(),status,classification:z.literal('pilot'),revision:z.number().int().nonnegative(),startedAt:time,updatedAt:time,endedAt:time.nullable()}
const answer=z.object({optionId:z.string(),correct:z.boolean(),submittedAt:time,day:z.iso.date()}).strict()
const slot=z.object({question:questionSchema,optionOrder:z.array(z.string()).min(2),selected:z.string().nullable(),answer:answer.nullable(),skipped:z.boolean()}).strict()
export const filtersSchema=z.object({subject:z.enum(['all','A','B']),module:z.string(),lesson:z.string(),difficulty:z.enum(['all','F','I','A','I/stretch'])}).strict()
export type Filters=z.infer<typeof filtersSchema>
export const defaultFilters:Filters={subject:'all',module:'all',lesson:'all',difficulty:'all'}
const learning=z.object({...base,kind:z.literal('learn'),pilot:pilotSchema,position:z.number().int().nonnegative(),furthest:z.number().int().nonnegative(),hints:z.number().int().nonnegative(),solution:z.boolean()}).strict()
export const reviewTypes=['daily','mistakes','bookmarks','custom'] as const
export type ReviewType=typeof reviewTypes[number]
const practice=z.object({...base,kind:z.literal('practice'),mode:z.literal('review').optional(),reviewType:z.enum(reviewTypes).optional(),filters:filtersSchema,position:z.number().int().nonnegative(),slots:z.array(slot).min(1).max(100)}).strict()
const examSlot=slot.extend({flagged:z.boolean()}).strict()
const exam=z.object({...base,kind:z.literal('exam'),status:z.enum(['active','completed']),planId:z.enum(planIds),deadline:z.iso.datetime(),finishReason:z.enum(['manual','expired']).nullable(),position:z.number().int().nonnegative(),slots:z.array(examSlot).min(1).max(100),calibration:z.object({version:z.literal(calibrationVersion),priorAssignedIds:z.array(z.string()).max(100)}).strict().optional()}).strict()
export const sessionSchema=z.discriminatedUnion('kind',[learning,practice,exam]).superRefine((s,ctx)=>{
 const fail=()=>ctx.addIssue({code:'custom',message:'Inconsistent study session'})
 if((s.status==='completed'||s.status==='abandoned')!==Boolean(s.endedAt))fail()
 if(s.kind==='learn'){
  const last=s.pilot.sections.length+2
  if(s.position>s.furthest||s.furthest>last||s.hints>s.pilot.guided.hints.length||s.status==='completed'&&s.furthest!==last)fail()
 }else if(s.kind==='exam'){
  const plan=miniPlan(s.planId)
  if(!plan||s.slots.length!==plan.count||Date.parse(s.deadline)!==Date.parse(s.startedAt)+plan.seconds*1000||s.position>=s.slots.length||new Set(s.slots.map(x=>x.question.id)).size!==s.slots.length)fail()
  if(!s.calibration&&!isLegacyPlan(s.planId))fail()
  if(s.calibration){
   const ids=s.calibration.priorAssignedIds
   if(!matchesBlueprint(s.planId,s.slots.map(x=>x.question))||new Set(ids).size!==ids.length||ids.some(id=>!s.slots.some(x=>x.question.id===id)))fail()
  }
  if((s.status==='completed')!==Boolean(s.finishReason)||s.endedAt&&Date.parse(s.endedAt)>Date.parse(s.deadline)||s.endedAt&&Date.parse(s.endedAt)<Date.parse(s.startedAt)||s.finishReason==='expired'&&s.endedAt!==s.deadline)fail()
  for(const x of s.slots){
   const ids=x.question.options.map(o=>o.id)
   if(x.question.lessonId[0]!==plan?.subject||ids.length!==x.optionOrder.length||new Set(x.optionOrder).size!==ids.length||x.optionOrder.some(o=>!ids.includes(o))||x.selected!==null&&!ids.includes(x.selected)||!ids.includes(x.question.correctOptionId))fail()
   if(s.status==='active'&&(x.answer||x.skipped)||s.status==='completed'&&(x.selected===null?!x.skipped||!!x.answer:x.skipped||!x.answer||x.answer.optionId!==x.selected||x.answer.correct!==(x.selected===x.question.correctOptionId)||x.answer.submittedAt!==s.endedAt||dayKey(new Date(x.answer.submittedAt))!==x.answer.day))fail()
  }
 }else{
  if(Boolean(s.mode)!==Boolean(s.reviewType))fail()
  if(s.position>=s.slots.length||new Set(s.slots.map(x=>x.question.id)).size!==s.slots.length)fail()
  s.slots.forEach((x,i)=>{
   const ids=x.question.options.map(o=>o.id)
   if(ids.length!==x.optionOrder.length||new Set(x.optionOrder).size!==ids.length||x.optionOrder.some(o=>!ids.includes(o))||x.selected!==null&&!ids.includes(x.selected))fail()
   if(x.answer&&(x.skipped||x.selected!==x.answer.optionId||x.answer.correct!==(x.answer.optionId===x.question.correctOptionId)||dayKey(new Date(x.answer.submittedAt))!==x.answer.day))fail()
   if(i<s.position&&!x.answer&&!x.skipped||i>s.position&&(x.answer||x.skipped||x.selected)||s.status==='completed'&&!x.answer&&!x.skipped)fail()
  })
 }
})
export type StudySession=z.infer<typeof sessionSchema>
export type LearningSession=Extract<StudySession,{kind:'learn'}>
export type PracticeSession=Extract<StudySession,{kind:'practice'}>
export type ExamSession=Extract<StudySession,{kind:'exam'}>
export const unfinished=(s:StudySession)=>s.status==='active'||s.status==='paused'
export const resumeUrl=(s:StudySession)=>s.kind==='learn'?'/learn/lesson/'+s.pilot.id:s.kind==='exam'?'/exams/session/'+s.id:(s.mode==='review'?'/review/session/':'/practice/session/')+s.id
export function eligible(f:Filters,revisedOnly=false):Question[]{
 return questionCandidates(f.subject,f.module,f.lesson).filter(q=>(!revisedOnly||revisedQuestionIds.has(q.id))&&(f.subject==='all'||q.lessonId[0]===f.subject)&&(f.module==='all'||q.lessonId.split('.')[0]===f.module)&&(f.lesson==='all'||q.lessonId===f.lesson)&&(f.difficulty==='all'||q.difficulty===f.difficulty))
}
export function shuffle<T>(items:T[]):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function results(s:PracticeSession|ExamSession){
 const answered=s.slots.filter(x=>x.answer).length,correct=s.slots.filter(x=>x.answer?.correct).length
 return {total:s.slots.length,answered,correct,incorrect:answered-correct,unanswered:s.slots.length-answered,raw:Math.round(100*correct/s.slots.length),accuracy:answered?Math.round(100*correct/answered):null}
}
export function metrics(sessions:StudySession[],today=dayKey()){
 const attempts=sessions.flatMap(s=>s.kind!=='learn'?s.slots.flatMap((x,i)=>x.answer?[{...x.answer,key:x.question.id+'@'+x.question.version,id:x.question.id,lessonId:x.question.lessonId,mode:s.kind==='exam'?'exam':s.mode??'practice',tie:s.id+':'+i}]:[]):[]).sort((a,b)=>a.submittedAt.localeCompare(b.submittedAt)||a.tie.localeCompare(b.tie))
 const first=new Map<string,typeof attempts[number]>(),latest=new Map<string,typeof attempts[number]>()
 attempts.forEach(a=>{if(!first.has(a.key))first.set(a.key,a);latest.set(a.key,a)})
 const completed=new Set(sessions.flatMap(s=>s.kind==='learn'&&s.status==='completed'?[lessonCompletionKey(s.pilot.id,s.pilot.version)]:[]))
 const currentCompleted=(catalog?.pilots??[]).filter(p=>completed.has(p.id+'@'+p.version))
 const percent=(m:Map<string,typeof attempts[number]>)=>m.size?Math.round(100*[...m.values()].filter(a=>a.correct).length/m.size):null
 return {answered:attempts.length,distinct:first.size,today:new Set(attempts.filter(a=>a.day===today).map(a=>a.id)).size,firstAccuracy:percent(first),latestAccuracy:percent(latest),completed:currentCompleted.length,completedIds:currentCompleted.map(p=>p.id),days:new Set(attempts.map(a=>a.day)).size,attempts}
}
