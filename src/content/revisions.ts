import {z} from 'zod'
import {catalogSchema,pilotSchema,questionSchema,type Catalog,type Pilot,type Question} from './schema'

// Keep the published 1.17.0 lesson/question snapshots immutable. Explicit
// revisions replace items for new sessions while old sessions can still be read.
const v=z.string().regex(/^\d+\.\d+\.\d+$/)
const reason=z.string().trim().min(8)
const revisionSchema=z.object({
 schemaVersion:z.literal(1),release:v,
 questionRevisions:z.array(z.object({previousVersion:v,categories:z.array(z.enum(['clarity','accuracy','explanation','distractors','variety'])).min(1),reasons:z.array(reason).min(1),question:questionSchema}).strict()),
 lessonRevisions:z.array(z.object({previousVersion:v,reasons:z.array(reason).min(1),lesson:pilotSchema}).strict())
}).strict()
export const contentKey=(id:string,version:string)=>id+'@'+version
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const newer=(a:string,b:string)=>{
 const av=a.split('.').map(Number),bv=b.split('.').map(Number)
 for(let i=0;i<3;i++)if(av[i]!==bv[i])return av[i]>bv[i]
 return false
}
export function applyRevisions(base:Catalog,input:unknown){
 const pack=revisionSchema.parse(input)
 const oldLessons=new Map(base.pilots.map(p=>[p.id,p]))
 const baseQuestions=[...base.pilots.flatMap(p=>p.questions),...base.supplementalQuestions]
 const oldQuestions=new Map(baseQuestions.map(q=>[q.id,q]))
 const lessonById=new Map<string,Pilot>(),questionById=new Map<string,Question>()
 for(const r of pack.lessonRevisions){
  const p=r.lesson,old=oldLessons.get(p.id)
  // These are minor teaching clarifications only. IDs, objectives, guided
  // checkpoints and embedded historical question snapshots must stay identical.
  if(!old||lessonById.has(p.id)||r.previousVersion!==old.version||!newer(p.version,old.version)
    ||!same(p.questions,old.questions)||!same(p.objectives,old.objectives)||!same(p.guided,old.guided)
    ||p.sections.length!==old.sections.length||p.title!==old.title||!same(p.sourceIds,old.sourceIds))
    throw Error('Invalid lesson revision: '+p.id)
  lessonById.set(p.id,p)
 }
 for(const r of pack.questionRevisions){
  const q=r.question,old=oldQuestions.get(q.id)
  if(!old||questionById.has(q.id)||r.previousVersion!==old.version||!newer(q.version,old.version)
    ||q.lessonId!==old.lessonId||!same(q.objectiveIds,old.objectiveIds)||!same(q.sourceIds,old.sourceIds)
    ||q.difficulty!==old.difficulty||!same(q.options.map(o=>o.id),old.options.map(o=>o.id)))
    throw Error('Invalid question revision: '+q.id)
  questionById.set(q.id,q)
 }
 const pilots=base.pilots.map(p=>lessonById.get(p.id)??p)
 // Validate the full effective bank with the same rigorous ownership, source,
 // answer, option, and objective checks, not just the revision file in isolation.
 const effective=catalogSchema.parse({...base,pilots:pilots.map(p=>({...p,questions:p.questions.map(q=>questionById.get(q.id)??q)})),supplementalQuestions:base.supplementalQuestions.map(q=>questionById.get(q.id)??q)})
 const questions=[...effective.pilots.flatMap(p=>p.questions),...effective.supplementalQuestions]
 // The learning snapshot contains its original embedded questions only;
 // readers never use them as an active practice pool.
 return {catalog:catalogSchema.parse({...base,pilots}),questions,lessonRevisions:pack.lessonRevisions,questionRevisions:pack.questionRevisions}
}
