import {z} from 'zod'
import {catalog,questionCandidates,pilotById,questionById,hasLessonRevision,hasQuestionRevision} from '../content/repository'
import {type Question} from '../content/schema'
import {eligible,type StudySession,type Filters,type ReviewType} from './study'
import {dayKey} from './preferences'
export const bookmarkSchema=z.object({id:z.string().min(1),profileId:z.uuid(),type:z.enum(['lesson','question']),targetId:z.string().min(1),version:z.string().regex(/^\d+\.\d+\.\d+$/),createdAt:z.iso.datetime()}).strict().refine(b=>b.id===bookmarkId(b.profileId,b.type,b.targetId,b.version),'Invalid bookmark ID')
export type Bookmark=z.infer<typeof bookmarkSchema>
export type BookmarkTarget=Pick<Bookmark,'type'|'targetId'|'version'>
export const bookmarkId=(profile:string,type:'lesson'|'question',id:string,version:string)=>profile+':'+type+':'+id+'@'+version
export const keyOf=(q:Pick<Question,'id'|'version'>)=>q.id+'@'+q.version
export const intervals=[1,3,7,14] as const
export function addDays(day:string,n:number){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export function history(sessions:StudySession[]){
 return sessions.flatMap(s=>s.kind!=='learn'?s.slots.flatMap((slot,i)=>slot.answer?[{...slot.answer,question:slot.question,key:keyOf(slot.question),mode:s.kind==='exam'?'exam':s.mode??'practice',tie:s.id+':'+i}]:[]):[])
 .sort((a,b)=>a.submittedAt.localeCompare(b.submittedAt)||a.tie.localeCompare(b.tie))
}
export type ReviewAttempt=ReturnType<typeof history>[number]
export type ReviewItem={key:string,question:Question,step:number,due:string,attempts:ReviewAttempt[],wrong:number,latestCorrect:boolean}
export function buildReview(sessions:StudySession[]):ReviewItem[]{
 const map=new Map<string,ReviewItem>()
 for(const a of history(sessions)){
  const previous=map.get(a.key)
  // An early answer cannot accelerate an interval; wrong always resets.
  // Advance only a correct recall on/after the due date in review mode.
  const step=!previous||!a.correct?0:a.mode==='review'&&a.day>=previous.due?Math.min(intervals.length-1,previous.step+1):previous.step
  const due=!previous||!a.correct||a.mode==='review'&&a.day>=previous.due?addDays(a.day,intervals[step]):previous.due
  map.set(a.key,{key:a.key,question:a.question,step,due,attempts:[...(previous?.attempts??[]),a],wrong:(previous?.wrong??0)+(a.correct?0:1),latestCorrect:a.correct})
 }
 return [...map.values()].sort((a,b)=>a.due.localeCompare(b.due)||a.key.localeCompare(b.key))
}
export const availableQuestions=():Question[]=>[...questionCandidates('all','all','all')]
// A known QA revision preserves bookmark intent without rewriting the stored
// bookmark or attributing old answers to a new question version.
export function bookmarkMatches(saved:BookmarkTarget,target:BookmarkTarget){
 if(saved.type!==target.type||saved.targetId!==target.targetId)return false
 if(saved.version===target.version)return true
 return target.type==='lesson'
  ?pilotById(target.targetId)?.version===target.version&&hasLessonRevision(saved.targetId,saved.version)
  :questionById(target.targetId)?.version===target.version&&hasQuestionRevision({id:saved.targetId,version:saved.version})
}
export function savedQuestion(q:Question,bookmarks:Bookmark[]){
 const p=pilotById(q.lessonId)
 return bookmarks.some(b=>bookmarkMatches(b,{type:'question',targetId:q.id,version:q.version})||!!p&&bookmarkMatches(b,{type:'lesson',targetId:p.id,version:p.version}))
}
export type ReviewSelection={type:ReviewType,filters:Filters,includeDue:boolean,includeMistakes:boolean,includeBookmarks:boolean}
export function queue(sessions:StudySession[],bookmarks:Bookmark[],selection:ReviewSelection,today=dayKey()):Question[]{
 const items=buildReview(sessions),map=new Map(items.map(r=>[r.key,r]))
 const q=eligible(selection.filters)
 return q.filter(q=>{
  const r=map.get(keyOf(q)),due=!!r&&r.due<=today,mistake=!!r&&!r.latestCorrect,saved=savedQuestion(q,bookmarks)
  switch(selection.type){
   case 'daily':return due
   case 'mistakes':return mistake
   case 'bookmarks':return saved
   case 'custom':return selection.includeDue||selection.includeMistakes||selection.includeBookmarks?(selection.includeDue&&due||selection.includeMistakes&&mistake||selection.includeBookmarks&&saved):!!r||saved
  }
 }).sort((a,b)=>(map.get(keyOf(a))?.due??'9999-99-99').localeCompare(map.get(keyOf(b))?.due??'9999-99-99')||keyOf(a).localeCompare(keyOf(b)))
}
export function reviewStats(sessions:StudySession[],today=dayKey()){
 const keys=new Set(availableQuestions().map(keyOf))
 const items=buildReview(sessions),current=items.filter(r=>keys.has(r.key))
 return {items,current,due:current.filter(r=>r.due<=today).length,overdue:current.filter(r=>r.due<today).length,mistakes:current.filter(r=>!r.latestCorrect).length,everWrong:items.filter(r=>r.wrong>0).length,corrected:items.filter(r=>r.wrong>0&&r.latestCorrect).length,reviewAnswers:history(sessions).filter(a=>a.mode==='review').length}
}
