import 'fake-indexeddb/auto'
import {describe,it,expect,beforeEach,afterEach} from 'vitest'
import {evaluateLearning,validDay} from '../src/domain/evaluation'
import {questionCandidates,pilotById} from '../src/content/repository'
import {defaultFilters,type PracticeSession} from '../src/domain/study'
import {dayKey} from '../src/domain/preferences'
import {AndCodeDB,openProfile} from '../src/storage/database'
import {startExam} from '../src/storage/examRepository'
import {startLearning} from '../src/storage/studyRepository'
import {createFullBackup} from '../src/storage/fullBackup'
import {encode} from '../src/sync/model'
import {addFeedback,listFeedback,deleteFeedback,EvaluationDB,type FeedbackInput,MAX_FEEDBACK} from '../src/storage/evaluationRepository'
const qs=questionCandidates('A','A01','all'),bs=questionCandidates('B','B02','all')
const end='2026-12-14'
const at=(day:number)=>new Date(Date.UTC(2026,11,day,6)).toISOString()
const attempt=(q:typeof qs[number],day:number,correct:boolean|null,review=false):PracticeSession=>{
 const time=at(day),selected=correct===null?null:correct?q.correctOptionId:q.options.find(o=>o.id!==q.correctOptionId)!.id
 return {id:crypto.randomUUID(),profileId:crypto.randomUUID(),kind:'practice',status:'completed',classification:'pilot',revision:1,startedAt:time,updatedAt:time,endedAt:time,position:0,filters:defaultFilters,...(review?{mode:'review',reviewType:'mistakes'} as const:{}),slots:[{question:q,optionOrder:q.options.map(o=>o.id),selected,answer:selected?{optionId:selected,correct:correct!,submittedAt:time,day:dayKey(new Date(time))}:null,skipped:selected===null}]}
}
let main:AndCodeDB,notes:EvaluationDB
beforeEach(async()=>{main=new AndCodeDB('eval-study-'+crypto.randomUUID());notes=new EvaluationDB('eval-notes-'+crypto.randomUUID());await openProfile(main)})
afterEach(async()=>{await main.delete();await notes.delete()})
describe('learning evaluation, not pass prediction',()=>{
 it('shows zero evidence and two equal non-overlapping Yangon-day windows',()=>{
  const e=evaluateLearning([],end,7)!
  expect(e.baseline).toMatchObject({from:'2026-12-01',to:'2026-12-07',fresh:{total:0,correct:0,accuracy:null}})
  expect(e.recent).toMatchObject({from:'2026-12-08',to:end,objectiveSeen:0,objectiveTotal:543})
  expect(e.bankQuestions).toBe(1000);expect(e.freshDelta).toBeNull();expect(e.objectiveGaps).toHaveLength(28)
  expect(validDay('2026-02-30')).toBe(false);expect(()=>evaluateLearning([],'bad',7)).toThrow()
 })
 it('separates exposure from score, excluding review, older versions and skipped assignments',()=>{
  const old={...qs[2],version:'0.0.1'}
  const rows=[attempt(qs[0],3,null),attempt(qs[1],4,true,true),attempt(old,5,true),
   attempt(qs[0],8,true),attempt(qs[1],9,false),attempt(qs[2],10,true),attempt(qs[3],11,false),attempt(qs[4],12,null)]
  const e=evaluateLearning(rows.reverse(),end,7,'A')!
  expect(e.baseline.independentAttempts).toBe(0)
  expect(e.recent.fresh).toEqual({total:1,correct:0,accuracy:0})
  expect(e.recent.repeated).toEqual({total:3,correct:2,accuracy:66.7})
  expect(e.recent.objectiveSeen).toBeGreaterThan(0);expect(e.observedQuestionIds).toBe(4)
 })
 it('uses latest same-version independent answer on both sides for paired evidence',()=>{
  const e=evaluateLearning([attempt(qs[0],1,false),attempt(qs[0],2,true),attempt(qs[0],10,false),attempt(qs[0],11,true,true),
   attempt(qs[1],3,false),attempt(qs[1],9,true),attempt(qs[2],6,false),attempt(qs[2],14,false),attempt(qs[2],15,true)],end,7)!
  expect(e.recent.paired).toEqual({total:3,improved:1,regressed:1,unchanged:1})
  expect(e.recent.distinct).toBe(3)
 })
 it('conservatively excludes simultaneous assignments and does not count future answers',()=>{
  const tie1=attempt(qs[0],8,true),tie2=attempt(qs[0],8,false)
  const e=evaluateLearning([tie1,tie2,attempt(qs[1],15,true)],end,7)!
  expect(e.recent.fresh.total).toBe(0);expect(e.recent.repeated.total).toBe(2);expect(e.observedQuestionIds).toBe(1)
 })
 it('requires ten newly assigned answers per period before a descriptive difference and filters subject',()=>{
  const baseline=qs.slice(0,10).map((q,i)=>attempt(q,2,i<4))
  const recent=qs.slice(10,20).map((q,i)=>attempt(q,10,i<7))
  const e=evaluateLearning([...baseline,...recent,attempt(bs[0],11,true)],end,7,'A')!
  expect(e.baseline.fresh).toMatchObject({total:10,correct:4,accuracy:40})
  expect(e.recent.fresh).toMatchObject({total:10,correct:7,accuracy:70})
  expect(e.freshDelta).toBe(30);expect(e.bankQuestions).toBe(750)
  expect(evaluateLearning([...baseline.slice(1),...recent],end,7,'A')!.freshDelta).toBeNull()
  expect(evaluateLearning([...baseline,...recent,attempt(bs[0],11,true)],end,7,'B')!.recent.fresh.total).toBe(1)
 })
 it('counts current-version completed lessons separately and never reports an active exam',async()=>{
  const p=pilotById('A01.01')!,s=await startLearning(p.id,main)
  const completed={...s,status:'completed' as const,position:p.sections.length+2,furthest:p.sections.length+2,endedAt:at(10),updatedAt:at(10)}
  expect(evaluateLearning([completed],end,7)!.recent.lessonsRead).toBe(1)
  expect(evaluateLearning([{...completed,pilot:{...p,version:'0.0.1'}}],end,7)!.recent.lessonsRead).toBe(0)
  const e=await startExam('a5',main)
  expect(evaluateLearning([completed,e],end,7)).toBeNull()
 })
})
describe('device-local feedback journal',()=>{
 const value:FeedbackInput={target:{kind:'lesson',id:'A01.01',version:'0.2.0',title:'Number systems'},category:'unclear',rating:3,note:'  More examples please.  '}
 it('saves, validates, reopens and removes entries without modifying the main history or wire payload',async()=>{
  const before=await createFullBackup(main)
  const saved=await addFeedback(value,notes);expect(saved.note).toBe('More examples please.')
  notes.close();await notes.open()
  expect(await listFeedback(notes)).toEqual([saved])
  const after=await createFullBackup(main)
  expect(encode(after)).toBe(encode(before))
  expect(JSON.stringify(after)).not.toContain('More examples please.')
  await deleteFeedback(saved.id,notes);expect(await listFeedback(notes)).toEqual([])
 })
 it('rejects invalid ratings, whitespace notes, oversized text and unknown target kinds without writing',async()=>{
  for(const invalid of [{...value,rating:0},{...value,note:'   '},{...value,note:'x'.repeat(1501)},{...value,target:{...value.target,kind:'invalid'}}]){
   await expect(addFeedback(invalid as FeedbackInput,notes)).rejects.toThrow()
  }
  expect(await listFeedback(notes)).toEqual([])
 })
 it('enforces the device-local entry limit without deleting existing observations',async()=>{
  const saved=await addFeedback(value,notes)
  await notes.entries.bulkAdd(Array.from({length:MAX_FEEDBACK-1},()=>({...saved,id:crypto.randomUUID()})))
  await expect(addFeedback(value,notes)).rejects.toThrow('journal is full')
  expect(await notes.entries.count()).toBe(MAX_FEEDBACK)
 })
})

import {createFeedbackBackup,previewFeedbackImport,mergeFeedbackImport,parseFeedbackImport,MAX_FEEDBACK_IMPORT_BYTES} from '../src/storage/evaluationRepository'
describe('recoverable feedback (no study or cloud writes)',()=>{
 const value:FeedbackInput={target:{kind:'lesson',id:'A01.01',version:'0.2.0',title:'Number systems'},category:'unclear',rating:4,note:'Explain grouping.'}
 it('exports and merges v1.27 feedback and v1.26 report entries without replacing current notes or study',async()=>{
  const saved=await addFeedback(value,notes),before=await createFullBackup(main)
  const backup=await createFeedbackBackup(notes)
  expect(backup).toMatchObject({format:'andcode-feedback-backup',appVersion:'1.27.0',feedback:[saved]})
  const source=new EvaluationDB('feedback-source-'+crypto.randomUUID())
  try{
   const extra=await addFeedback({...value,note:'An older report entry.'},source)
   const report={format:'andcode-learning-evaluation',formatVersion:1,appVersion:'1.26.0',exportedAt:backup.exportedAt,timeZone:'Asia/Yangon',scope:'Old report',evidence:{ignored:'even if tampered with'},feedback:[saved,extra]}
   const preview=await previewFeedbackImport(JSON.stringify(report),notes)
   expect(preview).toMatchObject({added:1,duplicates:1})
   expect(await listFeedback(notes)).toEqual([saved])
   expect(await mergeFeedbackImport(preview,notes)).toEqual({added:1,duplicates:1})
   expect(await listFeedback(notes)).toEqual(expect.arrayContaining([saved,extra]))
   const again=await previewFeedbackImport(JSON.stringify(backup),notes)
   expect(await mergeFeedbackImport(again,notes)).toEqual({added:0,duplicates:1})
   expect(encode(await createFullBackup(main))).toBe(encode(before))
  }finally{await source.delete()}
 })
 it('validates format, entries, duplicate IDs, oversized and wrong-version files',async()=>{
  const saved=await addFeedback(value,notes),backup=await createFeedbackBackup(notes)
  for(const invalid of [null,{...backup,format:'andcode-study-backup'},{...backup,formatVersion:2},{...backup,feedback:[saved,saved]},{...backup,feedback:[{...saved,rating:7}]},{...backup,feedback:[{...saved,note:'  '}]},{...backup,feedback:[{...saved,extra:'unknown'}]}]){
   expect(()=>parseFeedbackImport(JSON.stringify(invalid))).toThrow('Invalid or incompatible')
  }
  expect(()=>parseFeedbackImport('x'.repeat(MAX_FEEDBACK_IMPORT_BYTES+1))).toThrow('too large')
  expect(await listFeedback(notes)).toEqual([saved])
 })
 it('rejects a conflicting ID atomically even with otherwise new entries',async()=>{
  const saved=await addFeedback(value,notes),backup=await createFeedbackBackup(notes)
  const incoming={...backup,feedback:[{...saved,id:crypto.randomUUID()},{...saved,note:'Different content'}]}
  await expect(previewFeedbackImport(JSON.stringify(incoming),notes)).rejects.toThrow('different saved content')
  expect(await listFeedback(notes)).toEqual([saved])
 })
 it('stops a stale preview after another tab saves or removes an entry',async()=>{
  const saved=await addFeedback(value,notes),backup=await createFeedbackBackup(notes)
  const incoming={...backup,feedback:[{...saved,id:crypto.randomUUID()}]}
  const preview=await previewFeedbackImport(JSON.stringify(incoming),notes)
  const other=await addFeedback({...value,note:'Separate window'},notes)
  await expect(mergeFeedbackImport(preview,notes)).rejects.toThrow('changed after preview')
  expect(await listFeedback(notes)).toEqual(expect.arrayContaining([saved,other]))
  const next=await previewFeedbackImport(JSON.stringify(incoming),notes)
  await deleteFeedback(saved.id,notes)
  await expect(mergeFeedbackImport(next,notes)).rejects.toThrow('changed after preview')
  expect(await listFeedback(notes)).toEqual([other])
 })
 it('refuses overflow without deleting existing notes',async()=>{
  const saved=await addFeedback(value,notes),backup=await createFeedbackBackup(notes)
  await notes.entries.bulkAdd(Array.from({length:MAX_FEEDBACK-1},()=>({...saved,id:crypto.randomUUID()})))
  await expect(previewFeedbackImport(JSON.stringify({...backup,feedback:[{...saved,id:crypto.randomUUID()}]}),notes)).rejects.toThrow('500-entry')
  expect(await notes.entries.count()).toBe(MAX_FEEDBACK)
 })
})
