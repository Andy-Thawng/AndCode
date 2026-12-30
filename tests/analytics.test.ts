import 'fake-indexeddb/auto'
import {describe,it,expect,beforeEach,afterEach} from 'vitest'
import {analytics,readiness,timedEvidence,type TimedEvidence} from '../src/domain/analytics'
import {questionCandidates} from '../src/content/repository'
import {defaultFilters,type PracticeSession,type ExamSession} from '../src/domain/study'
import {AndCodeDB,openProfile} from '../src/storage/database'
import {startExam,finalizeExam} from '../src/storage/examRepository'
import {dayKey} from '../src/domain/preferences'
const qs=questionCandidates('all','B02','all')
const t=Date.parse('2026-12-29T10:00:00Z'),today=dayKey(new Date(t))
const fake=(question:typeof qs[number],correct:boolean,offset=0,review=false):PracticeSession=>{
 const at=new Date(t+offset).toISOString(),opt=correct?question.correctOptionId:question.options.find(o=>o.id!==question.correctOptionId)!.id
 return {id:crypto.randomUUID(),profileId:crypto.randomUUID(),kind:'practice',classification:'pilot',status:'completed',revision:1,startedAt:at,updatedAt:at,endedAt:at,position:0,filters:defaultFilters,...(review?{mode:'review',reviewType:'mistakes'} as const:{}),slots:[{question,optionOrder:question.options.map(o=>o.id),selected:opt,answer:{optionId:opt,correct,submittedAt:at,day:dayKey(new Date(at))},skipped:false}]}
}
let db:AndCodeDB
beforeEach(async()=>{db=new AndCodeDB('analytics-'+crypto.randomUUID());await openProfile(db)})
afterEach(async()=>{await db.delete()})
describe('performance analytics',()=>{
 it('shows unknown accuracy and no readiness claim for empty history',()=>{
  const a=analytics([],'all',today)
  expect(a.available).toBe(1000);expect(a.topics).toHaveLength(28);expect(a.firstAccuracy).toBeNull();expect(a.latestAccuracy).toBeNull()
  expect(a.readiness.every(r=>r.status==='Building evidence')).toBe(true)
  expect(a.topics.every(t=>t.state==='Not assessed')).toBe(true)
  expect(a.recommendations).toHaveLength(3)
 })
 it('separates first/latest, excludes review, old versions and unsubmitted selections',()=>{
  const older={...qs[1],version:'0.0.1'}
  const draft=fake(qs[2],true);draft.slots[0].answer=null;draft.status='active';draft.endedAt=null
  const a=analytics([fake(qs[0],false),fake(qs[0],true,1000),fake(qs[1],false,2000,true),fake(older,true),draft],'B',today)
  expect(a.available).toBe(250);expect(a.distinct).toBe(1);expect(a.attempts).toBe(2);expect(a.firstAccuracy).toBe(0);expect(a.latestAccuracy).toBe(100)
  expect(a.topics.find(x=>x.id==='B02')).toMatchObject({seen:1,firstCorrect:0,latestCorrect:1,state:'Limited evidence'})
  expect(a.daily.at(-1)).toEqual({day:today,seen:1,correct:0})
  expect(analytics([fake(qs[0],true)],'A',today).distinct).toBe(0)
 })
 it('prioritizes actual misses with enough evidence rather than calling untested topics weak',()=>{
  const a=analytics(qs.slice(0,3).map(q=>fake(q,false)),'B',today)
  expect(a.recommendations[0]).toMatchObject({id:'B02',state:'Needs attention',wrong:3})
  expect(a.topics.filter(t=>t.id!=='B02').every(t=>t.state==='Not assessed')).toBe(true)
 })
 it('uses chronological independent results even when received out of order',()=>{
  const a=analytics([fake(qs[0],true,1000),fake(qs[0],false,0)],'B',today)
  expect(a.firstAccuracy).toBe(0);expect(a.latestAccuracy).toBe(100)
 })
 it('excludes active exams, counts unanswered as incorrect on finalization and measures only elapsed exam time',async()=>{
  const active=await startExam('b5',db,t)
  active.slots[0].selected=active.slots[0].question.correctOptionId
  expect(analytics([active],'B',today).exams).toHaveLength(0)
  const final=finalizeExam(active,t+60_000)
  expect(timedEvidence(final)).toMatchObject({raw:20,total:5,answered:1,elapsed:60,fresh:5,freshCorrect:1})
  expect(analytics([final],'B',today).distinct).toBe(1)
  const expired=finalizeExam(active,t+9_000_000)
  expect(timedEvidence(expired)).toMatchObject({elapsed:1500,expired:true})
 })
 it('requires two current calibrated full-length rehearsals, fresh evidence and an exact 70% practice target',async()=>{
  const s=await startExam('b20',db,t)
  const e=timedEvidence(finalizeExam(s,t+1000))
  const pass:TimedEvidence={...e,raw:70,fresh:4,freshCorrect:3}
  expect(readiness([pass],'B').status).toBe('Building evidence')
  expect(readiness([pass,{...pass,id:'2',current:false}],'B').status).toBe('Building evidence')
  expect(readiness([pass,{...pass,id:'2',raw:69.99}],'B').status).toBe('Needs more practice')
  expect(readiness([{...pass,fresh:1,freshCorrect:1},{...pass,id:'2',fresh:1,freshCorrect:1}],'B').status).toBe('Building evidence')
  expect(readiness([pass,{...pass,id:'2'}],'B').status).toBe('Practice target met')
  expect(readiness([{...pass,freshCorrect:0},{...pass,id:'2',freshCorrect:0}],'B').status).toBe('Needs more practice')
 })
})
