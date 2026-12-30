import {catalog,questionCandidates} from '../content/repository'
import {miniPlan} from './examPlan'
import type {ExamSession,StudySession} from './study'
import {dayKey} from './preferences'

export type SubjectFilter='all'|'A'|'B'
type Attempt={key:string,moduleId:string,day:string,at:string,tie:string,correct:boolean}
export type TopicEvidence={id:string,title:string,subject:'A'|'B',available:number,seen:number,firstCorrect:number,latestCorrect:number,firstAccuracy:number|null,latestAccuracy:number|null,missing:number,wrong:number,state:'Not assessed'|'Limited evidence'|'Needs attention'|'Developing'|'Higher accuracy'}
export const PRACTICE_TARGET=70
export const MIN_TOPIC_SAMPLE=3
const pct=(n:number,d:number)=>d?Math.round(100*n/d):null
const key=(q:{id:string,version:string})=>q.id+'@'+q.version
const bank=questionCandidates('all','all','all')
const current=new Map(bank.map(q=>[key(q),q]))
const supply=new Map<string,number>()
for(const q of bank){const id=q.lessonId.split('.')[0];supply.set(id,(supply.get(id)??0)+1)}
const sorted=(a:Attempt,b:Attempt)=>a.at.localeCompare(b.at)||a.tie.localeCompare(b.tie)
export function timedEvidence(s:ExamSession){
 const plan=miniPlan(s.planId)!
 const total=s.slots.length,answered=s.slots.filter(x=>x.answer).length,correct=s.slots.filter(x=>x.answer?.correct).length
 const prior=s.calibration?new Set(s.calibration.priorAssignedIds):null
 const unseen=prior?s.slots.filter(x=>!prior.has(x.question.id)):null
 const elapsed=Math.max(0,Math.min(plan.seconds,(Date.parse(s.endedAt!)-Date.parse(s.startedAt))/1000))
 return {id:s.id,planId:s.planId,title:plan.title,subject:plan.subject,day:dayKey(new Date(s.endedAt!)),at:s.endedAt!,total,answered,correct,raw:100*correct/total,elapsed,limit:plan.seconds,calibrated:!!s.calibration,current:s.slots.every(x=>current.has(key(x.question))),fresh:unseen?.length??null,freshCorrect:unseen?.filter(x=>x.answer?.correct).length??null,expired:s.finishReason==='expired'}
}
export type TimedEvidence=ReturnType<typeof timedEvidence>
// A transparent practice target, not a pass probability, qualification or official scaled score.
export function readiness(exams:readonly TimedEvidence[],subject:'A'|'B'){
 const full=exams.filter(e=>e.subject===subject&&e.planId===(subject==='A'?'a60':'b20')&&e.calibrated&&e.current)
 const recent=full.slice(0,2)
 const fresh=recent.reduce((n,e)=>n+(e.fresh??0),0)
 const freshCorrect=recent.reduce((n,e)=>n+(e.freshCorrect??0),0)
 const enoughFresh=fresh>=(subject==='A'?10:4)
 const status=recent.length<2||!enoughFresh?'Building evidence':recent.every(e=>e.raw>=PRACTICE_TARGET)&&100*freshCorrect/fresh>=PRACTICE_TARGET?'Practice target met':'Needs more practice'
 return {subject,count:full.length,recent,fresh,freshCorrect,status,minimumFresh:subject==='A'?10:4,target:PRACTICE_TARGET}
}
export function analytics(sessions:readonly StudySession[],subject:SubjectFilter='all',today=dayKey()){
 const attempts:Attempt[]=[]
 for(const s of sessions){
  if(s.kind==='learn'||s.kind==='exam'&&s.status!=='completed'||s.kind==='practice'&&s.mode==='review')continue
  s.slots.forEach((slot,i)=>{
   const q=current.get(key(slot.question))
   if(!slot.answer||!q||subject!=='all'&&q.lessonId[0]!==subject)return
   attempts.push({key:key(q),moduleId:q.lessonId.split('.')[0],day:slot.answer.day,at:slot.answer.submittedAt,tie:s.id+':'+i,correct:slot.answer.correct})
  })
 }
 attempts.sort(sorted)
 const first=new Map<string,Attempt>(),latest=new Map<string,Attempt>()
 for(const a of attempts){if(!first.has(a.key))first.set(a.key,a);latest.set(a.key,a)}
 const byModule=new Map<string,{seen:number,firstCorrect:number,latestCorrect:number}>()
 for(const [k,a] of first){const m=byModule.get(a.moduleId)??{seen:0,firstCorrect:0,latestCorrect:0};m.seen++;m.firstCorrect+=Number(a.correct);m.latestCorrect+=Number(latest.get(k)!.correct);byModule.set(a.moduleId,m)}
 const topics:TopicEvidence[]=(catalog?.modules??[]).filter(m=>subject==='all'||m.subject===subject).map(m=>{
  const available=supply.get(m.id)??0,{seen,firstCorrect,latestCorrect}=byModule.get(m.id)??{seen:0,firstCorrect:0,latestCorrect:0}
  const ratio=seen?100*latestCorrect/seen:0
  const state:TopicEvidence['state']=!seen?'Not assessed':seen<MIN_TOPIC_SAMPLE?'Limited evidence':ratio<60?'Needs attention':ratio<80?'Developing':'Higher accuracy'
  return {id:m.id,title:m.title,subject:m.subject,available,seen,firstCorrect,latestCorrect,firstAccuracy:pct(firstCorrect,seen),latestAccuracy:pct(latestCorrect,seen),missing:Math.max(0,available-seen),wrong:seen-latestCorrect,state}
 })
 // Prioritize observed misses, then gaps. Never call unassessed content a weakness.
 const priority=(t:TopicEvidence)=>t.state==='Needs attention'?0:t.wrong>0?1:t.seen===0?2:t.missing>0?3:4
 const recommendations=topics.filter(t=>t.available>0&&(t.wrong>0||t.missing>0)).sort((a,b)=>priority(a)-priority(b)||b.wrong-a.wrong||a.seen/a.available-b.seen/b.available||a.id.localeCompare(b.id)).slice(0,3)
 const exams=sessions.filter((s):s is ExamSession=>s.kind==='exam'&&s.status==='completed').map(timedEvidence).sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id))
 const dates=Array.from({length:7},(_,i)=>new Date(Date.parse(today+'T00:00:00Z')-(6-i)*86400000).toISOString().slice(0,10))
 const daily=dates.map(day=>{const rows=[...first.values()].filter(a=>a.day===day);return {day,seen:rows.length,correct:rows.filter(a=>a.correct).length}})
 return {topics,recommendations,exams:exams.filter(e=>subject==='all'||e.subject===subject),readiness:(['A','B'] as const).filter(s=>subject==='all'||s===subject).map(s=>readiness(exams,s)),daily,distinct:first.size,available:topics.reduce((n,t)=>n+t.available,0),firstAccuracy:pct([...first.values()].filter(a=>a.correct).length,first.size),latestAccuracy:pct([...latest.values()].filter(a=>a.correct).length,latest.size),attempts:attempts.length}
}
