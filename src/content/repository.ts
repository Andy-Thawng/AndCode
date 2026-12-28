import metadata from './generated/metadata.json'
import {catalogSchema,type Question} from './schema'

// Eager imports deliberately preserve the offline, synchronous repository.
// Build output separates immutable packs; a first-time load still reads all packs.
const packs=import.meta.glob('./generated/pack-*.json',{eager:true,import:'default'})
const raw={...metadata,pilots:Object.keys(packs).sort().flatMap(key=>packs[key] as unknown[])}
export const validation=catalogSchema.safeParse(raw)
export const catalog=validation.success?validation.data:null
const modules=new Map((catalog?.modules??[]).map(m=>[m.id,m]))
const pilots=new Map((catalog?.pilots??[]).map(p=>[p.id,p]))
const planned=new Map((catalog?.modules??[]).flatMap(module=>module.lessons.map(lesson=>[lesson.id,{module,lesson}] as const)))
export const moduleById=(id:string)=>modules.get(id)
export const pilotById=(id:string)=>pilots.get(id)
export const plannedLessonById=(id:string)=>planned.get(id)
const questions=(catalog?.pilots??[]).flatMap(p=>p.questions)
const bySubject=new Map<string,Question[]>(),byModule=new Map<string,Question[]>(),byLesson=new Map<string,Question[]>()
function add(map:Map<string,Question[]>,key:string,q:Question){const list=map.get(key);if(list)list.push(q);else map.set(key,[q])}
for(const q of questions){
 add(bySubject,q.lessonId[0],q);add(byModule,q.lessonId.split('.')[0],q);add(byLesson,q.lessonId,q)
}
export function questionCandidates(subject:string,module:string,lesson:string):readonly Question[]{
 if(lesson!=='all')return byLesson.get(lesson)??[]
 if(module!=='all')return byModule.get(module)??[]
 if(subject!=='all')return bySubject.get(subject)??[]
 return questions
}
export const previewCounts={lessons:pilots.size,questions:questions.length}
// This pack contains only author-checked previews. Never count these as released practice.
export const releasedCounts={lessons:0,questions:0} as const
