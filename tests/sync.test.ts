import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import {describe,it,expect,beforeEach,afterEach} from 'vitest'
import {randomBytes} from 'node:crypto'
import {AndCodeDB,openProfile,updatePreferences} from '../src/storage/database'
import {backupCounts,createFullBackup,digest,parseFullBackup,previewFullRestore,restoreFullBackup} from '../src/storage/fullBackup'
import {startExam,actExam} from '../src/storage/examRepository'
import {startLearning,startPractice,startReview,act,listSessions} from '../src/storage/studyRepository'
import {setBookmark,listBookmarks} from '../src/storage/bookmarkRepository'
import {completeLab,listLabActivities} from '../src/storage/labRepository'
import {defaultFilters,metrics,type PracticeSession} from '../src/domain/study'
import {reviewStats} from '../src/domain/review'
import {decode,encode,changed,mergeData,empty} from '../src/sync/model'
import {previewSync,commitSync,pauseForHandoff,recoveryCopies,disconnect,syncReadiness,probeIncoming,autoPauseForHandoff,uploadCheckpoint} from '../src/sync/repository'
import {compress,unpack,type Channel,type Remote} from '../src/sync/transport'

class TestChannel implements Channel {
 owner='project/one'
 remote:Remote|undefined
 writes=0
 peeks=0
 async peek(){this.peeks++;return this.remote?.stamp}
 afterWrite?:()=>Promise<void>
 async read(){return this.remote&&{...this.remote}}
 async write(text:string,expected?:Remote){
  if(this.remote?.stamp!==expected?.stamp)throw changed()
  this.remote={text,parts:1,stamp:String(++this.writes)}
  await this.afterWrite?.()
  return this.remote.stamp
 }
}
let a:AndCodeDB,b:AndCodeDB,c:TestChannel
beforeEach(async()=>{
 a=new AndCodeDB('pc-'+crypto.randomUUID());b=new AndCodeDB('phone-'+crypto.randomUUID())
 await openProfile(a);await openProfile(b);c=new TestChannel()
})
afterEach(async()=>{await a.delete();await b.delete()})
async function sync(d:AndCodeDB){return commitSync(c,await previewSync(c,d),undefined,d)}
const lab=()=>({type:'conversion' as const,input:'21',from:10 as const,to:2 as const})
describe('device sync',()=>{
 it('upgrades an existing schema 4 profile with saved sessions and leaves local-only operation available',async()=>{
  const p=await openProfile(a),s=await startLearning('B02.01',a)
  const name='old-'+crypto.randomUUID(),old=new Dexie(name)
  old.version(4).stores({profiles:'id, profileId',sessions:'id, profileId, kind, status, updatedAt',bookmarks:'id,profileId,type,targetId',labActivities:'id,profileId,completedAt'})
  await old.open();await old.table('profiles').put(p);await old.table('sessions').put(s);old.close()
  const upgraded=new AndCodeDB(name)
  try{
   expect(await openProfile(upgraded)).toEqual(p);expect(await listSessions(upgraded)).toEqual([s])
   expect(await upgraded.syncLinks.count()).toBe(0)
   expect((await createFullBackup(upgraded)).schemaVersion).toBe(4)
  }finally{await upgraded.delete()}
 })
 it('previews opt-in without writing, merges both devices and preserves per-device preferences and ID isolation',async()=>{
  await updatePreferences({dailyGoal:35,palette:'ember',reducedMotion:true},a)
  await updatePreferences({examDate:'2027-04-01',palette:'cherry'},b)
  const p=await openProfile(a),q=await openProfile(b)
  await completeLab(crypto.randomUUID(),lab(),a)
  await completeLab(crypto.randomUUID(),lab(),b)
  const first=await previewSync(c,a);expect(c.writes).toBe(0);expect(await a.syncLinks.count()).toBe(0)
  await commitSync(c,first,undefined,a);await sync(b);await sync(a)
  expect((await openProfile(a)).preferences).toMatchObject({palette:'ember',reducedMotion:true,dailyGoal:35,examDate:'2027-04-01'})
  expect((await openProfile(b)).preferences).toMatchObject({palette:'cherry',reducedMotion:false,dailyGoal:35,examDate:'2027-04-01'})
  expect((await listLabActivities(b))).toHaveLength(2)
  expect(c.remote!.text).not.toContain(p.profileId);expect(c.remote!.text).not.toContain(q.profileId)
  expect(c.remote!.text).not.toContain('cherry');expect(c.remote!.text).not.toContain('ember')
  await sync(b);await sync(a);expect(c.writes).toBe(2)
 })
 it('detects only syncable dirtiness, pauses and incoming merges without an upload echo',async()=>{
  expect(await syncReadiness(a)).toEqual({linked:false,active:false,timed:false,dirty:false})
  await sync(a);await sync(b)
  expect(await syncReadiness(a)).toEqual({linked:true,active:false,timed:false,dirty:false})
  await updatePreferences({palette:'ember',reducedMotion:true},a)
  expect((await syncReadiness(a)).dirty).toBe(false)
  const s=await startLearning('B02.01',a)
  expect(await syncReadiness(a)).toEqual({linked:true,active:true,timed:false,dirty:true})
  await act(s.id,s.revision,{type:'pause'},a)
  expect(await syncReadiness(a)).toEqual({linked:true,active:false,timed:false,dirty:true})
  await sync(a);await sync(b)
  expect((await syncReadiness(a)).dirty).toBe(false)
  expect((await syncReadiness(b)).dirty).toBe(false)
  expect(c.writes).toBe(2)
  await disconnect(b)
  expect((await syncReadiness(b)).linked).toBe(false)
 })
 it('probes unchanged heads without local writes and detects an incoming checkpoint even while active',async()=>{
  await sync(a);await sync(b)
  const previous=await b.syncLinks.get('personal')
  expect(await probeIncoming(c,b)).toBe('unchanged')
  expect(await b.syncLinks.get('personal')).toEqual(previous)
  const s=await startLearning('B02.01',a)
  await uploadCheckpoint(c,a)
  expect(await probeIncoming(c,b)).toBe('changed')
  await sync(b)
  expect(await probeIncoming(c,b)).toBe('unchanged')
  expect(await syncReadiness(a)).toMatchObject({active:true,dirty:false})
  await updatePreferences({dailyGoal:39},b);await sync(b)
  expect(await probeIncoming(c,a)).toBe('changed')
  expect((await listSessions(a))[0]).toMatchObject({status:'active',id:s.id})
  await autoPauseForHandoff(a);await sync(a)
  expect((await openProfile(a)).preferences.dailyGoal).toBe(39)
  await disconnect(b)
  const peeks=c.peeks
  expect(await probeIncoming(c,b)).toBe('blocked')
  expect(c.peeks).toBe(peeks)
 })
 it('uploads a paused projection during active study and materializes the identical checkpoint on leave',async()=>{
  await sync(a);await sync(b)
  let s=await startLearning('B02.01',a)
  s=await act(s.id,s.revision,{type:'next'},a) as typeof s
  expect(await uploadCheckpoint(c,a)).toMatchObject({kind:'saved'})
  expect((await listSessions(a))[0]).toEqual(s)
  expect((await syncReadiness(a)).dirty).toBe(false)
  expect(decode(c.remote!.text).sessions[0]).toMatchObject({status:'paused',position:1})
  // Repeated checkpoints and eventual auto-pause do not echo cloud writes.
  await uploadCheckpoint(c,a);expect(c.writes).toBe(2)
  expect(await autoPauseForHandoff(a)).toBe('paused')
  expect(await autoPauseForHandoff(a)).toBe('idle')
  expect((await syncReadiness(a)).dirty).toBe(false)
  await sync(a);await sync(b)
  expect(c.writes).toBe(2)
  expect((await listSessions(b))[0]).toMatchObject({id:s.id,status:'paused',position:1})
 })
 it('recovers an abruptly closed active sender without a false conflict after the receiver continues',async()=>{
  await sync(a);await sync(b)
  let s=await startLearning('A01.01',a)
  s=await act(s.id,s.revision,{type:'next'},a) as typeof s
  await uploadCheckpoint(c,a);await sync(b)
  let row=(await listSessions(b))[0]
  row=await act(row.id,row.revision,{type:'resume'},b)
  row=await act(row.id,row.revision,{type:'next'},b)
  await autoPauseForHandoff(b);await sync(b)
  // The sender never got the hide event; cold startup recovery pauses it now.
  expect((await listSessions(a))[0].status).toBe('active')
  await autoPauseForHandoff(a)
  const p=await previewSync(c,a);expect(p.merged.problems).toHaveLength(0)
  await commitSync(c,p,undefined,a)
  expect((await listSessions(a))[0]).toMatchObject({position:2,status:'paused'})
 })
 it('keeps a newer answer made during checkpoint acknowledgement and advances the baseline safely',async()=>{
  await sync(a)
  let s=await startPractice({...defaultFilters,lesson:'B02.10'},1,a)
  const option=s.slots[0].optionOrder[0]
  s=await act(s.id,s.revision,{type:'select',optionId:option},a) as PracticeSession
  c.afterWrite=async()=>{s=await act(s.id,s.revision,{type:'submit'},a) as PracticeSession}
  expect(await uploadCheckpoint(c,a)).toMatchObject({kind:'saved'})
  expect((await listSessions(a))[0]).toEqual(s)
  expect((await syncReadiness(a)).dirty).toBe(true)
  c.afterWrite=undefined
  await uploadCheckpoint(c,a);await sync(b)
  expect((await listSessions(b))[0]).toMatchObject({status:'paused',slots:s.slots})
 })
 it('refuses a divergent cloud during an active checkpoint and preserves conflict choice',async()=>{
  await sync(a);await sync(b)
  const s=await startLearning('B02.01',a)
  await autoPauseForHandoff(a);await sync(a);await sync(b)
  for(const d of [a,b]){
   let row=(await listSessions(d))[0]
   row=await act(s.id,row.revision,{type:'resume'},d)
   row=await act(s.id,row.revision,{type:'next'},d)
   if(d===b)await act(s.id,row.revision,{type:'next'},d)
  }
  await uploadCheckpoint(c,b)
  const before=c.writes
  expect(await uploadCheckpoint(c,a)).toEqual({kind:'reconcile'})
  expect(c.writes).toBe(before)
  expect((await listSessions(a))[0]).toMatchObject({status:'active',position:1})
  await autoPauseForHandoff(a)
  const p=await previewSync(c,a);expect(p.merged.problems).toHaveLength(1)
  await expect(commitSync(c,p,undefined,a)).rejects.toThrow('conflicting')
  await commitSync(c,p,'cloud',a);expect((await listSessions(a))[0]).toMatchObject({position:2})
 })
 it('does not auto-pause unlinked study or transmit active timed exam drafts',async()=>{
  const l=await startLearning('A01.01',a)
  expect(await autoPauseForHandoff(a)).toBe('off')
  expect((await listSessions(a))[0]).toEqual(l)
  await pauseForHandoff(a);await sync(a)
  let e=await startExam('a60',a)
  e=await actExam(e.id,e.revision,{type:'select',optionId:e.slots[0].optionOrder[0]},a)
  const before=c.writes
  expect(await autoPauseForHandoff(a)).toBe('exam')
  expect(await uploadCheckpoint(c,a)).toEqual({kind:'idle'})
  const peeks=c.peeks
  expect(await probeIncoming(c,a)).toBe('blocked');expect(c.peeks).toBe(peeks)
  expect(await syncReadiness(a)).toMatchObject({timed:true,active:true})
  expect(c.writes).toBe(before)
  expect((await listSessions(a)).find(x=>x.id===e.id)).toEqual(e)
 })
 it('uploads an active review with its original order and never revives a disconnected link',async()=>{
  // Create an incorrect submitted answer so a review session can be started.
  let practice=await startPractice({...defaultFilters,lesson:'B02.10'},1,a)
  const wrong=practice.slots[0].optionOrder.find(o=>o!==practice.slots[0].question.correctOptionId)!
  practice=await act(practice.id,practice.revision,{type:'select',optionId:wrong},a) as PracticeSession
  practice=await act(practice.id,practice.revision,{type:'submit'},a) as PracticeSession
  await act(practice.id,practice.revision,{type:'next'},a)
  await sync(a);await sync(b)
  let review=await startReview({type:'mistakes',filters:defaultFilters,includeDue:false,includeMistakes:true,includeBookmarks:false},1,a)
  review=await act(review.id,review.revision,{type:'select',optionId:review.slots[0].optionOrder[0]},a) as PracticeSession
  await uploadCheckpoint(c,a)
  await sync(b)
  expect((await listSessions(b)).find(x=>x.id===review.id)).toMatchObject({mode:'review',status:'paused',slots:review.slots})
  expect((await listSessions(a)).find(x=>x.id===review.id)).toEqual(review)
  review=await act(review.id,review.revision,{type:'submit'},a) as PracticeSession
  c.afterWrite=async()=>{await disconnect(a)}
  expect(await uploadCheckpoint(c,a)).toEqual({kind:'idle'})
  expect((await a.syncLinks.get('personal'))?.enabled).toBe(false)
  expect((await listSessions(a)).find(x=>x.id===review.id)).toEqual(review)
 })
 it('preserves paused lesson checkpoints, solution state and a draft answer with exact option order, then syncs completed history once',async()=>{
  let lesson=await startLearning('B02.07',a)
  for(let i=0;i<lesson.pilot.sections.length+1;i++)lesson=await act(lesson.id,lesson.revision,{type:'next'},a) as typeof lesson
  lesson=await act(lesson.id,lesson.revision,{type:'hint'},a) as typeof lesson
  lesson=await act(lesson.id,lesson.revision,{type:'reveal'},a) as typeof lesson
  let practice=await startPractice({...defaultFilters,lesson:'B02.10'},1,a)
  const x=practice.slots[0],wrong=x.optionOrder.find(v=>v!==x.question.correctOptionId)!
  practice=await act(practice.id,practice.revision,{type:'select',optionId:wrong},a) as PracticeSession
  await expect(previewSync(c,a)).rejects.toThrow('Pause')
  await pauseForHandoff(a);await sync(a)
  expect(c.remote!.text).not.toContain(lesson.pilot.guided.solution)
  await sync(b)
  const records=await listSessions(b),row=records.find(s=>s.id===practice.id) as PracticeSession
  expect(records.find(s=>s.id===lesson.id)).toMatchObject({position:lesson.position,solution:true,hints:1,status:'paused',pilot:lesson.pilot})
  expect(row.slots).toEqual(practice.slots)
  let s=await act(row.id,row.revision,{type:'resume'},b)
  s=await act(s.id,s.revision,{type:'submit'},b)
  s=await act(s.id,s.revision,{type:'next'},b)
  await sync(b);await sync(a);await sync(a)
  expect(metrics(await listSessions(a)).answered).toBe(1)
  expect(reviewStats(await listSessions(a),'2027-01-01').mistakes).toBe(1)
  const review=await startReview({type:'mistakes',filters:defaultFilters,includeDue:false,includeMistakes:true,includeBookmarks:false},1,a)
  await pauseForHandoff(a);await sync(a);await sync(b)
  expect((await listSessions(b)).find(x=>x.id===review.id)).toMatchObject({mode:'review',status:'paused',reviewType:'mistakes',slots:review.slots})
 })
 it('propagates bookmark removals while preserving unrelated offline additions from both sides',async()=>{
  const l=await startLearning('A01.01',a),q=l.pilot.questions[0]
  const target={type:'lesson' as const,targetId:l.pilot.id,version:l.pilot.version}
  await pauseForHandoff(a);await setBookmark(target,true,a);await sync(a);await sync(b)
  await setBookmark(target,false,b)
  await setBookmark({type:'question',targetId:q.id,version:q.version},true,a)
  await sync(a);await sync(b);await sync(a)
  expect((await listBookmarks(a)).map(x=>x.targetId)).toEqual([q.id])
  expect((await listBookmarks(b)).map(x=>x.targetId)).toEqual([q.id])
 })
 it('blocks live exam transfer and then preserves finalized calibration, answers and timestamps',async()=>{
  let e=await startExam('a60',a)
  e=await actExam(e.id,e.revision,{type:'select',optionId:e.slots[0].question.correctOptionId},a)
  await expect(pauseForHandoff(a)).rejects.toThrow('timed exam')
  await expect(sync(a)).rejects.toThrow('timed exam')
  expect(c.writes).toBe(0)
  e=await actExam(e.id,e.revision,{type:'submit'},a)
  await sync(a);await sync(b)
  expect((await listSessions(b))[0]).toEqual({...e,profileId:(await openProfile(b)).profileId})
  expect(backupCounts(await createFullBackup(b))).toMatchObject({exams:1,answers:1})
 })
 it('keeps conflicting copies for review, supports ordinary backup recovery and only resolves on explicit choice',async()=>{
  const s=await startLearning('A01.01',a);await pauseForHandoff(a);await sync(a);await sync(b)
  for(const d of [a,b]){
   let l=(await listSessions(d))[0]
   l=await act(s.id,l.revision,{type:'resume'},d)
   l=await act(s.id,l.revision,{type:'next'},d)
   if(d===a)l=await act(s.id,l.revision,{type:'next'},d)
   await pauseForHandoff(d)
  }
  await sync(a)
  const p=await previewSync(c,b)
  expect(p.merged.problems).toHaveLength(1)
  await expect(commitSync(c,p,undefined,b)).rejects.toThrow('conflicting')
  const files=await recoveryCopies(p)
  for(const file of files)expect(await parseFullBackup(JSON.stringify(file))).toEqual(file)
  expect(files.map(f=>f.sessions[0].position)).toEqual([1,2])
  await commitSync(c,p,'cloud',b)
  expect((await listSessions(b))[0].position).toBe(2)
  await sync(b);expect(c.writes).toBe(2)
 })
 it('retains two independent practice histories but only one resume slot after explicit resolution',async()=>{
  const p=await startPractice(defaultFilters,3,a),q=await startPractice(defaultFilters,2,b)
  await pauseForHandoff(a);await pauseForHandoff(b)
  await sync(a);const v=await previewSync(c,b)
  expect(v.merged.problems[0].label).toContain('resume slot')
  await commitSync(c,v,'device',b);await sync(a)
  for(const d of [a,b]){
   const list=await listSessions(d)
   expect(list.find(x=>x.id===p.id)?.status).toBe('abandoned')
   expect(list.find(x=>x.id===q.id)?.status).toBe('paused')
  }
 })
 it('rejects stale cloud commits, stale local previews, unexpected missing copies and edits made in flight',async()=>{
  await sync(a);await sync(b);await updatePreferences({dailyGoal:29},a)
  const staleRemote=await previewSync(c,a)
  await updatePreferences({dailyGoal:34},b);await sync(b)
  await expect(commitSync(c,staleRemote,undefined,a)).rejects.toThrow('changed')
  const staleLocal=await previewSync(c,a);await updatePreferences({dailyGoal:26},a)
  await expect(commitSync(c,staleLocal,'device',a)).rejects.toThrow('changed')
  const conflict=await previewSync(c,a);expect(conflict.merged.problems[0].label).toBe('Daily goal')
  c.afterWrite=async()=>{await updatePreferences({dailyGoal:45},a)}
  await expect(commitSync(c,conflict,'device',a)).rejects.toThrow('changed')
  expect((await openProfile(a)).preferences.dailyGoal).toBe(45)
  c.remote=undefined;await expect(previewSync(c,a)).rejects.toThrow('missing')
 })
 it('refuses wrong-account sync and malformed copies, disables automatic sync on backup restore and excludes metadata from backups',async()=>{
  await sync(a)
  await disconnect(a)
  expect((await a.syncLinks.get('personal'))?.enabled).toBe(false)
  c.owner='project/other';await expect(previewSync(c,a)).rejects.toThrow('original account')
  c.owner='project/one'
  const saved=c.remote!
  c.remote={...saved,text:'{}'};await expect(previewSync(c,a)).rejects.toThrow('invalid')
  c.remote=saved;await sync(a)
  const backup=await createFullBackup(a)
  expect(JSON.stringify(backup)).not.toContain('project/one')
  const preview=await previewFullRestore(JSON.stringify(backup),a)
  await restoreFullBackup(preview.backup,preview.currentKey,a)
  expect(await a.syncLinks.count()).toBe(0)
 })
 it('round-trips multi-part gzip payloads and rejects damaged bytes and invalid snapshots',async()=>{
  const text=randomBytes(680000).toString('base64')
  const parts=await compress(text),hash=await digest(text)
  expect(parts.length).toBeGreaterThan(1)
  expect(await unpack(parts,hash)).toBe(text)
  await expect(unpack(parts.slice(1),hash)).rejects.toThrow('validation')
  await expect(unpack(parts,'0'.repeat(64))).rejects.toThrow('validation')
  const s=await startLearning('A01.01',a);await pauseForHandoff(a)
  const encoded=encode(await createFullBackup(a))
  expect(decode(encoded).sessions[0].id).toBe(s.id)
  expect(()=>decode(encoded.replace('A01.01@','Z99.99@'))).toThrow('invalid')
  expect(mergeData(undefined,empty(),empty()).problems).toEqual([])
 })
})
