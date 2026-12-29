import type {Question} from '../content/schema'
import type {ExamPlanId} from './examPlan'

// Immutable author-designed blueprint. The official outline specifies the B split
// and full-length counts/times, not these A weights or difficulty quotas.
export const calibrationVersion='5.2-v1' as const
export const groups=['technology','management','strategy','programming','security'] as const
export type ExamGroup=typeof groups[number]
export const levels=['foundation','intermediate','stretch'] as const
export type ExamLevel=typeof levels[number]
export const groupLabel:Record<ExamGroup,string>={technology:'Technology',management:'Management',strategy:'Strategy',programming:'Programming / algorithms',security:'Information security'}
export const levelLabel:Record<ExamLevel,string>={foundation:'Foundation',intermediate:'Intermediate',stretch:'Stretch'}
type Cell={group:ExamGroup,level:ExamLevel,count:number}
const cells=(group:ExamGroup,counts:readonly [number,number,number]):Cell[]=>levels.flatMap((level,i)=>counts[i]?[{group,level,count:counts[i]}]:[])
export const blueprints:Record<ExamPlanId,readonly Cell[]>={
 a5:[...cells('technology',[1,1,1]),...cells('management',[0,1,0]),...cells('strategy',[0,1,0])],
 a20:[...cells('technology',[3,8,2]),...cells('management',[1,2,0]),...cells('strategy',[0,3,1])],
 a60:[...cells('technology',[8,24,8]),...cells('management',[2,5,1]),...cells('strategy',[2,7,3])],
 b5:[...cells('programming',[1,2,1]),...cells('security',[0,1,0])],
 b10:[...cells('programming',[2,4,2]),...cells('security',[0,2,0])],
 b20:[...cells('programming',[3,10,3]),...cells('security',[1,2,1])]
}
type Item=Pick<Question,'id'|'lessonId'|'difficulty'|'duration'|'options'|'correctOptionId'>
export function examGroup(q:Pick<Question,'lessonId'>):ExamGroup|null{
 const match=/^([AB])(\d{2})\.\d{2}$/.exec(q.lessonId)
 if(!match)return null
 const n=Number(match[2])
 if(match[1]==='B')return n>=1&&n<=4?'programming':n===5?'security':null
 return n>=1&&n<=13?'technology':n>=14&&n<=16?'management':n>=17&&n<=23?'strategy':null
}
export const examLevel=(q:Pick<Question,'difficulty'>):ExamLevel=>q.difficulty==='F'?'foundation':q.difficulty==='I'?'intermediate':'stretch'
// Same pronounced correct-option length cue used by Phase 5.1. This is a
// conservative author heuristic, not proof of a defect; keep such items in practice.
export function hasLengthCue(q:Pick<Question,'options'|'correctOptionId'>):boolean{
 const key=q.options.find(o=>o.id===q.correctOptionId)
 const maxWrong=Math.max(...q.options.filter(o=>o.id!==q.correctOptionId).map(o=>o.text.length))
 return !!key&&key.text.length>=55&&key.text.length>=1.75*maxWrong
}
export function examPool(questions:readonly Question[]):Question[]{
 return questions.filter(q=>examGroup(q)!==null&&!hasLengthCue(q))
}
export function matchesBlueprint(id:ExamPlanId,questions:readonly Item[]):boolean{
 const blueprint=blueprints[id]
 return !!blueprint&&new Set(questions.map(q=>q.id)).size===questions.length&&
  questions.length===blueprint.reduce((n,c)=>n+c.count,0)&&
  questions.every(q=>!hasLengthCue(q))&&blueprint.every(c=>questions.filter(q=>examGroup(q)===c.group&&examLevel(q)===c.level).length===c.count)
}
const cellPool=(cell:Cell,questions:readonly Question[])=>questions.filter(q=>examGroup(q)===cell.group&&examLevel(q)===cell.level)
export function blueprintAvailable(id:ExamPlanId,questions:readonly Question[]){
 const pool=examPool(questions)
 return blueprints[id].every(cell=>new Set(cellPool(cell,pool).map(q=>q.id)).size>=cell.count)
}
export const groupTargets=(id:ExamPlanId)=>groups.flatMap(group=>{
 const count=blueprints[id].filter(c=>c.group===group).reduce((n,c)=>n+c.count,0)
 return count?[{group,count}]:[]
})
export const levelTargets=(id:ExamPlanId)=>levels.map(level=>({level,count:blueprints[id].filter(c=>c.level===level).reduce((n,c)=>n+c.count,0)}))
// Stable IDs (not content versions) handle familiarity with both prior and revised questions.
// Any question previously allocated to a timed or question-practice session is treated
// conservatively as familiar, even if the learner did not open or answer its slot.
export function assignmentCounts(sessions:readonly {kind:string,slots?:readonly {question:{id:string}}[]}[]){
 const counts=new Map<string,number>()
 for(const s of sessions)if(s.kind!=='learn')for(const slot of s.slots??[])counts.set(slot.question.id,(counts.get(slot.question.id)??0)+1)
 return counts
}
function randomize<T>(input:readonly T[],random:()=>number):T[]{
 const a=[...input]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
// Exact quotas, no silent shortage fallback. First minimize prior assigned count,
// then spread across lessons/modules within that exposure tier. Randomize ties
// and final slot order. Does not inspect answer correctness or adapt a score.
export function selectAssessment(id:ExamPlanId,questions:readonly Question[],assigned:ReadonlyMap<string,number>,random=Math.random){
 const pool=examPool(questions),picked:Question[]=[],used=new Set<string>(),lessons=new Map<string,number>(),modules=new Map<string,number>()
 const blueprint=blueprints[id]
 if(!blueprintAvailable(id,pool))throw Error('The assessed question pool cannot satisfy this timed format’s topic and difficulty targets.')
 for(const cell of randomize(blueprint,random)){
  const candidates=randomize(cellPool(cell,pool),random)
  for(let i=0;i<cell.count;i++){
   const available=candidates.filter(q=>!used.has(q.id))
   available.sort((a,b)=>(assigned.get(a.id)??0)-(assigned.get(b.id)??0)||
    (lessons.get(a.lessonId)??0)-(lessons.get(b.lessonId)??0)||
    (modules.get(a.lessonId.split('.')[0])??0)-(modules.get(b.lessonId.split('.')[0])??0))
   const q=available[0]
   if(!q)throw Error('Insufficient distinct assessed questions.')
   used.add(q.id);picked.push(q)
   lessons.set(q.lessonId,(lessons.get(q.lessonId)??0)+1)
   const mod=q.lessonId.split('.')[0];modules.set(mod,(modules.get(mod)??0)+1)
  }
 }
 const result=randomize(picked,random)
 if(!matchesBlueprint(id,result))throw Error('Timed assessment did not satisfy its blueprint.')
 return {questions:result,calibration:{version:calibrationVersion,priorAssignedIds:result.filter(q=>(assigned.get(q.id)??0)>0).map(q=>q.id)}}
}
// Author estimate only. Current bank strings are ranges in seconds or minutes.
// Unrecognized future formats are not silently interpreted.
export function durationRange(duration:string):[number,number]|null{
 const m=/^(\d+)(?:[–-](\d+))? (s|min)$/.exec(duration)
 if(!m)return null
 const low=Number(m[1]),high=Number(m[2]??m[1]),scale=m[3]==='min'?60:1
 return low>0&&high>=low&&Number.isSafeInteger(high*scale)?[low*scale,high*scale]:null
}
export function estimatedDuration(questions:readonly Pick<Question,'duration'>[]):[number,number]|null{
 let low=0,high=0
 for(const q of questions){const range=durationRange(q.duration);if(!range)return null;low+=range[0];high+=range[1]}
 return [low,high]
}
type ResultSlot={question:Question,answer:{correct:boolean}|null}
export function assessmentBreakdown(slots:readonly ResultSlot[],priorAssignedIds?:readonly string[]){
 const stat=(xs:readonly ResultSlot[])=>({total:xs.length,answered:xs.filter(x=>x.answer).length,correct:xs.filter(x=>x.answer?.correct).length})
 const familiar=new Set(priorAssignedIds??[])
 return {
 groups:groups.flatMap(group=>{const s=stat(slots.filter(x=>examGroup(x.question)===group));return s.total?[{label:groupLabel[group],...s}]:[]}),
 levels:levels.flatMap(level=>{const s=stat(slots.filter(x=>examLevel(x.question)===level));return s.total?[{label:levelLabel[level],...s}]:[]}),
 exposure:priorAssignedIds===undefined?null:[{label:'Not previously assigned',...stat(slots.filter(x=>!familiar.has(x.question.id)))},{label:'Previously assigned',...stat(slots.filter(x=>familiar.has(x.question.id)))}]
 }
}
