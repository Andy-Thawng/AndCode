import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import {beforeEach,afterEach,it,expect} from 'vitest'
import {AndCodeDB,openProfile,updatePreferences} from '../src/storage/database'
import {listSessions,startPractice,startReview,act} from '../src/storage/studyRepository'
import {setBookmark,listBookmarks} from '../src/storage/bookmarkRepository'
import {availableQuestions,buildReview,queue,reviewStats,addDays,keyOf,type ReviewSelection} from '../src/domain/review'
import {defaultFilters,metrics,sessionSchema,type PracticeSession} from '../src/domain/study'
import {dayKey} from '../src/domain/preferences'
let db:AndCodeDB
beforeEach(async()=>{db=new AndCodeDB('review-'+crypto.randomUUID());await openProfile(db)})
afterEach(async()=>{await db.delete()})
const q=availableQuestions()[0]
const base:ReviewSelection={type:'daily',filters:defaultFilters,includeDue:false,includeMistakes:false,includeBookmarks:false}
function event(day:string,correct:boolean,mode?:'review',skipped=false):PracticeSession{
 const time=day+'T12:00:00.000Z',choice=correct?q.correctOptionId:q.options.find(o=>o.id!==q.correctOptionId)!.id
 return sessionSchema.parse({id:crypto.randomUUID(),profileId:crypto.randomUUID(),status:'completed',classification:'pilot',revision:3,startedAt:time,updatedAt:time,endedAt:time,kind:'practice',...(mode?{mode,reviewType:'daily'}:{}),filters:defaultFilters,position:0,slots:[{question:q,optionOrder:q.options.map(o=>o.id),selected:skipped?null:choice,answer:skipped?null:{optionId:choice,correct,submittedAt:time,day},skipped}]}) as PracticeSession
}
it('rebuilds due dates from v1.2 history and distinguishes today from overdue',()=>{
 const records=[event('2026-12-25',false)]
 expect(buildReview(records)[0]).toMatchObject({step:0,due:'2026-12-26',wrong:1,latestCorrect:false})
 expect(reviewStats(records,'2026-12-25').due).toBe(0)
 expect(reviewStats(records,'2026-12-26')).toMatchObject({due:1,overdue:0,mistakes:1})
 expect(reviewStats(records,'2026-12-27')).toMatchObject({due:1,overdue:1})
 expect(addDays('2026-12-31',1)).toBe('2027-01-01')
})
it('advances due correct review through 1,3,7,14 and cap, without accelerating early review',()=>{
 const rows=[event('2026-12-01',true),event('2026-12-01',true,'review'),event('2026-12-02',true,'review')]
 expect(buildReview(rows)[0]).toMatchObject({step:1,due:'2026-12-05'})
 rows.push(event('2026-12-05',true,'review'))
 expect(buildReview(rows)[0]).toMatchObject({step:2,due:'2026-12-12'})
 rows.push(event('2026-12-12',true,'review'),event('2026-12-26',true,'review'))
 expect(buildReview(rows)[0]).toMatchObject({step:3,due:'2027-01-09'})
 rows.push(event('2026-12-27',false,'review'))
 expect(buildReview(rows)[0]).toMatchObject({step:0,due:'2026-12-28',latestCorrect:false})
})
it('retains corrected mistakes and ignores skipped questions; same day duplicate answers count once',()=>{
 const rows=[event('2026-12-25',false),event('2026-12-26',true,'review'),event('2026-12-26',false,'review',true)]
 expect(reviewStats(rows,'2026-12-26')).toMatchObject({mistakes:0,everWrong:1,corrected:1,reviewAnswers:1})
 expect(metrics(rows,'2026-12-26')).toMatchObject({answered:2,distinct:1,today:1,firstAccuracy:0,latestAccuracy:100})
})
it('deduplicates bookmarked lesson and question, filters union and removes idempotently',async()=>{
 const target={type:'question' as const,targetId:q.id,version:q.version},p=(await import('../src/content/repository')).pilotById(q.lessonId)!
 await Promise.all([setBookmark(target,true,db),setBookmark(target,true,db)])
 await setBookmark({type:'lesson',targetId:p.id,version:p.version},true,db)
 const bookmarks=await listBookmarks(db)
 expect(bookmarks).toHaveLength(2)
 const rows=[event('2026-12-25',false)]
 const saved=queue(rows,bookmarks,{...base,type:'bookmarks'},'2026-12-26')
 expect(saved).toHaveLength(p.questions.length)
 expect(new Set(saved.map(keyOf)).size).toBe(saved.length)
 const union=queue(rows,bookmarks,{...base,type:'custom',includeDue:true,includeMistakes:true,includeBookmarks:true},'2026-12-26')
 expect(union.length).toBe(saved.length)
 expect(queue(rows,bookmarks,{...base,type:'custom',filters:{...defaultFilters,subject:q.lessonId.startsWith('A')?'B':'A'},includeBookmarks:true},'2026-12-26')).toHaveLength(0)
 await setBookmark(target,false,db);await setBookmark(target,false,db)
 db.close();await openProfile(db)
 expect(await listBookmarks(db)).toHaveLength(1)
 await expect(setBookmark({...target,version:'99.0.0'},true,db)).rejects.toThrow()
})
it('starts persisted review snapshot, blocks competing practice, updates history once, preserves records on reopen',async()=>{
 let practice=await startPractice(defaultFilters,1,db)
 const question=practice.slots[0].question
 practice=await act(practice.id,practice.revision,{type:'select',optionId:question.options.find(o=>o.id!==question.correctOptionId)!.id},db) as PracticeSession
 practice=await act(practice.id,practice.revision,{type:'submit'},db) as PracticeSession
 practice=await act(practice.id,practice.revision,{type:'next'},db) as PracticeSession
 await expect(startReview(base,1,db)).rejects.toThrow()
 let s=await startReview({...base,type:'mistakes'},1,db)
 expect(s).toMatchObject({mode:'review',reviewType:'mistakes'})
 expect(s.slots[0].question.id).toBe(question.id)
 await expect(startPractice(defaultFilters,1,db)).rejects.toThrow()
 s=await act(s.id,s.revision,{type:'select',optionId:question.correctOptionId},db) as PracticeSession
 s=await act(s.id,s.revision,{type:'pause'},db) as PracticeSession
 db.close();await openProfile(db)
 expect((await listSessions(db)).find(x=>x.id===s.id)).toEqual(s)
 s=await act(s.id,s.revision,{type:'resume'},db) as PracticeSession
 const duplicate=await Promise.allSettled([act(s.id,s.revision,{type:'submit'},db),act(s.id,s.revision,{type:'submit'},db)])
 expect(duplicate.filter(r=>r.status==='fulfilled')).toHaveLength(1)
 s=(await listSessions(db)).find(x=>x.id===s.id) as PracticeSession
 await act(s.id,s.revision,{type:'next'},db)
 const stats=reviewStats(await listSessions(db),dayKey())
 expect(stats).toMatchObject({mistakes:0,corrected:1,reviewAnswers:1})
 expect(metrics(await listSessions(db))).toMatchObject({answered:2,today:1})
})
it('upgrades a real v2 database without changing profile or session snapshots',async()=>{
 const profile=await updatePreferences({palette:'ember',dailyGoal:31},db)
 const practice=await startPractice(defaultFilters,2,db)
 const answered=await act(practice.id,practice.revision,{type:'select',optionId:practice.slots[0].question.correctOptionId},db) as PracticeSession
 const submitted=await act(answered.id,answered.revision,{type:'submit'},db)
 const name='v2-review-'+crypto.randomUUID(),old=new Dexie(name)
 old.version(1).stores({profiles:'id, profileId'})
 old.version(2).stores({profiles:'id, profileId',sessions:'id, profileId, kind, status, updatedAt'})
 await old.table('profiles').add(profile);await old.table('sessions').add(submitted);old.close()
 const upgraded=new AndCodeDB(name)
 try{expect(await openProfile(upgraded)).toEqual(profile);expect(await listSessions(upgraded)).toEqual([submitted]);expect(await listBookmarks(upgraded)).toEqual([]);expect(buildReview(await listSessions(upgraded))).toHaveLength(1)}finally{await upgraded.delete()}
})

it('handles a bank larger than 100 with complete bookmarked pool and bounded unique review sessions',async()=>{
 const {catalog}=await import('../src/content/repository')
 for(const p of catalog!.pilots)await setBookmark({type:'lesson',targetId:p.id,version:p.version},true,db)
 const selection={...base,type:'bookmarks' as const}
 const saved=queue([],await listBookmarks(db),selection,'2026-12-28')
 expect(saved).toHaveLength(1000)
 await expect(startReview(selection,101,db)).rejects.toThrow()
 const row=await startReview(selection,100,db)
 expect(new Set(row.slots.map(s=>keyOf(s.question))).size).toBe(100)
})
