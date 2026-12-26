import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AndCodeDB, openProfile, updatePreferences, createBackup, parseBackup, restoreBackup } from '../src/storage/database'
import { DEFAULT_PREFERENCES, resolveAppearance, daysUntil, dayKey, preferenceSchema } from '../src/domain/preferences'
import { tracks, planned, available, examPlans } from '../src/domain/planning'
let database:AndCodeDB
beforeEach(()=>{database=new AndCodeDB('test-'+crypto.randomUUID())})
afterEach(async()=>{await database.delete()})
describe('profile database',()=>{
 it('initializes one unique stable local profile across repeated opens',async()=>{
  const a=await openProfile(database),b=await openProfile(database);expect(a).toEqual(b);expect(await database.profiles.count()).toBe(1);expect(a.preferences).toEqual(DEFAULT_PREFERENCES)
 })
 it('preserves settings across close and reopen',async()=>{
  await openProfile(database);await updatePreferences({palette:'ember',dailyGoal:37},database);database.close()
  expect((await openProfile(database)).preferences).toMatchObject({palette:'ember',dailyGoal:37})
 })
 it('merges independent concurrent changes transactionally',async()=>{
  await openProfile(database);await Promise.all([updatePreferences({dailyGoal:45},database),updatePreferences({palette:'burgundy'},database)])
  const p=await openProfile(database);expect(p.preferences).toMatchObject({dailyGoal:45,palette:'burgundy'});expect(p.revision).toBe(2)
 })
 it('rejects invalid goal without changing the record',async()=>{
  const before=await openProfile(database);await expect(updatePreferences({dailyGoal:0},database)).rejects.toThrow();expect(await openProfile(database)).toEqual(before)
 })
 it('does not silently reset corrupted profile',async()=>{
  const row=await openProfile(database)
  await database.profiles.put({...row,preferences:{...row.preferences,dailyGoal:0}})
  await expect(openProfile(database)).rejects.toThrow()
  expect((await database.profiles.get('personal'))?.preferences.dailyGoal).toBe(0)
 })
})
describe('backup',()=>{
 it('round trips settings and preserves target identity',async()=>{
  await openProfile(database);const a=await updatePreferences({palette:'cherry',dailyGoal:90,examDate:'2027-04-01'},database)
  const backup=await parseBackup(JSON.stringify(await createBackup(a)))
  const current=await updatePreferences({palette:'blue',dailyGoal:1},database)
  const restored=await restoreBackup(backup,current.revision,database)
  expect(restored.preferences).toEqual(a.preferences);expect(restored.profileId).toBe(current.profileId)
 })
 it('rejects tampered or unsupported data',async()=>{
  const a=await openProfile(database);const b=await createBackup(a);b.preferences.dailyGoal=41
  await expect(parseBackup(JSON.stringify(b))).rejects.toThrow('integrity')
  await expect(parseBackup('{"formatVersion":2}')).rejects.toThrow()
  expect(await openProfile(database)).toEqual(a)
 })
 it('rejects a stale preview after another setting changed',async()=>{
  const a=await openProfile(database);const backup=await createBackup(a);const after=await updatePreferences({dailyGoal:50},database)
  await expect(restoreBackup(backup,a.revision,database)).rejects.toThrow('changed')
  expect(await openProfile(database)).toEqual(after)
 })
 it('rejects oversized and invalid backup',async()=>{
  await expect(parseBackup('x'.repeat(129000))).rejects.toThrow('128 KB')
  await expect(parseBackup('no json')).rejects.toThrow()
 })
})
describe('foundation rules',()=>{
 it('keeps fixed Andō palettes light while preserving Blue appearance',()=>{
  for(const palette of ['ember','burgundy','cherry'] as const) expect(resolveAppearance({...DEFAULT_PREFERENCES,palette,appearance:'dark'},true)).toBe('light')
  expect(resolveAppearance({...DEFAULT_PREFERENCES,appearance:'dark'},false)).toBe('dark')
  expect(resolveAppearance(DEFAULT_PREFERENCES,true)).toBe('dark')
 })
 it('uses Yangon day boundary and calendar day countdown',()=>{
  const now=new Date('2026-12-26T18:00:00Z');expect(dayKey(now)).toBe('2026-12-27');expect(daysUntil('2026-12-28',now)).toBe(1)
 })
 it('rejects impossible dates and unknown palette',()=>{
  expect(preferenceSchema.safeParse({...DEFAULT_PREFERENCES,examDate:'2027-02-30'}).success).toBe(false)
  expect(preferenceSchema.safeParse({...DEFAULT_PREFERENCES,palette:'unknown'}).success).toBe(false)
 })
 it('tracks only planned curriculum; exam blueprints are correct',()=>{
  expect(tracks.reduce((n,t)=>n+t.lessons,0)).toBe(planned.lessons)
  expect(tracks.reduce((n,t)=>n+t.modules,0)).toBe(planned.modules)
  expect(available).toEqual({lessons:0,questions:0});expect(examPlans.map(e=>[e.questions,e.minutes])).toEqual([[60,90],[20,100]])
 })
})
