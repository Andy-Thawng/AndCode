import 'fake-indexeddb/auto'
import {beforeEach,afterEach,it,expect} from 'vitest'
import {AndCodeDB,openProfile,updatePreferences,createBackup,parseBackup,restoreBackup} from '../src/storage/database'
import {startLearning,startPractice,startReview,act,listSessions} from '../src/storage/studyRepository'
import {startExam,actExam} from '../src/storage/examRepository'
import {setBookmark,listBookmarks} from '../src/storage/bookmarkRepository'
import {completeLab,listLabActivities} from '../src/storage/labRepository'
import {defaultFilters,metrics,type PracticeSession,type ExamSession} from '../src/domain/study'
import {availableQuestions,reviewStats} from '../src/domain/review'
import {backupCounts,createFullBackup,parseFullBackup,previewFullRestore,restoreFullBackup,missingVersions,MAX_FULL_BACKUP_BYTES,type FullBackup} from '../src/storage/fullBackup'
let source:AndCodeDB,target:AndCodeDB
beforeEach(async()=>{
 source=new AndCodeDB('backup-source-'+crypto.randomUUID());target=new AndCodeDB('backup-target-'+crypto.randomUUID())
 await openProfile(source);await openProfile(target)
})
afterEach(async()=>{await source.delete();await target.delete()})
const raw=(b:FullBackup)=>JSON.stringify(b)
async function signed(b:FullBackup){
 const {checksum:_,...payload}=b
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)))
 return JSON.stringify({...payload,checksum:Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')})
}
async function fixture(){
 await updatePreferences({palette:'cherry',dailyGoal:55,examDate:'2027-04-01'},source)
 let l=await startLearning('A01.01',source)
 l=await act(l.id,l.revision,{type:'next'},source) as typeof l
 await act(l.id,l.revision,{type:'pause'},source)
 let p=await startPractice(defaultFilters,1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.options.find(o=>o.id!==q.correctOptionId)!.id},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 let r=await startReview({type:'bookmarks',filters:defaultFilters,includeDue:false,includeMistakes:false,includeBookmarks:true},1,source)
 r=await act(r.id,r.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 r=await act(r.id,r.revision,{type:'submit'},source) as PracticeSession
 await act(r.id,r.revision,{type:'next'},source)
 const now=Date.now()-10000
 let e=await startExam('a5',source,now)
 e=await actExam(e.id,e.revision,{type:'select',optionId:e.slots[0].question.correctOptionId},source,now+100)
 await actExam(e.id,e.revision,{type:'submit'},source,now+200)
 await completeLab(crypto.randomUUID(),{type:'conversion',input:'45',from:10,to:2},source)
 return createFullBackup(source)
}
it('round trips all record types across profiles with same session IDs and derived metrics',async()=>{
 const b=await fixture(),p=await previewFullRestore(raw(b),target)
 expect(backupCounts(b)).toEqual({lessons:1,practice:1,review:1,exams:1,answers:3,bookmarks:1,lab:1,unfinished:1})
 expect(backupCounts(p.current).answers).toBe(0)
 const oldTarget=await openProfile(target)
 await restoreFullBackup(p.backup,p.currentKey,target)
 const actual=await createFullBackup(target)
 expect(actual.profile.preferences).toEqual(b.profile.preferences)
 expect(actual.profile.profileId).not.toBe(oldTarget.profileId)
 expect(actual.profile.profileId).not.toBe(b.profile.profileId)
 expect(actual.sessions).toEqual(b.sessions.map(s=>({...s,profileId:actual.profile.profileId})))
 expect(actual.labActivities.map(a=>({...a,profileId:b.profile.profileId}))).toEqual(b.labActivities)
 expect((await listBookmarks(target)).map(({type,targetId,version,createdAt})=>({type,targetId,version,createdAt}))).toEqual(b.bookmarks.map(({type,targetId,version,createdAt})=>({type,targetId,version,createdAt})))
 expect(metrics(actual.sessions)).toEqual(metrics(b.sessions))
 expect(reviewStats(actual.sessions)).toEqual(reviewStats(b.sessions))
 target.close();await openProfile(target);expect((await listSessions(target)).length).toBe(4)
 // Repeated replacement is idempotent for answers and history (not append/merge).
 const again=await previewFullRestore(raw(b),target);await restoreFullBackup(again.backup,again.currentKey,target)
 expect(backupCounts(await createFullBackup(target))).toEqual(backupCounts(b))
 await expect(restoreFullBackup(again.backup,again.currentKey,target)).rejects.toThrow('changed')
})
it('preview and cancel are reads, and replace removes post-backup local records',async()=>{
 const b=await fixture()
 await startLearning('B02.01',target);await completeLab(crypto.randomUUID(),{type:'trace',fixtureId:'swap',inputs:[1,2]},target)
 const before=await createFullBackup(target),p=await previewFullRestore(raw(b),target)
 expect((await listSessions(target)).map(s=>s.id)).toEqual(before.sessions.map(s=>s.id))
 expect((await listLabActivities(target))[0].id).toBe(before.labActivities[0].id)
 await restoreFullBackup(p.backup,p.currentKey,target)
 const after=await createFullBackup(target)
 expect(after.sessions.some(s=>s.id===before.sessions[0].id)).toBe(false)
 expect(after.labActivities.some(s=>s.id===before.labActivities[0].id)).toBe(false)
})
it('rejects a changed local checkpoint, bookmark or lab record since preview',async()=>{
 const b=await fixture(),s=await startLearning('A01.01',target)
 let p=await previewFullRestore(raw(b),target)
 await act(s.id,s.revision,{type:'next'},target)
 await expect(restoreFullBackup(p.backup,p.currentKey,target)).rejects.toThrow('changed')
 p=await previewFullRestore(raw(b),target)
 const q=availableQuestions()[0];await setBookmark({type:'question',targetId:q.id,version:q.version},true,target)
 await expect(restoreFullBackup(p.backup,p.currentKey,target)).rejects.toThrow('changed')
 p=await previewFullRestore(raw(b),target)
 await completeLab(crypto.randomUUID(),{type:'conversion',input:'4',from:10,to:2},target)
 await expect(restoreFullBackup(p.backup,p.currentKey,target)).rejects.toThrow('changed')
 expect((await listSessions(target))[0]).toMatchObject({position:1})
 expect((await listBookmarks(target)).length).toBe(1)
 expect((await listLabActivities(target)).length).toBe(1)
})
it('rejects damaged, malformed, unsupported, oversized and duplicate/foreign records even with valid checksum',async()=>{
 const b=await fixture(),old=await openProfile(target)
 const bad=structuredClone(b);bad.profile.preferences.dailyGoal=111
 await expect(previewFullRestore(raw(bad),target)).rejects.toThrow('integrity')
 await expect(parseFullBackup('x'.repeat(MAX_FULL_BACKUP_BYTES+1))).rejects.toThrow('32 MiB')
 await expect(parseFullBackup('not JSON')).rejects.toThrow()
 await expect(parseFullBackup(JSON.stringify({...b,formatVersion:2}))).rejects.toThrow()
 for(const mutate of [
  (v:FullBackup)=>v.sessions.push(v.sessions[0]),
  (v:FullBackup)=>{v.sessions[0].profileId=crypto.randomUUID()},
  (v:FullBackup)=>{const s=v.sessions.find(x=>x.kind==='exam') as ExamSession;s.slots[0].question.correctOptionId='bad'},
  (v:FullBackup)=>{const s=v.sessions.find(x=>x.kind==='exam') as ExamSession;s.slots[0].question.rationale='Changed content'},
  (v:FullBackup)=>{const s=v.sessions.find(x=>x.kind==='learn')!;v.sessions.push({...s,id:crypto.randomUUID()})},
 ]){
  const v=structuredClone(b);mutate(v);await expect(previewFullRestore(await signed(v),target)).rejects.toThrow()
 }
 expect(await openProfile(target)).toEqual(old)
 expect(await target.sessions.count()).toBe(0)
})
it('retains unavailable historical question/bookmark versions and reports them in preview',async()=>{
 const b=await fixture(),p=b.sessions.find(s=>s.kind==='practice') as PracticeSession
 p.slots[0].question.version='0.0.1'
 const validated=await parseFullBackup(await signed(b))
 expect(missingVersions(validated)).toContain('Question '+p.slots[0].question.id+'@0.0.1')
 const preview=await previewFullRestore(raw(validated),target)
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 expect(missingVersions(await createFullBackup(target))).toContain('Question '+p.slots[0].question.id+'@0.0.1')
})
it('blocks replacing a current timed test, and expired incoming tests finalize without extending deadline',async()=>{
 const now=Date.now()-600000
 let exam=await startExam('a5',source,now)
 exam=await actExam(exam.id,exam.revision,{type:'select',optionId:exam.slots[0].question.correctOptionId},source,now+100)
 const b=await createFullBackup(source),current=await startExam('a5',target)
 let p=await previewFullRestore(raw(b),target)
 await expect(restoreFullBackup(p.backup,p.currentKey,target)).rejects.toThrow('Finish your current timed test')
 await actExam(current.id,current.revision,{type:'submit'},target)
 p=await previewFullRestore(raw(b),target);await restoreFullBackup(p.backup,p.currentKey,target)
 const result=(await listSessions(target))[0] as ExamSession
 expect(result).toMatchObject({id:exam.id,status:'completed',deadline:exam.deadline,endedAt:exam.deadline,finishReason:'expired'})
 expect(result.slots.filter(x=>x.answer).length).toBe(1)
})
it('rolls back all stores when an imported row fails to write',async()=>{
 const b=await fixture(),l=await startLearning('B02.01',target)
 await updatePreferences({dailyGoal:87},target)
 const before=await openProfile(target),p=await previewFullRestore(raw(b),target)
 const deny=()=>{throw Error('simulated write failure')}
 target.labActivities.hook('creating',deny)
 await expect(restoreFullBackup(p.backup,p.currentKey,target)).rejects.toThrow('simulated write failure')
 target.labActivities.hook('creating').unsubscribe(deny)
 expect(await openProfile(target)).toEqual(before)
 expect((await listSessions(target)).map(s=>s.id)).toEqual([l.id])
 expect(await target.bookmarks.count()).toBe(0)
})
it('rejects actions from the previous collection after restoring the identical IDs and revisions',async()=>{
 const l=await startLearning('A01.01',source)
 const b=await createFullBackup(source)
 const p=await previewFullRestore(raw(b),source)
 await restoreFullBackup(p.backup,p.currentKey,source)
 await expect(act(l.id,l.revision,{type:'next'},source,l.profileId)).rejects.toThrow('changed')
 expect((await listSessions(source))[0]).toMatchObject({id:l.id,revision:l.revision,position:l.position})
})
it('old settings-only files restore settings without modifying the study collection',async()=>{
 const b=await fixture(),p=await previewFullRestore(raw(b),target);await restoreFullBackup(p.backup,p.currentKey,target)
 const legacy=await createBackup(await openProfile(source))
 const current=await updatePreferences({palette:'blue'},target)
 await restoreBackup(await parseBackup(JSON.stringify(legacy)),current.revision,target)
 expect((await openProfile(target)).preferences.palette).toBe('cherry')
 expect(backupCounts(await createFullBackup(target))).toEqual(backupCounts(b))
})
it('restores Phase 3.7 format with original lesson/question snapshots under the expanded catalog',async()=>{
 const lesson=await startLearning('A01.01',source)
 const p=await startPractice({...defaultFilters,lesson:'B02.01'},1,source)
 const b=await createFullBackup(source)
 b.appVersion='1.6.0';b.contentRelease='andcode-1.1.0-pilot'
 const preview=await previewFullRestore(await signed(b),target)
 expect(missingVersions(preview.backup)).toEqual([])
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await listSessions(target)
 expect(restored.find(s=>s.id===lesson.id)).toMatchObject({kind:'learn',pilot:lesson.pilot})
 expect(restored.find(s=>s.id===p.id)).toMatchObject({kind:'practice',slots:p.slots})
})

it('restores a v1.7.0 Phase 4.1 backup with an older pilot and its frozen question',async()=>{
 const l=await startLearning('A09.02',source)
 let p=await startPractice({...defaultFilters,lesson:'B02.03'},1,source)
 p=await act(p.id,p.revision,{type:'select',optionId:p.slots[0].question.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.7.0',contentRelease:'andcode-1.7.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(l.pilot.id).toBe('A09.02')
 expect(restored.appVersion).toBe('1.20.3')
})

it('restores a v1.8.0 Phase 4.2 backup with its previous lesson, answer and bookmark',async()=>{
 const l=await startLearning('A10.04',source)
 let p=await startPractice({...defaultFilters,lesson:'B03.03'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.8.0',contentRelease:'andcode-1.8.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A10.04')
 expect(restored.appVersion).toBe('1.20.3')
})

it('restores a v1.9.0 pre-sharding backup, preserving learning and practice records',async()=>{
 const l=await startLearning('A09.06',source)
 let p=await startPractice({...defaultFilters,lesson:'B03.04'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.9.0',contentRelease:'andcode-1.9.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A09.06')
 expect(restored.appVersion).toBe('1.20.3')
})

it('restores a v1.10.0 sharded-curriculum backup with lesson, answer and bookmark intact',async()=>{
 const l=await startLearning('A03.02',source)
 let p=await startPractice({...defaultFilters,lesson:'B02.08'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.10.0',contentRelease:'andcode-1.10.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 expect(missingVersions(preview.backup)).toEqual([])
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A03.02')
 expect(restored.appVersion).toBe('1.20.3')
})

it('restores a v1.11.0 Phase 4.5 backup with lesson, answer and bookmark intact',async()=>{
 const l=await startLearning('A09.09',source)
 let p=await startPractice({...defaultFilters,lesson:'B03.10'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.11.0',contentRelease:'andcode-1.11.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 expect(missingVersions(preview.backup)).toEqual([])
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A09.09')
 expect(restored.appVersion).toBe('1.20.3')
})

it('restores a v1.12.0 Phase 4.6 backup with lesson, answer and bookmark intact',async()=>{
 const l=await startLearning('A18.01',source)
 let p=await startPractice({...defaultFilters,lesson:'B03.11'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.12.0',contentRelease:'andcode-1.12.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 expect(missingVersions(preview.backup)).toEqual([])
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A18.01')
 expect(restored.appVersion).toBe('1.20.3')
})

it('restores a v1.13.0 Phase 4.7 backup with lesson, answer and bookmark intact',async()=>{
 const l=await startLearning('A17.01',source)
 let p=await startPractice({...defaultFilters,lesson:'B04.05'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.13.0',contentRelease:'andcode-1.13.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 expect(missingVersions(preview.backup)).toEqual([])
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A17.01')
 expect(restored.appVersion).toBe('1.20.3')
})

it('restores a v1.14.0 Phase 4.8 backup with lesson, answer and bookmark intact',async()=>{
 const l=await startLearning('A01.09',source)
 let p=await startPractice({...defaultFilters,lesson:'A11.08'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.14.0',contentRelease:'andcode-1.14.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 expect(missingVersions(preview.backup)).toEqual([])
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A01.09')
 expect(restored.appVersion).toBe('1.20.3')
})

it('restores a v1.15.0 Phase 4.9 backup with lesson, answer and bookmark intact',async()=>{
 const l=await startLearning('A09.10',source)
 let p=await startPractice({...defaultFilters,lesson:'A15.05'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion:'1.15.0',contentRelease:'andcode-1.15.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 expect(missingVersions(preview.backup)).toEqual([])
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A09.10')
 expect(restored.appVersion).toBe('1.20.3')
})

it.each(['1.16.0','1.16.1','1.16.2'])('restores a v%s Phase 4.10 backup with lesson, answer and bookmark intact',async(appVersion)=>{
 const l=await startLearning('A11.03',source)
 let p=await startPractice({...defaultFilters,lesson:'A22.03'},1,source)
 const q=p.slots[0].question
 p=await act(p.id,p.revision,{type:'select',optionId:q.correctOptionId},source) as PracticeSession
 p=await act(p.id,p.revision,{type:'submit'},source) as PracticeSession
 await act(p.id,p.revision,{type:'next'},source)
 await setBookmark({type:'question',targetId:q.id,version:q.version},true,source)
 const b=await createFullBackup(source)
 const old={...b,appVersion,contentRelease:'andcode-1.16.0-curriculum-preview'}
 const preview=await previewFullRestore(await signed(old),target)
 expect(missingVersions(preview.backup)).toEqual([])
 await restoreFullBackup(preview.backup,preview.currentKey,target)
 const restored=await createFullBackup(target)
 expect(restored.sessions).toEqual(b.sessions.map(s=>({...s,profileId:restored.profile.profileId})))
 expect(restored.bookmarks.map(x=>[x.targetId,x.version])).toEqual(b.bookmarks.map(x=>[x.targetId,x.version]))
 expect(l.pilot.id).toBe('A11.03')
 expect(restored.appVersion).toBe('1.20.3')
})
