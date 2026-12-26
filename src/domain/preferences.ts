import { z } from 'zod'

export const paletteIds = ['blue','ember','burgundy','cherry'] as const
export const appearanceModes = ['system','light','dark'] as const
export const preferenceSchema = z.object({
  dailyGoal: z.number().int().min(1).max(200),
  palette: z.enum(paletteIds),
  appearance: z.enum(appearanceModes),
  reducedMotion: z.boolean(),
  examDate: z.iso.date().nullable(),
  studyZone: z.literal('Asia/Yangon'),
}).strict()
export type Preferences = z.infer<typeof preferenceSchema>
export type Palette = Preferences['palette']
export const DEFAULT_PREFERENCES: Preferences = {
  dailyGoal:20, palette:'blue', appearance:'system', reducedMotion:false, examDate:null, studyZone:'Asia/Yangon'
}
export const palettes = [
  { id:'blue', name:'Blue', colors:['#1D4ED8','#93B4FF','#F5F7FB'], fixed:false },
  { id:'ember', name:'Ember', colors:['#171719','#FF552E','#F2EADD'], fixed:true },
  { id:'burgundy', name:'Burgundy Bloom', colors:['#481A39','#FF3E85','#FFF3E7'], fixed:true },
  { id:'cherry', name:'Cherry Bloom', colors:['#6D0317','#F4EB06','#FFF4F6'], fixed:true }
] as const
export function resolveAppearance(p: Preferences, systemDark: boolean) {
  return p.palette !== 'blue' ? 'light' : p.appearance === 'system' ? (systemDark?'dark':'light') : p.appearance
}
export function dayKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Yangon',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date)
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value).join('-')
}
export function daysUntil(date:string, now = new Date()) {
  const delta = Date.parse(date+'T00:00:00Z') - Date.parse(dayKey(now)+'T00:00:00Z')
  return Math.round(delta/86400000)
}
