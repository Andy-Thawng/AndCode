import {db,validateProfile,type AndCodeDB,type SyncLink} from '../storage/database'
import {snapshot,validateCollection,backupFromCollection,type Collection} from '../storage/fullBackup'
import {bind,changed,decode,encode,mergeData,SyncProblem,type Side} from './model'
import type {Channel,Remote} from './transport'
import {sessionSchema,type StudySession} from '../domain/study'

const tables=(d:AndCodeDB)=>[d.profiles,d.sessions,d.bookmarks,d.labActivities,d.syncLinks]
async function capture(d:AndCodeDB){
 const state=await snapshot(d),link=await d.syncLinks.get('personal')
 return {state,link,key:JSON.stringify([state,link?.revision])}
}
const readLocal=(d:AndCodeDB)=>d.transaction('r',tables(d),()=>capture(d))
// The projected checkpoint is wire-compatible with every previous sync release.
// It describes the exact saved study state as paused, without mutating the active
// session or its local revision. Auto-pause later materializes this same row.
function pausedRow(s:StudySession):StudySession{
 return s.kind!=='exam'&&s.status==='active'?sessionSchema.parse({...s,status:'paused',revision:s.revision+1}):s
}
function projection(c:Collection):Collection{
 if(c.sessions.some(s=>s.kind==='exam'&&s.status==='active'))throw new SyncProblem('Finish your timed exam on this device first.')
 return {...c,sessions:c.sessions.map(pausedRow)}
}
const unavailable={linked:false,active:false,timed:false,dirty:false}
export async function syncReadiness(d=db){
 return d.transaction('r',tables(d),async()=>{
  const link=await d.syncLinks.get('personal')
  if(!link?.enabled)return unavailable
  const p=await d.profiles.get('personal')
  if(link.profileId!==p?.profileId)return unavailable
  const running=await d.sessions.where('status').equals('active').toArray()
  if(running.some(s=>s.kind==='exam'))return {linked:true,active:true,timed:true,dirty:true}
  const state=await snapshot(d)
  return {linked:true,active:running.length>0,timed:false,dirty:encode(projection(state))!==link.baseline}
 })
}
// A cheap head-only check; the ordinary guarded merge validates any changed payload.
export async function probeIncoming(channel:Channel,d=db,allowed=()=>true){
 const link=await d.transaction('r',d.profiles,d.sessions,d.syncLinks,async()=>{
  const l=await d.syncLinks.get('personal'),p=await d.profiles.get('personal')
  if(!l?.enabled||l.profileId!==p?.profileId||!allowed())return
  if(l.owner!==channel.owner)throw new SyncProblem('This local profile belongs to another sync account. Sign in with the original account.')
  if(await d.sessions.where('status').equals('active').filter(s=>s.kind==='exam').count())return
  return l
 })
 if(!link)return 'blocked' as const
 const stamp=channel.peek?await channel.peek():(await channel.read({stamp:link.stamp,text:link.baseline}))?.stamp
 const now=await d.syncLinks.get('personal')
 if(!allowed()||!now?.enabled||now.revision!==link.revision)return 'blocked' as const
 if(!stamp)throw new SyncProblem('The previous cloud copy is missing. Automatic upload stopped to protect your records.')
 return stamp===link.stamp?'unchanged' as const:'changed' as const
}
export type CheckpointResult={kind:'saved',link:SyncLink}|{kind:'retry'|'reconcile'|'idle'}
// Upload only while the cloud remains our last agreed copy. Never import into an
// active reader, overwrite a divergent cloud copy, or serialize a running exam.
export async function uploadCheckpoint(channel:Channel,d=db,allowed=()=>true):Promise<CheckpointResult>{
 const local=await readLocal(d),link=local.link
 if(!link?.enabled||!allowed())return {kind:'idle'}
 if(link.owner!==channel.owner||link.profileId!==local.state.profile.profileId)throw new SyncProblem('This local profile belongs to another sync account. Sign in with the original account.')
 if(!local.state.sessions.some(s=>s.status==='active')||local.state.sessions.some(s=>s.kind==='exam'&&s.status==='active'))return {kind:'idle'}
 const text=encode(projection(local.state))
 if(text===link.baseline)return {kind:'saved',link}
 // Validate the exact wire representation before reading/writing Firebase.
 decode(text)
 const remote=await channel.read({stamp:link.stamp,text:link.baseline})
 if(!remote)throw new SyncProblem('The previous cloud copy is missing. Automatic upload stopped to protect your records.')
 if(remote.text!==link.baseline&&remote.text!==text)return {kind:'reconcile'}
 const fresh=await readLocal(d)
 if(!allowed()||fresh.link?.revision!==link.revision||fresh.state.profile.profileId!==link.profileId)return {kind:'idle'}
 if(fresh.state.sessions.some(s=>s.kind==='exam'&&s.status==='active'))return {kind:'idle'}
 if(encode(projection(fresh.state))!==text)return {kind:'retry'}
 const stamp=remote.text===text?remote.stamp:await channel.write(text,remote)
 // If another local answer was saved during the network acknowledgement, keep
 // that newer local answer. The acknowledged snapshot still becomes the common
 // ancestor. Never write a checkpoint back across logout, restore or epoch change.
 return d.transaction('rw',d.profiles,d.syncLinks,async()=>{
  const current=await d.syncLinks.get('personal'),p=await d.profiles.get('personal')
  if(!allowed()||!current?.enabled||current.revision!==link.revision||p?.profileId!==link.profileId)return {kind:'idle'}
  const saved:SyncLink={...link,baseline:text,stamp,lastSync:new Date().toISOString(),revision:crypto.randomUUID()}
  await d.syncLinks.put(saved)
  return {kind:'saved',link:saved}
 })
}
export async function previewSync(channel:Channel,d=db){
 const local=await readLocal(d)
 const {state,link}=local
 if(link&&(link.owner!==channel.owner||link.profileId!==state.profile.profileId))
  throw new SyncProblem('This local profile belongs to another sync account. Sign in with the original account.')
 if(state.sessions.some(s=>s.status==='active'))throw new SyncProblem('Pause active study sessions or finish your timed exam before syncing.')
 const base=link?decode(link.baseline):undefined
 const remote=await channel.read(link?{stamp:link.stamp,text:link.baseline}:undefined)
 if(link&&!remote)throw new SyncProblem('The previous cloud copy is missing. Automatic upload stopped to protect your records.')
 const cloud=remote?decode(remote.text):undefined
 const merged=mergeData(base,state,cloud)
 return {local,remote,cloud,base,merged,owner:channel.owner}
}
export type Preview=Awaited<ReturnType<typeof previewSync>>

// Validate both checkpoints again at commit. Keep the user’s most recent local
// edits intact if a tab modifies data while the server is acknowledging a write.
export async function commitSync(channel:Channel,preview:Preview,choice?:Side,d=db,allowed=()=>true){
 const {local,owner}=preview
 if(owner!==channel.owner||!allowed())throw changed()
 if(preview.merged.problems.length&&!choice)throw new SyncProblem('Choose how to resolve the conflicting records before syncing.')
 const fresh=await readLocal(d)
 if(fresh.key!==local.key)throw changed()
 const remote=preview.remote
 const merged=mergeData(preview.base,fresh.state,preview.cloud,choice).data
 const text=encode(merged)
 // Validate the exact wire representation and size before attempting a remote write.
 const checked=decode(text)
 if(!allowed())throw changed()
 let stamp:string
 if(remote&&remote.text===text){
  // Recheck a potentially long-lived interactive preview before a pull-only merge.
  if(!local.link?.enabled||choice){
   const current=await channel.read(remote)
   if(!current||current.stamp!==remote.stamp||current.text!==remote.text)throw changed()
  }
  stamp=remote.stamp
 }else stamp=await channel.write(text,remote)
 if(!allowed())throw changed()
 return d.transaction('rw',tables(d),async()=>{
  const current=await capture(d)
  if(!allowed()||current.key!==local.key)throw changed()
  const p=validateProfile(await d.profiles.get('personal'))
  const changedLocally=text!==encode(current.state)
  // Rotate the local profile epoch only on incoming changes. Other tabs cannot
  // commit stale drafts. Sessions keep their existing IDs, snapshots and revisions.
  const profileId=changedLocally?crypto.randomUUID():p.profileId
  const now=new Date().toISOString()
  if(changedLocally){
   const c=bind(checked,{...current.state.profile,profileId})
   validateCollection(c)
   await d.sessions.clear();await d.bookmarks.clear();await d.labActivities.clear()
   await d.sessions.bulkAdd(c.sessions);await d.bookmarks.bulkAdd(c.bookmarks);await d.labActivities.bulkAdd(c.labActivities)
   await d.profiles.put(validateProfile({...p,profileId,preferences:c.profile.preferences,updatedAt:now,revision:p.revision+1}))
  }
  const link:SyncLink={id:'personal',owner,enabled:true,profileId,baseline:text,stamp,lastSync:now,revision:crypto.randomUUID()}
  await d.syncLinks.put(link)
  return link
 })
}
// Local lifecycle pausing is independent of network availability and the upload
// lock. The same transaction verifies enrollment and leaves a timed exam untouched.
async function pauseRows(d:AndCodeDB,automatic:boolean){
 return d.transaction('rw',d.profiles,d.sessions,d.syncLinks,async()=>{
  const p=validateProfile(await d.profiles.get('personal'))
  if(automatic){
   const link=await d.syncLinks.get('personal')
   if(!link?.enabled||link.profileId!==p.profileId)return 'off' as const
  }
  const rows=(await d.sessions.where('profileId').equals(p.profileId).toArray()).map(x=>sessionSchema.parse(x))
  if(rows.some(s=>s.kind==='exam'&&s.status==='active')){
   if(automatic)return 'exam' as const
   throw new SyncProblem('Finish your timed exam on this device first.')
  }
  const active=rows.filter(s=>s.status==='active')
  for(const s of active)await d.sessions.put(pausedRow(s))
  return active.length?'paused' as const:'idle' as const
 })
}
export const pauseForHandoff=(d=db)=>pauseRows(d,false)
export const autoPauseForHandoff=(d=db)=>pauseRows(d,true)
export async function disconnect(d=db){
 return d.transaction('rw',d.syncLinks,async()=>{
  const link=await d.syncLinks.get('personal')
  if(link)await d.syncLinks.put({...link,enabled:false,revision:crypto.randomUUID()})
 })
}
export async function recoveryCopies(p:Preview){
 // Both versions remain downloadable with the regular import format before a
 // conflicting session is resolved. Bind cloud rows to the device's backup profile.
 const result=[await backupFromCollection(p.local.state)]
 if(p.cloud)result.push(await backupFromCollection(bind(p.cloud,p.local.state.profile)))
 return result
}
