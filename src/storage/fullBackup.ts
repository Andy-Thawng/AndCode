import {z} from 'zod'
import {db,openProfile,validateProfile,type AndCodeDB} from './database'
import {preferenceSchema} from '../domain/preferences'
import {sessionSchema,unfinished} from '../domain/study'
import {bookmarkSchema,bookmarkId} from '../domain/review'
import {labActivitySchema} from '../domain/lab'
import {baseCatalog,catalog,questionCandidates} from '../content/repository'
import type {Question} from '../content/schema'
import {finalizeExam} from './examRepository'

export const MAX_FULL_BACKUP_BYTES=32*1024*1024
const maxRecords=25000
const version=z.string().regex(/^\d+\.\d+\.\d+$/)
const sourceProfile=z.object({profileId:z.uuid(),createdAt:z.iso.datetime(),preferences:preferenceSchema}).strict()
export const collection=z.object({
 profile:sourceProfile,
 sessions:z.array(sessionSchema).max(maxRecords),
 bookmarks:z.array(bookmarkSchema).max(maxRecords),
 labActivities:z.array(labActivitySchema).max(maxRecords)
}).strict()
const payloadSchema=collection.extend({format:z.literal('andcode-study-backup'),formatVersion:z.literal(1),schemaVersion:z.literal(4),appVersion:version,contentRelease:z.string().min(1),exportedAt:z.iso.datetime()}).strict()
const fileSchema=payloadSchema.extend({checksum:z.string().regex(/^[a-f0-9]{64}$/)}).strict()
export type FullBackup=z.infer<typeof fileSchema>
export type Collection=z.infer<typeof collection>
type Snapshot=Collection&{revision:number,lastExportAt:string|null,updatedAt:string}
export type FullRestorePreview={backup:FullBackup; current:Snapshot; currentKey:string}
const json=(value:unknown)=>JSON.stringify(value)
const unique=(ids:string[])=>new Set(ids).size===ids.length
const same=(a:unknown,b:unknown)=>json(a)===json(b)
const key=(id:string,v:string)=>id+'@'+v
const currentLessons=new Map((catalog?.pilots??[]).map(p=>[key(p.id,p.version),p]))
const currentQuestions=new Map(questionCandidates('all','all','all').map(q=>[key(q.id,q.version),q] as const))
const baseLessons=baseCatalog?.pilots??[]
export const knownLessons=new Map([...baseLessons,...(catalog?.pilots??[])].map(p=>[key(p.id,p.version),p]))
export const knownQuestions=new Map([...baseLessons.flatMap(p=>p.questions),...(baseCatalog?.supplementalQuestions??[]),...currentQuestions.values()].map(q=>[key(q.id,q.version),q] as const))

function validateQuestion(q:Question){
 const ids=q.options.map(o=>o.id)
 if(!q.id.startsWith(q.lessonId+'-')||!unique(ids)||!ids.includes(q.correctOptionId)||q.options.some(o=>!o.id.startsWith(q.id+'-'))||!unique(q.objectiveIds)||!unique(q.sourceIds)||q.lessonId.startsWith('A')&&ids.length!==4)throw Error('Invalid historical question snapshot.')
 const known=knownQuestions.get(key(q.id,q.version))
 if(known&&!same(known,q))throw Error('Question differs from the installed version.')
}
export function validateCollection(c:Collection){
 const records=[...c.sessions,...c.bookmarks,...c.labActivities]
 if(records.length>maxRecords||records.some(r=>r.profileId!==c.profile.profileId)||!unique(c.sessions.map(x=>x.id))||!unique(c.bookmarks.map(x=>x.id))||!unique(c.labActivities.map(x=>x.id)))throw Error('Duplicate or foreign study records.')
 const running=c.sessions.filter(unfinished)
 if(running.filter(s=>s.kind!=='learn').length>1||!unique(running.flatMap(s=>s.kind==='learn'?[s.pilot.id]:[])))throw Error('Conflicting unfinished sessions.')
 for(const s of c.sessions){
  if(s.kind==='learn'){
   const p=s.pilot,known=knownLessons.get(key(p.id,p.version))
   if(known&&!same(known,p))throw Error('Lesson differs from the installed version.')
   const objectives=p.objectives.map(o=>o.id)
   if(!unique(objectives)||!unique(p.sourceIds)||!unique(p.questions.map(q=>q.id))||p.minutes[0]>p.minutes[1]||p.questions.some(q=>q.lessonId!==p.id||q.objectiveIds.some(id=>!objectives.includes(id))))throw Error('Invalid historical lesson snapshot.')
   p.questions.forEach(validateQuestion)
  }else s.slots.forEach(x=>validateQuestion(x.question))
 }
 for(const b of c.bookmarks){
  if(!(b.type==='lesson'?/^[AB]\d{2}\.\d{2}$/:/^[AB]\d{2}\.\d{2}-Q\d{2}$/).test(b.targetId))throw Error('Invalid bookmark target.')
 }
}
export async function digest(value:unknown){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json(value)))
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
}
function sizeCheck(text:string){
 if(new TextEncoder().encode(text).length>MAX_FULL_BACKUP_BYTES)throw Error('Backup exceeds 32 MiB.')
}
const byId=<T extends {id:string}>(rows:T[])=>rows.sort((a,b)=>a.id.localeCompare(b.id))
// Called within one transaction across every authoritative store. Profile identity is an epoch.
export async function snapshot(database:AndCodeDB):Promise<Snapshot>{
 const p=validateProfile(await database.profiles.get('personal'))
 const c=collection.parse({profile:{profileId:p.profileId,createdAt:p.createdAt,preferences:p.preferences},sessions:byId(await database.sessions.toArray()),bookmarks:byId(await database.bookmarks.toArray()),labActivities:byId(await database.labActivities.toArray())})
 validateCollection(c)
 if(await database.profiles.count()!==1)throw Error('Unexpected local profile records.')
 return {...c,revision:p.revision,lastExportAt:p.lastExportAt,updatedAt:p.updatedAt}
}
async function readSnapshot(database:AndCodeDB){
 await openProfile(database)
 return database.transaction('r',database.profiles,database.sessions,database.bookmarks,database.labActivities,()=>snapshot(database))
}
export async function createFullBackup(database=db):Promise<FullBackup>{
 const c=await readSnapshot(database)
 return backupFromCollection(c)
}
export async function backupFromCollection(c:Collection):Promise<FullBackup>{
 validateCollection(c)
 const payload=payloadSchema.parse({...collection.parse({profile:c.profile,sessions:c.sessions,bookmarks:c.bookmarks,labActivities:c.labActivities}),format:'andcode-study-backup',formatVersion:1,schemaVersion:4,appVersion:'1.27.0',contentRelease:catalog?.releaseId??'unavailable',exportedAt:new Date().toISOString()})
 sizeCheck(json({...payload,checksum:'0'.repeat(64)}))
 return {...payload,checksum:await digest(payload)}
}
export async function parseFullBackup(text:string):Promise<FullBackup>{
 sizeCheck(text)
 const file=fileSchema.parse(JSON.parse(text))
 const {checksum,...raw}=file
 const payload=payloadSchema.parse(raw)
 if(await digest(payload)!==checksum)throw Error('Study backup integrity check failed.')
 validateCollection(payload)
 return file
}
export function backupCounts(c:Collection){
 return {lessons:c.sessions.filter(s=>s.kind==='learn').length,practice:c.sessions.filter(s=>s.kind==='practice'&&!s.mode).length,review:c.sessions.filter(s=>s.kind==='practice'&&s.mode==='review').length,exams:c.sessions.filter(s=>s.kind==='exam').length,answers:c.sessions.reduce((n,s)=>n+(s.kind==='learn'?0:s.slots.filter(x=>x.answer).length),0),bookmarks:c.bookmarks.length,lab:c.labActivities.length,unfinished:c.sessions.filter(unfinished).length}
}
export function missingVersions(c:Collection){
 const missing=new Set<string>()
 for(const s of c.sessions){
  if(s.kind==='learn'){if(!currentLessons.has(key(s.pilot.id,s.pilot.version)))missing.add('Lesson '+key(s.pilot.id,s.pilot.version))}
  else for(const x of s.slots)if(!currentQuestions.has(key(x.question.id,x.question.version)))missing.add('Question '+key(x.question.id,x.question.version))
 }
 for(const b of c.bookmarks)if(!(b.type==='lesson'?currentLessons:currentQuestions).has(key(b.targetId,b.version)))missing.add((b.type==='lesson'?'Lesson ':'Question ')+key(b.targetId,b.version))
 return [...missing].sort()
}
export function runningTimed(c:Collection,now=Date.now()){
 return c.sessions.some(s=>s.kind==='exam'&&s.status==='active'&&Date.parse(s.deadline)>now)
}
export async function previewFullRestore(text:string,database=db):Promise<FullRestorePreview>{
 const backup=await parseFullBackup(text)
 const current=await readSnapshot(database)
 return {backup,current,currentKey:json(current)}
}
export async function restoreFullBackup(backup:FullBackup,expectedKey:string,database=db){
 // Recheck untrusted bytes before any write. The snapshot guard is a synchronous exact comparison
 // within the write transaction: no WebCrypto await while IndexedDB is open.
 const validated=await parseFullBackup(json(backup))
 return database.transaction('rw',database.profiles,database.sessions,database.bookmarks,database.labActivities,database.syncLinks,async()=>{
  const current=await snapshot(database)
  if(json(current)!==expectedKey)throw Error('Local data changed after preview. Choose the file again.')
  const now=Date.now()
  if(runningTimed(current,now))throw Error('Finish your current timed test before replacing study data.')
  const profileId=crypto.randomUUID()
  // A new collection identity invalidates old tab actions. Preserve historical session/activity IDs,
  // timestamps, answer order and revision; bookmark keys are rebound to the new identity.
  const sessions=validated.sessions.map(s=>sessionSchema.parse({...s,profileId}))
   .map(s=>s.kind==='exam'&&s.status==='active'&&now>=Date.parse(s.deadline)?finalizeExam(s,now):s)
  const bookmarks=validated.bookmarks.map(b=>bookmarkSchema.parse({...b,profileId,id:bookmarkId(profileId,b.type,b.targetId,b.version)}))
  const labActivities=validated.labActivities.map(a=>labActivitySchema.parse({...a,profileId}))
  const updated=validateProfile({id:'personal',profileId,createdAt:validated.profile.createdAt,preferences:validated.profile.preferences,revision:current.revision+1,lastExportAt:null,updatedAt:new Date(now).toISOString()})
  validateCollection({profile:updated,sessions,bookmarks,labActivities})
  await database.sessions.clear();await database.bookmarks.clear();await database.labActivities.clear()
  await database.sessions.bulkAdd(sessions);await database.bookmarks.bulkAdd(bookmarks);await database.labActivities.bulkAdd(labActivities)
  // An imported profile must opt in again before any cloud transfer.
  await database.syncLinks.clear()
  await database.profiles.put(updated)
  return updated
 })
}
