import raw from './catalog.json'
import {catalogSchema} from './schema'
export const validation=catalogSchema.safeParse(raw)
export const catalog=validation.success?validation.data:null
export const moduleById=(id:string)=>catalog?.modules.find(m=>m.id===id)
export const pilotById=(id:string)=>catalog?.pilots.find(p=>p.id===id)
export const plannedLessonById=(id:string)=>{const module=moduleById(id.split('.')[0]);const lesson=module?.lessons.find(l=>l.id===id);return module&&lesson?{module,lesson}:undefined}
export const previewCounts={lessons:catalog?.pilots.length??0,questions:catalog?.pilots.reduce((n,p)=>n+p.questions.length,0)??0}
// This pack contains only author-checked previews. Never count these as released practice.
export const releasedCounts={lessons:0,questions:0} as const
