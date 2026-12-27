import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import {beforeEach,afterEach,it,expect} from 'vitest'
import {bases,convertBase,fixtures,makeTrace,parseTraceInput,labDescriptorSchema,type Base} from '../src/domain/lab'
import {AndCodeDB,openProfile,updatePreferences} from '../src/storage/database'
import {completeLab,listLabActivities} from '../src/storage/labRepository'
import {startPractice,act,listSessions} from '../src/storage/studyRepository'
import {setBookmark,listBookmarks} from '../src/storage/bookmarkRepository'
import {availableQuestions} from '../src/domain/review'
import {defaultFilters,metrics,type PracticeSession} from '../src/domain/study'
let db:AndCodeDB
beforeEach(async()=>{db=new AndCodeDB('lab-'+crypto.randomUUID());await openProfile(db)})
afterEach(async()=>{await db.delete()})
it('converts 45 to 101101, 55, 2D and exposes accurate working',()=>{
 const c=convertBase('45',10,2)
 expect(c.representations).toEqual({2:'101101',8:'55',10:'45',16:'2D'})
 expect(c.positions.map(p=>p.contribution)).toEqual([40,5])
 expect(c.divisions.map(d=>d.remainder)).toEqual([1,0,1,1,0,1])
 expect(convertBase('3b',16,8).result).toBe('73')
})
it('exhaustively validates each of 4096 source/target byte conversions',()=>{
 for(let n=0;n<=255;n++)for(const from of bases)for(const to of bases){
  const r=convertBase(n.toString(from),from,to)
  expect(r.decimal).toBe(n);expect(r.result).toBe(n.toString(to).toUpperCase())
  expect(r.positions.reduce((a,p)=>a+p.contribution,0)).toBe(n)
  expect(r.divisions.at(-1)?.quotient).toBe(0)
 }
})
it('rejects invalid digits, signs, fractions, prefixes, excess length, unsupported bases and values outside 0–255',()=>{
 for(const [raw,b] of [['',10],['2',2],['8',8],['G',16],['-1',10],['1.2',10],['0x10',16],['256',10],['100000000',2],['100',16],['400',8],['0'.repeat(33),2]] as [string,Base][])expect(()=>convertBase(raw,b,10)).toThrow()
 expect(()=>convertBase('1',3 as Base,10)).toThrow()
 expect(()=>convertBase('1',10,3 as Base)).toThrow()
 expect(convertBase(' 000ff ',16,2).result).toBe('11111111')
 expect(convertBase('000',10,16).result).toBe('0')
 expect(convertBase('0'.repeat(32),16,8).decimal).toBe(0)
})
it('traces official planning fixture 11,13 with output only at the final step and independent snapshots',()=>{
 const t=makeTrace('overwrite',[8,3])
 expect(t.frames.map(f=>f.values)).toEqual([{}, {score:8}, {score:8,bonus:3}, {score:11,bonus:3}, {score:11,bonus:13}, {score:11,bonus:13}])
 expect(t.frames.slice(0,-1).every(f=>f.output===null)).toBe(true)
 expect(t.frames.at(-1)?.output).toEqual([11,13])
 expect(t.frames[3].changed).toBe('score')
 expect(t.frames[1].values.bonus).toBeUndefined()
})
it('evaluates swap and copy independently across customizable boundaries',()=>{
 expect(makeTrace('swap',[9,2]).frames.at(-1)?.output).toEqual([2,9])
 expect(makeTrace('swap',[0,99]).frames.at(-1)?.output).toEqual([99,0])
 expect(makeTrace('copy',[0,99]).frames.at(-1)?.output).toEqual([0,-99])
 expect(makeTrace('overwrite',[99,99]).frames.at(-1)?.output).toEqual([198,200])
 for(const f of fixtures)expect(makeTrace(f.id,f.inputs.map(i=>i.initial)).frames.length).toBeGreaterThan(1)
})
it('rejects invalid trace inputs and unrecognized programs',()=>{
 for(const bad of ['','-1','3.5','100','1e1','a','NaN'])expect(()=>parseTraceInput(bad)).toThrow()
 expect(parseTraceInput(' 09 ')).toBe(9)
 expect(()=>makeTrace('unknown',[1,2])).toThrow()
 expect(()=>makeTrace('swap',[1])).toThrow()
 expect(()=>makeTrace('swap',[1,100])).toThrow()
 expect(()=>makeTrace('swap',[1,1.5])).toThrow()
 expect(labDescriptorSchema.safeParse({type:'trace',fixtureId:'other',inputs:[1,2]}).success).toBe(false)
})
it('saves separate immutable lab activity idempotently and rejects modified descriptors',async()=>{
 const id=crypto.randomUUID(),descriptor={type:'conversion' as const,input:'45',from:10 as const,to:2 as const}
 const a=await Promise.all([completeLab(id,descriptor,db),completeLab(id,descriptor,db)])
 expect(a[0]).toEqual(a[1])
 await expect(completeLab(id,{...descriptor,input:'46'},db)).rejects.toThrow()
 await expect(completeLab(crypto.randomUUID(),{...descriptor,input:'256'},db)).rejects.toThrow()
 await completeLab(crypto.randomUUID(),{type:'trace',fixtureId:'overwrite',inputs:[8,3]},db)
 db.close();await openProfile(db)
 expect(await listLabActivities(db)).toHaveLength(2)
 expect(metrics(await listSessions(db))).toMatchObject({answered:0,today:0,completed:0})
})
it('upgrades actual v3 profile, submitted session and bookmark without modification',async()=>{
 const profile=await updatePreferences({palette:'burgundy',dailyGoal:36},db)
 let s=await startPractice(defaultFilters,1,db)
 s=await act(s.id,s.revision,{type:'select',optionId:s.slots[0].question.correctOptionId},db) as PracticeSession
 s=await act(s.id,s.revision,{type:'submit'},db) as PracticeSession
 const q=availableQuestions()[0];await setBookmark({type:'question',targetId:q.id,version:q.version},true,db)
 const before=await listBookmarks(db)
 const name='v3-lab-'+crypto.randomUUID(),old=new Dexie(name)
 old.version(1).stores({profiles:'id, profileId'})
 old.version(2).stores({profiles:'id, profileId',sessions:'id, profileId, kind, status, updatedAt'})
 old.version(3).stores({profiles:'id, profileId',sessions:'id, profileId, kind, status, updatedAt',bookmarks:'id,profileId,type,targetId'})
 await old.table('profiles').add(profile);await old.table('sessions').add(s);await old.table('bookmarks').bulkAdd(before);old.close()
 const upgraded=new AndCodeDB(name)
 try{expect(await openProfile(upgraded)).toEqual(profile);expect(await listSessions(upgraded)).toEqual([s]);expect(await listBookmarks(upgraded)).toEqual(before);expect(await listLabActivities(upgraded)).toEqual([])}finally{await upgraded.delete()}
})
