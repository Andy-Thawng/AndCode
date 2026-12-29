import {describe,it,expect} from 'vitest'
import priorPilots from './fixtures/phase37-pilots.json'
import phase41Pilots from './fixtures/phase41-pilots.json'
import phase42Pilots from './fixtures/phase42-pilots.json'
import phase43Pilots from './fixtures/phase43-pilots.json'
import raw from '../src/content/catalog.json'
import {catalogSchema} from '../src/content/schema'
import {baseCatalog,catalog,validation,previewCounts,releasedCounts,plannedLessonById,pilotById} from '../src/content/repository'
describe('Content pack',()=>{
 it('validates the complete planned catalog and draft pilot counts',()=>{
  expect(validation.success,JSON.stringify(validation)).toBe(true)
  expect(catalog?.modules).toHaveLength(28)
  expect(catalog?.modules.flatMap(m=>m.lessons)).toHaveLength(181)
  expect(['technology','management','strategy','applied'].map(t=>catalog?.modules.filter(m=>m.track===t).reduce((n,m)=>n+m.lessons.length,0))).toEqual([91,15,32,43])
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  for(const id of ['A01.01','B02.01','B05.04']){expect(plannedLessonById(id)).toBeDefined();expect(pilotById(id)?.status).toBe('author-checked')}
  expect(pilotById('A22.04')?.status).toBe('author-checked')
  expect(plannedLessonById('Z99.99')).toBeUndefined()
 })
 const invalid=(mutate:(v:typeof raw)=>void)=>{const data=structuredClone(raw);mutate(data);expect(catalogSchema.safeParse(data).success).toBe(false)}
 it('keeps original three frozen lesson/question versions byte-equivalent as structured data',()=>{
  for(const p of priorPilots)expect(raw.pilots.find(x=>x.id===p.id)).toEqual(p)
 })
 it('preserves all 12 Phase 4.1 lesson and question snapshots exactly',()=>{
  for(const p of phase41Pilots)expect(raw.pilots.find(x=>x.id===p.id)).toEqual(p)
 })
 it('preserves all 24 Phase 4.2 lesson and item snapshots exactly',()=>{
  for(const p of phase42Pilots)expect(raw.pilots.find(x=>x.id===p.id)).toEqual(p)
 })
 it('preserves all 36 Phase 4.3 lesson and item snapshots exactly',()=>{
  for(const p of phase43Pilots)expect(raw.pilots.find(x=>x.id===p.id)).toEqual(p)
 })
 it('assembled runtime pack matches the complete authoring catalog',()=>{
  expect(baseCatalog).toEqual(raw)
 })
 it('rejects duplicate and orphan identifiers',()=>{
  invalid(d=>{d.modules[1].id=d.modules[0].id})
  invalid(d=>{d.modules[0].lessons[0].id='B99.99'})
  invalid(d=>{d.pilots[0].questions[1].id=d.pilots[0].questions[0].id})
 })
 it('rejects unknown source, objective and answer keys',()=>{
  invalid(d=>{d.modules[0].sourceIds=['R99']})
  invalid(d=>{d.pilots[0].questions[0].objectiveIds=['unknown']})
  invalid(d=>{d.pilots[0].questions[0].correctOptionId='missing'})
 })
 it('rejects duplicate options and incomplete explanations',()=>{
  invalid(d=>{const o=d.pilots[0].questions[0].options;o[1].text=o[0].text.toUpperCase()})
  invalid(d=>{d.pilots[0].questions[0].options[0].explanation=' '})
 })
 it('rejects unapproved status transitions',()=>{
  invalid(d=>{d.pilots[0].status='released'})
 })
})
