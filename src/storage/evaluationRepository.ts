import Dexie,{type Table} from 'dexie'
import {z} from 'zod'

export const feedbackCategories=[
 ['helpful','Helpful or clear'],['unclear','Unclear explanation'],['accuracy','Possible content or answer error'],
 ['too-easy','Too easy'],['too-hard','Too difficult'],['realism','Exam realism or pacing'],
 ['workflow','Navigation or study workflow'],['other','Other observation']
] as const
const targetSchema=z.object({kind:z.enum(['lesson','question','rehearsal','general']),id:z.string().trim().min(1).max(128),version:z.string().trim().min(1).max(32),title:z.string().trim().min(1).max(200)}).strict()
export type EvaluationTarget=z.infer<typeof targetSchema>
const input=z.object({target:targetSchema,category:z.enum(['helpful','unclear','accuracy','too-easy','too-hard','realism','workflow','other']),rating:z.number().int().min(1).max(5).nullable(),note:z.string().trim().min(1).max(1500)}).strict()
export type FeedbackInput=z.infer<typeof input>
const record=input.extend({id:z.uuid(),createdAt:z.iso.datetime()}).strict()
export type FeedbackEntry=z.infer<typeof record>

// Separate device-local journal. It does not modify the main study database,
// profile epoch, cloud wire format, or the existing full-backup contract.
export class EvaluationDB extends Dexie{
 entries!:Table<FeedbackEntry,string>
 constructor(name='andcode-evaluation-local'){
  super(name);this.version(1).stores({entries:'id,createdAt'})
 }
}
export const evaluationDb=new EvaluationDB()
export const MAX_FEEDBACK=500
export async function addFeedback(value:FeedbackInput,d=evaluationDb){
 const row=record.parse({...input.parse(value),id:crypto.randomUUID(),createdAt:new Date().toISOString()})
 await d.transaction('rw',d.entries,async()=>{
  if(await d.entries.count()>=MAX_FEEDBACK)throw Error('Feedback journal is full. Export it and remove entries before adding more.')
  await d.entries.add(row)
 })
 return row
}
export async function listFeedback(d=evaluationDb){
 return (await d.entries.orderBy('createdAt').reverse().toArray()).map(r=>record.parse(r))
}
export async function deleteFeedback(id:string,d=evaluationDb){
 await d.entries.delete(z.uuid().parse(id))
}

// Recover notes separately from study backups. An older evaluation report can
// supply notes, but its derived study evidence is deliberately never imported.
export const MAX_FEEDBACK_IMPORT_BYTES=12*1024*1024
const feedbackList=z.array(record).max(MAX_FEEDBACK).refine(rows=>new Set(rows.map(r=>r.id)).size===rows.length,'Duplicate entry IDs in file')
const header={formatVersion:z.literal(1),appVersion:z.string().regex(/^\d+\.\d+\.\d+$/),exportedAt:z.iso.datetime(),feedback:feedbackList}
const backupSchema=z.object({format:z.literal('andcode-feedback-backup'),...header}).strict()
const reportSchema=z.object({format:z.literal('andcode-learning-evaluation'),...header,timeZone:z.literal('Asia/Yangon'),scope:z.string(),evidence:z.unknown()}).strict()
const importSchema=z.discriminatedUnion('format',[backupSchema,reportSchema])
export function parseFeedbackImport(text:string){
 if(new TextEncoder().encode(text).byteLength>MAX_FEEDBACK_IMPORT_BYTES)throw Error('Feedback file is too large (12 MiB limit).')
 try{return importSchema.parse(JSON.parse(text)).feedback}
 catch{throw Error('Invalid or incompatible feedback file. Choose an AndCode feedback backup or evaluation report.')}
}
export async function createFeedbackBackup(d=evaluationDb){
 return backupSchema.parse({format:'andcode-feedback-backup',formatVersion:1,appVersion:'1.27.2',exportedAt:new Date().toISOString(),feedback:await listFeedback(d)})
}
const stable=(rows:FeedbackEntry[])=>JSON.stringify([...rows].sort((a,b)=>a.id.localeCompare(b.id)))
function planFeedbackImport(current:FeedbackEntry[],incoming:FeedbackEntry[]){
 const existing=new Map(current.map(r=>[r.id,r]))
 const additions:FeedbackEntry[]=[]
 let duplicates=0
 for(const row of incoming){
  const old=existing.get(row.id)
  if(!old)additions.push(row)
  else if(JSON.stringify(old)===JSON.stringify(row))duplicates++
  else throw Error('A feedback entry ID has different saved content. Import stopped; no entries were changed.')
 }
 if(current.length+additions.length>MAX_FEEDBACK)throw Error('Import would exceed the 500-entry journal limit. Export and remove entries first.')
 return {additions,duplicates}
}
export type FeedbackImportPreview={incoming:FeedbackEntry[],baseline:string,added:number,duplicates:number}
export async function previewFeedbackImport(text:string,d=evaluationDb):Promise<FeedbackImportPreview>{
 const incoming=parseFeedbackImport(text),current=await listFeedback(d)
 const plan=planFeedbackImport(current,incoming)
 return {incoming,baseline:stable(current),added:plan.additions.length,duplicates:plan.duplicates}
}
export async function mergeFeedbackImport(preview:FeedbackImportPreview,d=evaluationDb){
 const incoming=feedbackList.parse(preview.incoming)
 return d.transaction('rw',d.entries,async()=>{
  const current=await listFeedback(d)
  if(stable(current)!==preview.baseline)throw Error('The journal changed after preview. Reopen the file to review the latest entries.')
  const plan=planFeedbackImport(current,incoming)
  if(plan.additions.length)await d.entries.bulkAdd(plan.additions)
  return {added:plan.additions.length,duplicates:plan.duplicates}
 })
}
