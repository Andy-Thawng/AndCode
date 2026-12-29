import metadata from './generated/metadata.json'
import {catalogSchema,type Question} from './schema'
import revisions from './revisions.json'
import {applyRevisions,contentKey} from './revisions'

// Eager imports deliberately preserve the offline, synchronous repository.
// Build output separates immutable packs; a first-time load still reads all packs.
const packs=import.meta.glob('./generated/pack-*.json',{eager:true,import:'default'})
const supplements=import.meta.glob('./generated/supplement-*.json',{eager:true,import:'default'})
const raw={...metadata,pilots:Object.keys(packs).sort().flatMap(key=>packs[key] as unknown[]),supplementalQuestions:Object.keys(supplements).sort().flatMap(key=>supplements[key] as unknown[])}
export const validation=catalogSchema.safeParse(raw)
export const baseCatalog=validation.success?validation.data:null
function resolve(){try{return {content:baseCatalog?applyRevisions(baseCatalog,revisions):null,error:null}}catch(e){return {content:null,error:e instanceof Error?e.message:'Content revision validation failed.'}}}
const resolved=resolve()
export const revisionError=resolved.error
export const catalog=resolved.content?.catalog??null
export const revisionCounts={lessons:resolved.content?.lessonRevisions.length??0,questions:resolved.content?.questionRevisions.length??0}
export const revisedQuestionIds=new Set(resolved.content?.questionRevisions.map(r=>r.question.id)??[])
const previousLessonVersions=new Map(resolved.content?.lessonRevisions.map(r=>[r.lesson.id,r.previousVersion])??[])
const previousQuestionVersions=new Map(resolved.content?.questionRevisions.map(r=>[r.question.id,r.previousVersion])??[])
const modules=new Map((catalog?.modules??[]).map(m=>[m.id,m]))
const pilots=new Map((catalog?.pilots??[]).map(p=>[p.id,p]))
const planned=new Map((catalog?.modules??[]).flatMap(module=>module.lessons.map(lesson=>[lesson.id,{module,lesson}] as const)))
export const moduleById=(id:string)=>modules.get(id)
export const pilotById=(id:string)=>pilots.get(id)
export const plannedLessonById=(id:string)=>planned.get(id)
const questions=resolved.content?.questions??[]
const currentQuestions=new Map(questions.map(q=>[q.id,q]))
export const questionById=(id:string)=>currentQuestions.get(id)
export const hasQuestionRevision=(q:Pick<Question,'id'|'version'>)=>previousQuestionVersions.get(q.id)===q.version&&currentQuestions.has(q.id)
export const lessonCompletionKey=(id:string,version:string)=>contentKey(id,previousLessonVersions.get(id)===version?(pilots.get(id)?.version??version):version)
export const hasLessonRevision=(id:string,version:string)=>previousLessonVersions.get(id)===version&&pilots.has(id)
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
