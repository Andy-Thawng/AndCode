import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import raw from '../src/content/catalog.json'
import revisions from '../src/content/revisions.json'
import qa from '../docs/QA-METRICS.json'
import {applyRevisions} from '../src/content/revisions'
import {baseCatalog,catalog,revisionError,revisionCounts,questionById,questionCandidates,pilotById,previewCounts,releasedCounts,lessonCompletionKey,hasQuestionRevision} from '../src/content/repository'
import {catalogSchema} from '../src/content/schema'
import {revisionNotice} from '../src/content/feedback'
import {eligible,metrics,defaultFilters,type PracticeSession,type LearningSession} from '../src/domain/study'
import {bookmarkId,queue,reviewStats,bookmarkMatches} from '../src/domain/review'
import {AndCodeDB,openProfile} from '../src/storage/database'
import {act,startPractice,startLearning,startReview,listSessions} from '../src/storage/studyRepository'
import {listBookmarks,setBookmark} from '../src/storage/bookmarkRepository'
import {createFullBackup,parseFullBackup,previewFullRestore,restoreFullBackup,missingVersions,type FullBackup} from '../src/storage/fullBackup'
import {examPlans} from '../src/domain/planning'

const base=()=>[...baseCatalog!.pilots.flatMap(p=>p.questions),...baseCatalog!.supplementalQuestions]
const answer=(id:string)=>{const q=questionById(id)!;return q.options.find(o=>o.id===q.correctOptionId)!.text}
const signed=async (b:FullBackup)=>{
 const {checksum:_,...payload}=b
 return JSON.stringify({...payload,checksum:createHash('sha256').update(JSON.stringify(payload)).digest('hex')})
}
describe('Phase 5.1 QA revision and compatibility',()=>{
 it('preserves the exact immutable v1.17.0 structured curriculum and installs the validated revisions',()=>{
  const {releaseId:_,...prior}=raw
  expect(createHash('sha256').update(JSON.stringify(prior)).digest('hex')).toBe('08da356fd9078d9ff089241b84dc493cecaefff181a7c3e341b6b5ea54e4d538')
  expect(revisionError).toBeNull()
  expect(revisionCounts).toEqual({lessons:5,questions:72})
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  const old=base(),current=questionCandidates('all','all','all')
  expect(current.map(q=>q.id)).toEqual(old.map(q=>q.id))
  const changed=new Set(revisions.questionRevisions.map(r=>r.question.id))
  for(const q of old){
   const now=questionById(q.id)!
   if(changed.has(q.id)){
    expect(now.version).toBe('1.1.0');expect(hasQuestionRevision(q)).toBe(true)
    expect(now.correctOptionId).toBe(q.correctOptionId)
    expect(revisionNotice(q)).toContain('Earlier question version')
    expect(revisionNotice(now)).toBeNull()
   }else expect(now).toEqual(q)
  }
  for(const r of revisions.lessonRevisions){
   expect(pilotById(r.lesson.id)).toEqual(r.lesson)
   expect(lessonCompletionKey(r.lesson.id,r.previousVersion)).toBe(r.lesson.id+'@'+r.lesson.version)
   expect(lessonCompletionKey(r.lesson.id,'0.0.1')).toBe(r.lesson.id+'@0.0.1')
  }
 })
 it('rejects corrupt, duplicate, same-version, orphaned or answer-invalid revision packs',()=>{
  const bad=(fn:(r:typeof revisions)=>void)=>{const r=structuredClone(revisions);fn(r);expect(()=>applyRevisions(baseCatalog!,r)).toThrow()}
  bad(r=>r.questionRevisions.push(r.questionRevisions[0]))
  bad(r=>r.questionRevisions[0].previousVersion='0.0.1')
  bad(r=>r.questionRevisions[0].question.version=r.questionRevisions[0].previousVersion)
  bad(r=>r.questionRevisions[0].question.id='A99.99-Q01')
  bad(r=>r.questionRevisions[0].question.correctOptionId='bad')
  bad(r=>r.questionRevisions[0].question.options[1].text=r.questionRevisions[0].question.options[0].text)
  bad(r=>r.lessonRevisions[0].lesson.questions[0].rationale+=' altered')
  bad(r=>r.lessonRevisions[0].lesson.objectives[0].text='Changed objective')
  bad(r=>r.lessonRevisions[0].lesson.version='1.0.0')
 })
 it('checks all effective question mappings, revised filters and author QA inventory',()=>{
  expect(eligible(defaultFilters,true)).toHaveLength(72)
  expect(eligible({...defaultFilters,subject:'A'},true)).toHaveLength(27)
  expect(eligible({...defaultFilters,subject:'B'},true)).toHaveLength(45)
  expect(eligible({...defaultFilters,lesson:'B02.07'},true)).toHaveLength(6)
  expect(eligible({...defaultFilters,subject:'A',lesson:'B02.07'},true)).toEqual([])
  expect(eligible({...defaultFilters,lesson:'A22.04'},true)).toEqual([])
  expect(qa.structuralProblems).toEqual([])
  expect(qa.objectiveCount).toBe(543)
  expect(qa.after.normalizedDuplicateStems).toBe(0)
  expect(qa.after.pronouncedLengthCue).toBeLessThan(qa.before.pronouncedLengthCue)
  expect(qa.independentlyApproved).toEqual({lessons:0,questions:0})
  expect(qa.after.subjectB).toEqual({programming:204,security:46})
  expect(examPlans.map(p=>[p.questions,p.minutes])).toEqual([[60,90],[20,100]])
  expect(()=>execFileSync(process.execPath,['scripts/audit-curriculum.mjs','--check'],{stdio:'pipe'})).not.toThrow()
  expect(catalogSchema.safeParse(catalog).success).toBe(true)
 })
 it('checks updated answers independently, including weighted accumulation and precise constraints',()=>{
  let sum=0;for(let i=1;i<=4;i++)for(let j=1;j<=i;j++)if((i+j)%2===0)sum+=j
  expect(sum).toBe(13);expect(answer('B02.10-Q04')).toBe('13')
  expect(answer('A04.06-Q05')).toBe(String(Math.ceil(450/(180*.8))+1))
  expect(answer('B03.07-Q03')).toBe(String((4+1)%5))
  expect(answer('A12.05-Q03')).toBe(String([2,5,4].at(-1)))
  const input=[3,8,12,21],mids=[];let lo=0,hi=input.length-1
  while(lo<=hi){const m=Math.floor((lo+hi)/2);mids.push(m+1);if(input[m]===20)break;if(input[m]<20)lo=m+1;else hi=m-1}
  expect(answer('B03.03-Q03')).toBe(mids.join(', '))
  expect(answer('B05.03-Q06')).toMatch(/Notify the security team.*isolate.*preserve/)
  const wrong=questionById('B02.03-Q02')!.options.find(o=>o.id.endsWith('-D'))!
  expect(wrong.explanation).toContain('below 100')
  for(const id of ['B05.01-Q05','B05.05-Q05','B05.07-Q05'])expect(questionById(id)!.stem.find(b=>b.type==='table')).toBeDefined()
 })
 it('preserves a real earlier snapshot, bookmark intent and reading completion, and serves updated questions to new sessions',async()=>{
  const src=new AndCodeDB('qa-old-'+crypto.randomUUID()),dst=new AndCodeDB('qa-new-'+crypto.randomUUID())
  try{
   const profile=await openProfile(src);await openProfile(dst)
   let l=await startLearning('B02.07',src)
   const priorLesson=baseCatalog!.pilots.find(p=>p.id==='B02.07')!
   // Seed the precise v1.17.0 stored snapshot rather than relabeling current content.
   l={...l,pilot:priorLesson};await src.sessions.put(l)
   for(let i=0;i<priorLesson.sections.length+2;i++)l=await act(l.id,l.revision,{type:'next'},src) as LearningSession
   l=await act(l.id,l.revision,{type:'complete'},src) as LearningSession
   const old=base().find(q=>q.id==='B02.10-Q04')!
   let s=await startPractice({...defaultFilters,lesson:'B02.10'},1,src)
   s={...s,slots:[{question:old,optionOrder:old.options.map(o=>o.id),selected:null,answer:null,skipped:false}]}
   await src.sessions.put(s)
   s=await act(s.id,s.revision,{type:'select',optionId:old.correctOptionId},src) as PracticeSession
   s=await act(s.id,s.revision,{type:'submit'},src) as PracticeSession
   s=await act(s.id,s.revision,{type:'next'},src) as PracticeSession
   const oldBookmarks=[{type:'question' as const,targetId:old.id,version:old.version},{type:'lesson' as const,targetId:priorLesson.id,version:priorLesson.version}]
   for(const b of oldBookmarks)await src.bookmarks.add({...b,id:bookmarkId(profile.profileId,b.type,b.targetId,b.version),profileId:profile.profileId,createdAt:new Date().toISOString()})
   const backup=await createFullBackup(src);backup.appVersion='1.17.0';backup.contentRelease='andcode-1.17.0-curriculum-preview'
   const preview=await previewFullRestore(await signed(backup),dst)
   expect(missingVersions(preview.backup)).toContain('Question '+old.id+'@'+old.version)
   await restoreFullBackup(preview.backup,preview.currentKey,dst)
   const records=await listSessions(dst),restored=records.find(r=>r.id===s.id) as PracticeSession
   expect(restored.slots).toEqual(s.slots);expect(restored.slots[0].answer?.correct).toBe(true)
   expect(restored.slots[0].question.options.find(o=>o.id===old.correctOptionId)?.text).toBe('6')
   expect(metrics(records).completedIds).toContain(priorLesson.id)
   expect(metrics(records).answered).toBe(1)
   expect(reviewStats(records).current).toHaveLength(0)
   const saved=await listBookmarks(dst),newQ=questionById(old.id)!
   const selection={type:'bookmarks' as const,filters:defaultFilters,includeDue:false,includeMistakes:false,includeBookmarks:true}
   expect(queue(records,saved,selection).map(q=>q.id)).toContain(old.id)
   expect(queue(records,saved,selection).find(q=>q.id===old.id)?.version).toBe(newQ.version)
   expect(bookmarkMatches(saved.find(b=>b.targetId===old.id)!,{type:'question',targetId:old.id,version:newQ.version})).toBe(true)
   await setBookmark({type:'question',targetId:old.id,version:newQ.version},true,dst)
   expect(await listBookmarks(dst)).toHaveLength(2)
   const r=await startReview({...selection,filters:{...defaultFilters,lesson:'B02.10'}},1,dst)
   expect(r.slots[0].question).toEqual(newQ);expect(answer(old.id)).toBe('13')
   await act(r.id,r.revision,{type:'abandon'},dst)
   const revised=await startPractice({...defaultFilters,lesson:'B02.07'},6,dst,undefined,true)
   expect(revised.slots.every(x=>x.question.version==='1.1.0')).toBe(true)
   await setBookmark({type:'question',targetId:old.id,version:newQ.version},false,dst)
   expect((await listBookmarks(dst)).some(b=>b.targetId===old.id)).toBe(false)
   const tampered=structuredClone(backup),p=tampered.sessions.find(s=>s.kind==='practice') as PracticeSession
   p.slots[0].question.rationale+=' tampered'
   await expect(parseFullBackup(await signed(tampered))).rejects.toThrow('Question differs from the installed version.')
  }finally{await src.delete();await dst.delete()}
 })
})
