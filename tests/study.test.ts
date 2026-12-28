import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import {beforeEach,afterEach,it,expect} from 'vitest'
import {AndCodeDB,openProfile,updatePreferences} from '../src/storage/database'
import {startLearning,startPractice,act,listSessions} from '../src/storage/studyRepository'
import {defaultFilters,eligible,metrics,results,sessionSchema,type LearningSession,type PracticeSession} from '../src/domain/study'
import {dayKey,DEFAULT_PREFERENCES} from '../src/domain/preferences'
let db:AndCodeDB
beforeEach(async()=>{db=new AndCodeDB('test-study-'+crypto.randomUUID());await openProfile(db)})
afterEach(async()=>{await db.delete()})
it('migrates v1 settings without losing the existing profile',async()=>{
 const name='migration-'+crypto.randomUUID(),old=new Dexie(name);old.version(1).stores({profiles:'id, profileId'})
 const row={id:'personal',profileId:crypto.randomUUID(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),revision:4,lastExportAt:null,preferences:{...DEFAULT_PREFERENCES,palette:'cherry',dailyGoal:63}}
 await old.table('profiles').add(row);old.close()
 const upgraded=new AndCodeDB(name)
 try{expect(await openProfile(upgraded)).toEqual(row);expect(await upgraded.sessions.count()).toBe(0)}finally{await upgraded.delete()}
})
it('explicit start is idempotent and saved checkpoints survive pause/reopen',async()=>{
 let s=await startLearning('A01.01',db)
 expect((await startLearning('A01.01',db)).id).toBe(s.id)
 s=await act(s.id,s.revision,{type:'next'},db) as LearningSession
 s=await act(s.id,s.revision,{type:'pause'},db) as LearningSession
 db.close();await openProfile(db)
 expect((await listSessions(db))[0]).toMatchObject({id:s.id,position:1,status:'paused'})
 await expect(act(s.id,s.revision,{type:'next'},db)).rejects.toThrow()
 s=await act(s.id,s.revision,{type:'resume'},db) as LearningSession
 expect(s.position).toBe(1)
})
it('saves hints, completion, and rejects early completion and terminal edits',async()=>{
 let s=await startLearning('B02.01',db)
 await expect(act(s.id,s.revision,{type:'complete'},db)).rejects.toThrow()
 for(let i=0;i<s.pilot.sections.length+1;i++)s=await act(s.id,s.revision,{type:'next'},db) as LearningSession
 s=await act(s.id,s.revision,{type:'hint'},db) as LearningSession
 s=await act(s.id,s.revision,{type:'reveal'},db) as LearningSession
 expect(s).toMatchObject({hints:1,solution:true})
 s=await act(s.id,s.revision,{type:'next'},db) as LearningSession
 s=await act(s.id,s.revision,{type:'complete'},db) as LearningSession
 expect(s.status).toBe('completed');expect(metrics(await listSessions(db)).completed).toBe(1)
 await expect(act(s.id,s.revision,{type:'resume'},db)).rejects.toThrow()
 expect((await startLearning(s.pilot.id,db)).id).not.toBe(s.id)
})
it('filters unique pilot questions and rejects shortages or concurrent practice creation',async()=>{
 expect(eligible({...defaultFilters,subject:'A'})).toHaveLength(665)
 expect(eligible({...defaultFilters,subject:'B'})).toHaveLength(215)
 expect(eligible({...defaultFilters,lesson:'B05.04'})).toHaveLength(5)
 await expect(startPractice({...defaultFilters,lesson:'B05.04'},6,db)).rejects.toThrow()
 await expect(startPractice(defaultFilters,101,db)).rejects.toThrow()
 const s=await startPractice(defaultFilters,100,db)
 expect(new Set(s.slots.map(x=>x.question.id)).size).toBe(100)
 await expect(startPractice(defaultFilters,1,db)).rejects.toThrow()
 expect(s.slots.every(x=>new Set(x.optionOrder).size===x.question.options.length)).toBe(true)
})
it('freezes choice order, persists draft, rejects duplicate concurrent submit and retains feedback',async()=>{
 let s=await startPractice(defaultFilters,1,db)
 const original=s.slots[0]
 s=await act(s.id,s.revision,{type:'select',optionId:original.question.correctOptionId},db) as PracticeSession
 expect(metrics(await listSessions(db)).answered).toBe(0)
 db.close();await openProfile(db)
 expect((await listSessions(db))[0]).toEqual(s)
 const submitted=await Promise.allSettled([act(s.id,s.revision,{type:'submit'},db),act(s.id,s.revision,{type:'submit'},db)])
 expect(submitted.filter(a=>a.status==='fulfilled')).toHaveLength(1)
 s=(await listSessions(db))[0] as PracticeSession
 expect(s.slots[0].optionOrder).toEqual(original.optionOrder)
 expect(s.slots[0].answer?.correct).toBe(true)
 await expect(act(s.id,s.revision,{type:'select',optionId:original.optionOrder[0]},db)).rejects.toThrow()
 s=await act(s.id,s.revision,{type:'next'},db) as PracticeSession
 expect(results(s)).toMatchObject({total:1,answered:1,correct:1,accuracy:100,raw:100})
 expect(s.status).toBe('completed')
})
it('distinguishes unanswered, correct and wrong; counts distinct daily IDs and first/latest versions',async()=>{
 let s=await startPractice({...defaultFilters,lesson:'A01.01'},5,db)
 for(let i=0;i<5;i++){
  const slot=s.slots[s.position]
  if(i===4)s=await act(s.id,s.revision,{type:'skip'},db) as PracticeSession
  else{
   const optionId=i===0?slot.optionOrder.find(o=>o!==slot.question.correctOptionId)!:slot.question.correctOptionId
   s=await act(s.id,s.revision,{type:'select',optionId},db) as PracticeSession
   s=await act(s.id,s.revision,{type:'submit'},db) as PracticeSession
  }
  s=await act(s.id,s.revision,{type:'next'},db) as PracticeSession
 }
 expect(results(s)).toMatchObject({total:5,correct:3,incorrect:1,unanswered:1,accuracy:75,raw:60})
 const first=metrics(await listSessions(db));expect(first).toMatchObject({answered:4,today:4,firstAccuracy:75})
 let repeat=await startPractice({...defaultFilters,lesson:'A01.01'},5,db)
 for(let i=0;i<5;i++){
  repeat=await act(repeat.id,repeat.revision,{type:'select',optionId:repeat.slots[repeat.position].question.correctOptionId},db) as PracticeSession
  repeat=await act(repeat.id,repeat.revision,{type:'submit'},db) as PracticeSession
  repeat=await act(repeat.id,repeat.revision,{type:'next'},db) as PracticeSession
 }
 expect(metrics(await listSessions(db),dayKey())).toMatchObject({answered:9,today:5,distinct:5,firstAccuracy:80,latestAccuracy:100})
 expect(metrics(await listSessions(db),'2000-01-01').today).toBe(0)
})
it('keeps submitted attempt on discard and allows a fresh session; settings changes preserve records',async()=>{
 let s=await startPractice(defaultFilters,2,db)
 s=await act(s.id,s.revision,{type:'select',optionId:s.slots[0].question.correctOptionId},db) as PracticeSession
 s=await act(s.id,s.revision,{type:'submit'},db) as PracticeSession
 s=await act(s.id,s.revision,{type:'abandon'},db) as PracticeSession
 await updatePreferences({palette:'ember'},db)
 expect(metrics(await listSessions(db)).answered).toBe(1)
 expect((await startPractice(defaultFilters,1,db)).id).not.toBe(s.id)
})
it('rejects corrupt snapshots and stale modifications without resetting records',async()=>{
 const s=await startPractice(defaultFilters,1,db)
 const damaged=structuredClone(s);damaged.slots[0].optionOrder[0]='not an option'
 expect(sessionSchema.safeParse(damaged).success).toBe(false)
 await db.sessions.put(damaged)
 await expect(listSessions(db)).rejects.toThrow()
 expect(await db.sessions.count()).toBe(1)
})
