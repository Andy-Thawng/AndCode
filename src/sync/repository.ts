import {db,validateProfile,type AndCodeDB,type SyncLink} from '../storage/database'
import {snapshot,validateCollection,backupFromCollection,type Collection} from '../storage/fullBackup'
import {bind,changed,decode,encode,mergeData,SyncProblem,type Side} from './model'
import type {Channel,Remote} from './transport'
import {sessionSchema} from '../domain/study'

const tables=(d:AndCodeDB)=>[d.profiles,d.sessions,d.bookmarks,d.labActivities,d.syncLinks]
async function capture(d:AndCodeDB){
 const state=await snapshot(d),link=await d.syncLinks.get('personal')
 return {state,link,key:JSON.stringify([state,link?.revision])}
}
const readLocal=(d:AndCodeDB)=>d.transaction('r',tables(d),()=>capture(d))
// Observe the authoritative stores together, not delayed React session state.
// The normalized wire comparison ignores local-only settings and sync metadata.
export async function syncReadiness(d=db){
 return d.transaction('r',tables(d),async()=>{
  const link=await d.syncLinks.get('personal')
  if(!link?.enabled)return {linked:false,active:false,dirty:false}
  const p=await d.profiles.get('personal')
  if(link.profileId!==p?.profileId)return {linked:false,active:false,dirty:false}
  // Do not serialize large active exam/study drafts on every answer.
  if(await d.sessions.where('status').equals('active').count())return {linked:true,active:true,dirty:true}
  const state=await snapshot(d)
  return {linked:true,active:false,dirty:encode(state)!==link.baseline}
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
export async function pauseForHandoff(d=db){
 return d.transaction('rw',d.profiles,d.sessions,async()=>{
  const p=validateProfile(await d.profiles.get('personal'))
  const rows=(await d.sessions.where('profileId').equals(p.profileId).toArray()).map(x=>sessionSchema.parse(x))
  if(rows.some(s=>s.kind==='exam'&&s.status==='active'))throw new SyncProblem('Finish your timed exam on this device first.')
  for(const s of rows)if(s.status==='active'&&s.kind!=='exam')await d.sessions.put(sessionSchema.parse({...s,status:'paused',updatedAt:new Date().toISOString(),revision:s.revision+1}))
 })
}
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
