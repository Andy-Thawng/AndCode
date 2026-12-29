import {collection,validateCollection,knownLessons,knownQuestions,MAX_FULL_BACKUP_BYTES,type Collection} from '../storage/fullBackup'
import {bookmarkId} from '../domain/review'
import {DEFAULT_PREFERENCES} from '../domain/preferences'
import type {StudySession} from '../domain/study'

export class SyncProblem extends Error {}
export const changed=()=>new SyncProblem('Study data changed during sync. Check the latest copies and retry.')
const json=JSON.stringify
const same=(a:unknown,b:unknown)=>json(a)===json(b)
const byId=<T extends {id:string}>(a:T,b:T)=>a.id<b.id?-1:a.id>b.id?1:0
// Remove device identity and appearance choices before comparison or transmission.
const neutral='00000000-0000-4000-8000-000000000001'
const neutralProfile={profileId:neutral,createdAt:'2000-01-01T00:00:00.000Z',preferences:DEFAULT_PREFERENCES}
export const empty=():Collection=>({profile:neutralProfile,sessions:[],bookmarks:[],labActivities:[]})
export function bind(c:Collection,profile:Collection['profile']=neutralProfile):Collection{
 const profileId=profile.profileId
 const {dailyGoal,examDate}=c.profile.preferences
 return {
  profile:{...profile,preferences:{...profile.preferences,dailyGoal,examDate}},
  sessions:c.sessions.map(s=>({...s,profileId})).sort(byId),
  bookmarks:c.bookmarks.map(b=>({...b,profileId,id:bookmarkId(profileId,b.type,b.targetId,b.version)})).sort(byId),
  labActivities:c.labActivities.map(a=>({...a,profileId})).sort(byId)
 }
}
function checked(value:unknown){
 const c=collection.parse(value)
 validateCollection(c)
 if(c.sessions.some(s=>s.status==='active'))throw new SyncProblem('Pause active lessons, practice and review first. Finish any timed exam on its original device.')
 if(new TextEncoder().encode(json(c)).length>MAX_FULL_BACKUP_BYTES-1024)throw new SyncProblem('Study history exceeds the sync size limit. Your local records are still saved.')
 return c
}
// Reference known immutable snapshots by ID + exact version. A rare unavailable
// historical version travels in full. A missing required reference fails closed.
export function encode(c:Collection){
 const data=bind(c)
 return json(data,(k,v)=>{
  if((k==='pilot'||k==='question')&&v&&typeof v==='object'){
   const key=v.id+'@'+v.version
   const known=k==='pilot'?knownLessons.get(key):knownQuestions.get(key)
   if(known&&same(known,v))return key
  }
  return v
 })
}
export function decode(text:string):Collection{
 try{
  if(new TextEncoder().encode(text).length>MAX_FULL_BACKUP_BYTES)throw Error()
  // Bound expansion before parsing repeated references into frozen snapshots.
  let size=text.length
  const raw=JSON.parse(text,(k,v)=>{
   if((k==='pilot'||k==='question')&&typeof v==='string'){
    const known=k==='pilot'?knownLessons.get(v):knownQuestions.get(v)
    if(!known)throw Error()
    size+=json(known).length-v.length
    if(size>MAX_FULL_BACKUP_BYTES)throw Error()
    return known
   }
   return v
  })
  const c=checked(raw)
  if(encode(c)!==text)throw Error()
  return c
 }catch{throw new SyncProblem('The saved sync copy is invalid or needs a newer AndCode version. No local data was replaced.')}
}
export type Side='device'|'cloud'
export type Conflict={label:string,device:string,cloud:string}
const describe=(s:StudySession)=>s.kind==='learn'?s.pilot.title+' · '+s.status+' · step '+(s.position+1):
 (s.kind==='exam'?'Timed exam':s.mode==='review'?'Review':'Practice')+' · '+s.status+' · '+s.slots.filter(x=>x.answer).length+'/'+s.slots.length+' answered'
// Pausing/resuming alone changes local concurrency metadata, not study progress.
// Compare only paused untimed copies this way; all answers, positions, item order,
// content snapshots, timestamps of submitted answers, and terminal state still matter.
function sameSession(a:StudySession,b:StudySession|undefined){
 if(!b)return false
 if(a.kind==='exam'||b.kind==='exam'||a.status!=='paused'||b.status!=='paused')return same(a,b)
 const {revision:ar,updatedAt:at,...left}=a
 const {revision:br,updatedAt:bt,...right}=b
 return same(left,right)
}
export function mergeData(base:Collection|undefined,device:Collection,cloud:Collection|undefined,choice?:Side){
 const problems:Conflict[]=[]
 const left=bind(device),right=cloud??empty(),initial=base??empty()
 function resolve<T>(a:T,b:T,prior:T|undefined,describe:(v:T)=>string,label:string):T{
  if(same(a,b)||same(b,prior))return a
  if(same(a,prior))return b
  problems.push({label,device:describe(a),cloud:describe(b)})
  return choice==='cloud'?b:a
 }
 const goal=(field:'dailyGoal'|'examDate')=>resolve(left.profile.preferences[field],right.profile.preferences[field],
  initial.profile.preferences[field],v=>String(v??'No date'),field==='dailyGoal'?'Daily goal':'Exam date')
 const items=<T extends {id:string}>(rows:T[])=>new Map(rows.map(row=>[row.id,row]))
 const sessions=items(left.sessions),old=items(initial.sessions)
 for(const s of right.sessions){
  const local=sessions.get(s.id)
  if(!local){sessions.set(s.id,s);continue}
  const prior=old.get(s.id)
  // Prefer the already-published metadata for equivalent paused checkpoints.
  if(sameSession(local,s)||sameSession(local,prior))sessions.set(s.id,s)
  else if(sameSession(s,prior))sessions.set(s.id,local)
  else {
   problems.push({label:'Same session edited on both devices',device:describe(local),cloud:describe(s)})
   sessions.set(s.id,choice==='cloud'?s:local)
  }
 }
 // Different paused sessions competing for the same resume slot need a choice.
 // Preserve the losing session's submitted answers as abandoned history.
 const pending=new Map<string,StudySession>()
 for(const s of sessions.values())if(s.status==='paused'){
  const key=s.kind==='learn'?s.pilot.id:'practice'
  const other=pending.get(key)
  if(!other){pending.set(key,s);continue}
  const first=left.sessions.some(a=>a.id===other.id&&a.status==='paused')?other:s
  const second=first===s?other:s
  problems.push({label:'Two sessions need the same resume slot',device:describe(first),cloud:describe(second)})
  const losing=choice==='cloud'?first:second
  if(losing.kind==='exam')throw Error('Unexpected timed session')
  sessions.set(losing.id,{...losing,status:'abandoned',endedAt:losing.updatedAt,revision:losing.revision+1})
  pending.set(key,losing===first?second:first)
 }
 const labs=items(left.labActivities)
 for(const item of right.labActivities){
  const local=labs.get(item.id)
  if(local&&!same(local,item))throw new SyncProblem('Two different Lab records share an ID. Export both copies before proceeding.')
  labs.set(item.id,item)
 }
 // Relative to the last successful merge, propagate removals without resurrecting
 // deleted bookmarks. A bookmark explicitly re-created on one side wins a tie.
 const l=items(left.bookmarks),r=items(right.bookmarks),b=items(initial.bookmarks)
 const bookmarks:Collection['bookmarks']=[]
 for(const id of new Set([...l.keys(),...r.keys()])){
  const a=l.get(id),z=r.get(id),previous=b.get(id)
  const keep=same(a,z)||same(z,previous)?a:same(a,previous)?z:
   a&&z?(a.createdAt>z.createdAt?a:z):a??z
  if(keep)bookmarks.push(keep)
 }
 const data=bind(checked({profile:{...neutralProfile,preferences:{...DEFAULT_PREFERENCES,dailyGoal:goal('dailyGoal'),examDate:goal('examDate')}},
  sessions:[...sessions.values()],bookmarks,labActivities:[...labs.values()]}))
 return {data,problems}
}
