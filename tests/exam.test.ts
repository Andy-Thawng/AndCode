import 'fake-indexeddb/auto'
import {beforeEach,afterEach,it,expect} from 'vitest'
import {AndCodeDB,openProfile} from '../src/storage/database'
import {actExam,startExam,remainingSeconds,clockLabel} from '../src/storage/examRepository'
import {listSessions,startPractice,act} from '../src/storage/studyRepository'
import {defaultFilters,metrics,results,sessionSchema,resumeUrl,type ExamSession} from '../src/domain/study'
import {reviewStats} from '../src/domain/review'
import {miniPlans} from '../src/domain/examPlan'
let db:AndCodeDB
const start=Date.parse('2026-12-27T12:00:00.000Z')
beforeEach(async()=>{db=new AndCodeDB('exam-'+crypto.randomUUID());await openProfile(db)})
afterEach(async()=>{await db.delete()})
it('creates unique frozen A and B mini plans with exact deadlines and no reviewed score',async()=>{
 for(const p of miniPlans){
  const s=await startExam(p.id,db,start)
  expect(s.slots.length).toBe(p.count)
  expect(new Set(s.slots.map(x=>x.question.id)).size).toBe(p.count)
  expect(s.slots.every(x=>x.question.lessonId[0]===p.subject&&x.selected===null&&x.answer===null&&!x.flagged)).toBe(true)
  expect(Date.parse(s.deadline)-Date.parse(s.startedAt)).toBe(p.seconds*1000)
  expect(resumeUrl(s)).toBe('/exams/session/'+s.id)
  await actExam(s.id,s.revision,{type:'submit'},db,start+1000)
 }
 expect(metrics(await listSessions(db))).toMatchObject({answered:0,distinct:0})
})
it('preserves drafts, flags, position, shuffled choices and elapsed time through reopen',async()=>{
 let s=await startExam('a5',db,start)
 const a=s.slots[0],choice=a.question.correctOptionId
 s=await actExam(s.id,s.revision,{type:'select',optionId:choice},db,start+1000)
 s=await actExam(s.id,s.revision,{type:'flag',flagged:true},db,start+2000)
 s=await actExam(s.id,s.revision,{type:'goto',position:3},db,start+3000)
 db.close();await openProfile(db)
 const reopened=(await listSessions(db))[0] as ExamSession
 expect(reopened).toEqual(s);expect(reopened.slots[0].optionOrder).toEqual(a.optionOrder)
 expect(remainingSeconds(reopened,start+20000)).toBe(460)
 expect(clockLabel(remainingSeconds(reopened,start+20000))).toBe('07:40')
 expect(metrics(await listSessions(db)).answered).toBe(0)
 s=await actExam(s.id,s.revision,{type:'goto',position:0},db,start+21000)
 s=await actExam(s.id,s.revision,{type:'select',optionId:null},db,start+22000)
 expect(s.slots[0]).toMatchObject({selected:null,flagged:true,answer:null})
})
it('submits exactly once, counts unanswered only in total, and adds incorrect submitted answers to pilot review history',async()=>{
 let s=await startExam('a5',db,start)
 s=await actExam(s.id,s.revision,{type:'select',optionId:s.slots[0].question.correctOptionId},db,start+1000)
 s=await actExam(s.id,s.revision,{type:'goto',position:1},db,start+2000)
 const wrong=s.slots[1].question.options.find(x=>x.id!==s.slots[1].question.correctOptionId)!
 s=await actExam(s.id,s.revision,{type:'select',optionId:wrong.id},db,start+3000)
 const [a,b]=await Promise.all([actExam(s.id,s.revision,{type:'submit'},db,start+4000),actExam(s.id,s.revision,{type:'submit'},db,start+4000)])
 expect(a).toEqual(b);expect(a.status).toBe('completed');expect(a.finishReason).toBe('manual')
 expect(results(a)).toMatchObject({total:5,answered:2,correct:1,incorrect:1,unanswered:3,raw:20,accuracy:50})
 expect(metrics(await listSessions(db),'2026-12-27')).toMatchObject({answered:2,today:2,firstAccuracy:50})
 expect(reviewStats(await listSessions(db),'2026-12-27')).toMatchObject({mistakes:1,everWrong:1})
 expect(await actExam(s.id,s.revision,{type:'select',optionId:wrong.id},db,start+5000)).toEqual(a)
})
it('expires based on stored deadline, clamps remaining time and rejects expired stale edits',async()=>{
 let s=await startExam('b5',db,start)
 const chosen=s.slots[0].question.correctOptionId,wrong=s.slots[0].question.options.find(x=>x.id!==chosen)!
 s=await actExam(s.id,s.revision,{type:'select',optionId:chosen},db,start+1000)
 const at=Date.parse(s.deadline)
 const early=await actExam(s.id,s.revision,{type:'expire'},db,at-1)
 expect(early.status).toBe('active')
 expect(remainingSeconds(early,at-1)).toBe(1)
 const expired=await actExam(s.id,0,{type:'select',optionId:wrong.id},db,at+3600000)
 expect(expired).toMatchObject({status:'completed',finishReason:'expired',endedAt:s.deadline})
 expect(expired.slots[0].selected).toBe(chosen)
 expect(expired.slots[0].answer?.submittedAt).toBe(s.deadline)
 expect(remainingSeconds(expired,at+100)).toBe(0)
 expect(clockLabel(remainingSeconds(expired,at+100))).toBe('00:00')
 expect(await actExam(s.id,s.revision,{type:'submit'},db,at+4000000)).toEqual(expired)
})
it('reconciles overdue test before starting another and prevents simultaneous independent sessions',async()=>{
 const s=await startExam('a5',db,start)
 await expect(startExam('b5',db,start+1000)).rejects.toThrow()
 await expect(startPractice(defaultFilters,1,db)).rejects.toThrow()
 await expect(act(s.id,s.revision,{type:'pause'},db)).rejects.toThrow()
 const second=await startExam('b5',db,Date.parse(s.deadline)+1)
 const rows=await listSessions(db)
 expect(second.status).toBe('active')
 expect(rows.find(x=>x.id===s.id)).toMatchObject({status:'completed',finishReason:'expired'})
})
it('rejects invalid or stale navigation, invalid option and inconsistent corrupt record',async()=>{
 const s=await startExam('b10',db,start)
 await expect(actExam(s.id,s.revision,{type:'goto',position:99},db,start+1000)).rejects.toThrow()
 await expect(actExam(s.id,s.revision,{type:'select',optionId:'invalid'},db,start+1000)).rejects.toThrow()
 await actExam(s.id,s.revision,{type:'flag',flagged:true},db,start+1000)
 await expect(actExam(s.id,s.revision,{type:'goto',position:1},db,start+1001)).rejects.toThrow()
 expect(sessionSchema.safeParse({...s,deadline:new Date(start+1000).toISOString()}).success).toBe(false)
 expect(sessionSchema.safeParse({...s,status:'completed',endedAt:s.startedAt,finishReason:'manual'}).success).toBe(false)
})
