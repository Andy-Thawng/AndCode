import Dexie, { type Table } from 'dexie'
import { z } from 'zod'
import type { LabActivity } from '../domain/lab'
import type { Bookmark } from '../domain/review'
import type { StudySession } from '../domain/study'
import { DEFAULT_PREFERENCES, preferenceSchema, type Preferences } from '../domain/preferences'

const recordSchema = z.object({
  id:z.literal('personal'), profileId:z.uuid(), createdAt:z.iso.datetime(),
  updatedAt:z.iso.datetime(), revision:z.number().int().nonnegative(),
  lastExportAt:z.iso.datetime().nullable(),
  preferences:preferenceSchema
}).strict()
export type LocalProfile = z.infer<typeof recordSchema>

// Only local synchronization metadata. Authentication is managed by Firebase Auth.
export type SyncLink={id:'personal',owner:string,profileId:string,enabled:boolean,baseline:string,stamp:string,lastSync:string,revision:string}
export class AndCodeDB extends Dexie {
  syncLinks!: Table<SyncLink,'personal'>
  profiles!: Table<LocalProfile, 'personal'>
  sessions!: Table<StudySession, string>
  bookmarks!: Table<Bookmark,string>
  labActivities!: Table<LabActivity,string>
  constructor(name='andcode-local') {
    super(name)
    this.version(1).stores({profiles:'id, profileId'})
    this.version(2).stores({profiles:'id, profileId',sessions:'id, profileId, kind, status, updatedAt'})
    this.version(3).stores({profiles:'id, profileId',sessions:'id, profileId, kind, status, updatedAt',bookmarks:'id,profileId,type,targetId'})
    this.version(4).stores({profiles:'id, profileId',sessions:'id, profileId, kind, status, updatedAt',bookmarks:'id,profileId,type,targetId',labActivities:'id,profileId,completedAt'})
    this.version(5).stores({syncLinks:'id'})
  }
}
export const db = new AndCodeDB()
export function validateProfile(raw:unknown) { return recordSchema.parse(raw) }
export async function openProfile(database=db):Promise<LocalProfile> {
  await database.open()
  return database.transaction('rw', database.profiles, async()=>{
    const existing = await database.profiles.get('personal')
    if(existing) return validateProfile(existing)
    const now=new Date().toISOString()
    const row:LocalProfile={id:'personal', profileId:crypto.randomUUID(),createdAt:now,updatedAt:now,revision:0,lastExportAt:null,preferences:{...DEFAULT_PREFERENCES}}
    await database.profiles.add(row)
    return row
  })
}
// Patch validated fields against the latest committed data, rather than overwriting stale tabs.
export async function updatePreferences(patch:Partial<Preferences>,database=db,expectedProfileId?:string) {
  return database.transaction('rw',database.profiles,async()=>{
    const row=validateProfile(await database.profiles.get('personal'))
    if(expectedProfileId!==undefined&&row.profileId!==expectedProfileId)throw Error('Study data was replaced. Reopen the latest state.')
    const updated=validateProfile({...row,preferences:preferenceSchema.parse({...row.preferences,...patch}),revision:row.revision+1,updatedAt:new Date().toISOString()})
    await database.profiles.put(updated)
    return updated
  })
}
export async function markExported(database=db) {
  return database.transaction('rw',database.profiles,async()=>{
    const row=validateProfile(await database.profiles.get('personal'))
    const updated=validateProfile({...row,lastExportAt:new Date().toISOString(),revision:row.revision+1,updatedAt:new Date().toISOString()})
    await database.profiles.put(updated)
    return updated
  })
}
const backupPayloadSchema=z.object({
  format:z.literal('andcode-foundation-backup'), formatVersion:z.literal(1), schemaVersion:z.literal(1),
  exportedAt:z.iso.datetime(), preferences:preferenceSchema
}).strict()
const backupSchema=backupPayloadSchema.extend({checksum:z.string().regex(/^[a-f0-9]{64}$/)}).strict()
export type FoundationBackup=z.infer<typeof backupSchema>
async function sha256(value:unknown) {
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
export async function createBackup(row:LocalProfile):Promise<FoundationBackup> {
  const payload=backupPayloadSchema.parse({format:'andcode-foundation-backup',formatVersion:1,schemaVersion:1,exportedAt:new Date().toISOString(),preferences:row.preferences})
  return {...payload,checksum:await sha256(payload)}
}
export async function parseBackup(text:string):Promise<FoundationBackup> {
  if(new TextEncoder().encode(text).length>128_000) throw new Error('Backup exceeds 128 KB.')
  const parsed=backupSchema.parse(JSON.parse(text))
  const { checksum,...payload }=parsed
  // Zod constructs the payload in schema order. Integrity check is not authentication.
  if(await sha256(backupPayloadSchema.parse(payload))!==checksum) throw new Error('Backup integrity check failed.')
  return parsed
}
export async function restoreBackup(backup:FoundationBackup,expectedRevision:number,database=db) {
  const validated=await parseBackup(JSON.stringify(backup))
  return database.transaction('rw',database.profiles,async()=>{
    const row=validateProfile(await database.profiles.get('personal'))
    if(row.revision!==expectedRevision) throw new Error('Settings changed after preview. Reopen the backup and try again.')
    const updated=validateProfile({...row, preferences:validated.preferences,revision:row.revision+1,updatedAt:new Date().toISOString()})
    await database.profiles.put(updated)
    return updated
  })
}
