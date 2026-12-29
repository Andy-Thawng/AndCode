import {z} from 'zod'
const text=z.string().trim().min(1)
const moduleId=z.string().regex(/^[AB]\d{2}$/)
const lessonId=z.string().regex(/^[AB]\d{2}\.\d{2}$/)
const sourceId=z.string().regex(/^[RS]\d{2}$/)
const version=z.string().regex(/^\d+\.\d+\.\d+$/)
const block=z.discriminatedUnion('type',[
 z.object({type:z.literal('text'),text}).strict(),
 z.object({type:z.literal('code'),text}).strict(),
 z.object({type:z.literal('list'),items:z.array(text).min(1)}).strict(),
 z.object({type:z.literal('table'),headers:z.array(text).min(2),rows:z.array(z.array(text).min(2)).min(1)}).strict().refine(t=>t.rows.every(r=>r.length===t.headers.length),'Table rows must match header width')
])
const blocks=z.array(block).min(1)
const refs=z.array(sourceId).min(1)
const difficulty=z.enum(['F','I','A'])
const plan=z.object({id:lessonId,title:text,difficulty,objective:text}).strict()
const moduleSchema=z.object({id:moduleId,title:text,subject:z.enum(['A','B']),track:z.enum(['technology','management','strategy','applied']),scope:text,prerequisites:text,sourceIds:refs,lessons:z.array(plan).min(1)}).strict()
const option=z.object({id:text,text,explanation:text}).strict()
export const questionSchema=z.object({
 id:z.string().regex(/^[AB]\d{2}\.\d{2}-Q\d{2}$/),lessonId,version,status:z.literal('author-checked'),origin:z.literal('original'),
 difficulty:z.enum(['F','I','A','I/stretch']),objectiveIds:z.array(text).min(1),duration:text,stem:blocks,options:z.array(option).min(2).max(8),correctOptionId:text,rationale:text,sourceIds:refs
}).strict()
export const pilotSchema=z.object({
 id:lessonId,title:text,version,status:z.literal('author-checked'),origin:z.literal('original'),authorReview:text,sourceIds:refs,scope:text,minutes:z.tuple([z.number().int().positive(),z.number().int().positive()]),prerequisites:text,
 objectives:z.array(z.object({id:text,text}).strict()).min(1).max(3),
 sections:z.array(z.object({title:text,blocks}).strict()).min(2),
 guided:z.object({id:text,prompt:blocks,hints:z.array(text).min(1),solution:text}).strict(),
 summary:text,questions:z.array(questionSchema).length(5)
}).strict()
const source=z.object({id:sourceId,title:text,url:z.url().refine(x=>x.startsWith('https://'),'HTTPS only'),rights:text}).strict()
const pack=z.object({schemaVersion:z.literal(1),releaseId:text,sources:z.array(source).min(1),modules:z.array(moduleSchema).length(28),pilots:z.array(pilotSchema).min(1).max(181),supplementalQuestions:z.array(questionSchema).default([])}).strict()
const normalize=(s:string)=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')
export const catalogSchema=pack.superRefine((data,ctx)=>{
 const issue=(path:(string|number)[],message:string)=>ctx.addIssue({code:'custom',path,message})
 const unique=(values:string[],path:(string|number)[])=>{if(new Set(values).size!==values.length)issue(path,'Duplicate IDs or values')}
 unique(data.sources.map(x=>x.id),['sources'])
 const refs=new Set(data.sources.map(x=>x.id))
 const checkRefs=(ids:string[],path:(string|number)[])=>{unique(ids,path);if(ids.some(x=>!refs.has(x)))issue(path,'Unknown source reference')}
 unique(data.modules.map(x=>x.id),['modules'])
 const lessons=new Map<string,z.infer<typeof plan>>()
 data.modules.forEach((m,i)=>{
  const p=['modules',i]
  checkRefs(m.sourceIds,[...p,'sourceIds'])
  const expectedTrack=m.id.startsWith('B')?'applied':Number(m.id.slice(1))<=13?'technology':Number(m.id.slice(1))<=16?'management':'strategy'
  if(m.subject!==m.id[0]||m.track!==expectedTrack)issue(p,'Module subject or track mismatch')
  m.lessons.forEach((l,j)=>{if(lessons.has(l.id)||!l.id.startsWith(m.id+'.'))issue([...p,'lessons',j],'Duplicate or orphan lesson ID');lessons.set(l.id,l)})
 })
 if(lessons.size!==181)issue(['modules'],'Expected 181 planned lesson IDs')
 unique(data.pilots.map(x=>x.id),['pilots'])
 unique([...data.pilots.flatMap(p=>p.questions),...data.supplementalQuestions].map(q=>q.id),['questions'])
 unique(data.pilots.flatMap(p=>p.guided.id),['pilots','guided'])
 for(const [i,p] of data.pilots.entries()){
  const path=['pilots',i]
  const l=lessons.get(p.id)
  if(!l||l.title!==p.title)issue(path,'Pilot must resolve to planned lesson with matching title')
  if(p.minutes[0]>p.minutes[1])issue([...path,'minutes'],'Invalid duration range')
  checkRefs(p.sourceIds,[...path,'sourceIds'])
  unique(p.objectives.map(x=>x.id),[...path,'objectives'])
  for(const [j,q] of p.questions.entries())checkQuestion(q,p,[...path,'questions',j])
 }
 const authored=new Map(data.pilots.map(p=>[p.id,p]))
 for(const [i,q] of data.supplementalQuestions.entries()){
  const path=['supplementalQuestions',i]
  const p=authored.get(q.lessonId)
  if(!p){issue(path,'Supplemental question requires an authored lesson');continue}
  if(Number(q.id.slice(-2))<6)issue(path,'Supplemental question IDs must start at Q06')
  checkQuestion(q,p,path)
 }
 function checkQuestion(q:z.infer<typeof questionSchema>,p:z.infer<typeof pilotSchema>,qp:(string|number)[]){
   const objectives=new Set(p.objectives.map(x=>x.id))
   if(q.lessonId!==p.id||!q.id.startsWith(p.id+'-'))issue(qp,'Question lesson mismatch')
   if(q.objectiveIds.some(o=>!objectives.has(o)))issue(qp,'Unknown objective')
   unique(q.objectiveIds,[...qp,'objectiveIds'])
   checkRefs(q.sourceIds,[...qp,'sourceIds'])
   if(q.options.some(o=>!o.id.startsWith(q.id+'-')))issue(qp,'Option must belong to question')
   unique(q.options.map(o=>o.id),[...qp,'options'])
   unique(q.options.map(o=>normalize(o.text)),[...qp,'options'])
   if(q.options.filter(o=>o.id===q.correctOptionId).length!==1)issue(qp,'Exactly one correct option required')
   if(p.id.startsWith('A')&&q.options.length!==4)issue(qp,'Subject A requires four options')
 }
})
export type ContentBlock=z.infer<typeof block>
export type Pilot=z.infer<typeof pilotSchema>
export type Question=z.infer<typeof questionSchema>
export type CurriculumModule=z.infer<typeof moduleSchema>
export type Catalog=z.infer<typeof catalogSchema>
