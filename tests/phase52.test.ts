import 'fake-indexeddb/auto'
import {afterEach,beforeEach,describe,expect,it} from 'vitest'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {catalog,questionCandidates} from '../src/content/repository'
import qa from '../docs/QA-METRICS.json'
import {timedPlans,miniPlans} from '../src/domain/examPlan'
import {assignmentCounts,assessmentBreakdown,blueprintAvailable,blueprints,durationRange,estimatedDuration,examGroup,examLevel,examPool,groupTargets,hasLengthCue,levelTargets,matchesBlueprint,selectAssessment} from '../src/domain/assessment'
import {defaultFilters,results,sessionSchema,type ExamSession} from '../src/domain/study'
import {AndCodeDB,openProfile} from '../src/storage/database'
import {actExam,remainingSeconds,startExam} from '../src/storage/examRepository'
import {act,listSessions,startPractice} from '../src/storage/studyRepository'
import {createFullBackup,parseFullBackup,previewFullRestore,restoreFullBackup,type FullBackup} from '../src/storage/fullBackup'
import type {Question} from '../src/content/schema'

const bank=questionCandidates('all','all','all')
const when=Date.parse('2026-12-29T12:00:00Z')
const seeded=(seed:number)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const signed=(b:FullBackup)=>{const {checksum:_,...payload}=b;return JSON.stringify({...payload,checksum:createHash('sha256').update(JSON.stringify(payload)).digest('hex')})}
const correct=(q:Question)=>({question:q,answer:{correct:true}})
const wrong=(q:Question)=>({question:q,answer:{correct:false}})
describe('Phase 5.2 balanced pilot assessments',()=>{
 it('preserves all content and excludes exactly the 33 Phase 5.1 pronounced length-cue flags only from timed tests',()=>{
  expect(bank).toHaveLength(1000)
  expect(examPool(bank)).toHaveLength(967)
  expect(bank.filter(hasLengthCue).map(q=>q.id).sort()).toEqual(qa.remainingPronouncedLengthCueIDs)
  for(const q of bank){
   const m=catalog!.modules.find(m=>q.lessonId.startsWith(m.id+'.'))!
   expect(examGroup(q)).toBe(m.subject==='A'?m.track:m.id==='B05'?'security':'programming')
   expect(durationRange(q.duration)).not.toBeNull()
   expect(examLevel(q)).toBe(q.difficulty==='I/stretch'||q.difficulty==='A'?'stretch':q.difficulty==='F'?'foundation':'intermediate')
  }
 })
 it('checks exact quotas, unique IDs, group counts, distinct question forms and fixed deadlines in 600 reproducible draws',()=>{
  const audit:{id:string,questions:number,minutes:number,topicTargets:ReturnType<typeof groupTargets>,difficultyTargets:ReturnType<typeof levelTargets>,cellSupply:{group:string,level:string,count:number,eligible:number}[],forms:number,distinctModules:[number,number],distinctLessons:[number,number],estimatedMinimumMinutes:[number,number],estimatedMaximumMinutes:[number,number],estimatedMinimumOverClock:number}[]=[]
  for(const p of timedPlans){
   const candidates=bank.filter(q=>q.lessonId.startsWith(p.subject))
   expect(blueprintAvailable(p.id,candidates)).toBe(true)
   expect(groupTargets(p.id).reduce((sum,x)=>sum+x.count,0)).toBe(p.count)
   expect(levelTargets(p.id).reduce((sum,x)=>sum+x.count,0)).toBe(p.count)
   const forms=new Set<string>(),moduleCounts:number[]=[],lessonCounts:number[]=[],lo:number[]=[],hi:number[]=[]
   let over=0
   for(let seed=1;seed<=100;seed++){
    const form=selectAssessment(p.id,candidates,new Map(),seeded(seed))
    expect(form.calibration).toEqual({version:'5.2-v1',priorAssignedIds:[]})
    expect(matchesBlueprint(p.id,form.questions)).toBe(true)
    expect(form.questions).toHaveLength(p.count)
    expect(form.questions.every(q=>q.lessonId.startsWith(p.subject)&&!hasLengthCue(q))).toBe(true)
    for(const cell of blueprints[p.id])expect(form.questions.filter(q=>examGroup(q)===cell.group&&examLevel(q)===cell.level)).toHaveLength(cell.count)
    if(p.subject==='B')expect(form.questions.filter(q=>examGroup(q)==='security')).toHaveLength(p.count/5)
    const range=estimatedDuration(form.questions)!;expect(range).not.toBeNull()
    lo.push(range[0]);hi.push(range[1]);if(range[0]>p.seconds)over++
    moduleCounts.push(new Set(form.questions.map(q=>q.lessonId.split('.')[0])).size);lessonCounts.push(new Set(form.questions.map(q=>q.lessonId)).size)
    forms.add(form.questions.map(q=>q.id).sort().join(','))
   }
   expect(forms.size).toBeGreaterThan(90)
   const spread=(nums:number[],divisor=1):[number,number]=>[Math.min(...nums)/divisor,Math.max(...nums)/divisor].map(n=>Math.round(n*100)/100) as [number,number]
   audit.push({id:p.id,questions:p.count,minutes:p.seconds/60,topicTargets:groupTargets(p.id),difficultyTargets:levelTargets(p.id),cellSupply:blueprints[p.id].map(cell=>({...cell,eligible:examPool(candidates).filter(q=>examGroup(q)===cell.group&&examLevel(q)===cell.level).length})),forms:forms.size,distinctModules:spread(moduleCounts),distinctLessons:spread(lessonCounts),estimatedMinimumMinutes:spread(lo,60),estimatedMaximumMinutes:spread(hi,60),estimatedMinimumOverClock:over})
  }
  expect(timedPlans.filter(p=>p.id==='a60'||p.id==='b20').map(p=>[p.count,p.seconds])).toEqual([[60,5400],[20,6000]])
  const report=JSON.stringify({blueprint:'5.2-v1',scope:'Deterministic author-side form assembly, not empirical difficulty or timing calibration',bank:bank.length,eligible:examPool(bank).length,withheld:bank.filter(hasLengthCue).length,drawsPerFormat:100,formats:audit},null,2)+'\n'
  const path='docs/ASSESSMENT-AUDIT.json'
  if(process.env.ANDCODE_WRITE_ASSESSMENT_AUDIT==='1')writeFileSync(path,report)
  else expect(readFileSync(path,'utf8')).toBe(report)
 },30000)
 it('does not repeat assigned IDs while enough candidates remain, then uses least-exposed IDs without changing quotas',()=>{
  const p='b20',q=bank.filter(q=>q.lessonId.startsWith('B')),history=new Map<string,number>()
  const first=selectAssessment(p,q,history,seeded(9))
  for(const x of first.questions)history.set(x.id,1)
  const second=selectAssessment(p,q,history,seeded(9))
  expect(second.calibration.priorAssignedIds).toEqual([])
  expect(second.questions.some(x=>history.has(x.id))).toBe(false)
  // All questions have previously been allocated; a chosen zero-exposure question
  // must be used in its cell before higher-exposure IDs.
  const least=first.questions[0]
  const counts=new Map(q.map(x=>[x.id,x.id===least.id?0:8]))
  const exhausted=selectAssessment(p,q,counts,seeded(2))
  expect(exhausted.questions.some(x=>x.id===least.id)).toBe(true)
  expect(exhausted.calibration.priorAssignedIds).toHaveLength(19)
  expect(matchesBlueprint(p,exhausted.questions)).toBe(true)
 })
 it('fails closed for shortages in a specific cell even when total inventory is sufficient',()=>{
  const q=bank.filter(q=>q.lessonId.startsWith('B')&&examGroup(q)!=='security')
  expect(q.length).toBeGreaterThan(20)
  expect(blueprintAvailable('b20',q)).toBe(false)
  expect(()=>selectAssessment('b20',q,new Map())).toThrow('topic and difficulty')
 })
 it('handles exposure counts, estimated ranges, unanswered items and historical diagnostics without inventing exposure',()=>{
  expect(durationRange('90 s')).toEqual([90,90])
  expect(durationRange('2–3 min')).toEqual([120,180])
  expect(durationRange('3-5 min')).toEqual([180,300])
  expect(durationRange('5–2 min')).toBeNull()
  expect(durationRange('unknown')).toBeNull()
  expect(estimatedDuration([{duration:'90 s'},{duration:'2–3 min'}])).toEqual([210,270])
  const q=selectAssessment('b5',bank,new Map(),seeded(1)).questions
  expect(assignmentCounts([{kind:'learn'},{kind:'practice',slots:[{question:q[0]}]},{kind:'exam',slots:q.slice(0,2).map(question=>({question}))}])).toEqual(new Map([[q[0].id,2],[q[1].id,1]]))
  const slots=[correct(q[0]),wrong(q[1]),{question:q[2],answer:null},{question:q[3],answer:null},{question:q[4],answer:null}]
  const b=assessmentBreakdown(slots,[q[1].id,q[2].id])
  expect(b.groups.reduce((n,r)=>n+r.total,0)).toBe(5)
  expect(b.levels.reduce((n,r)=>n+r.correct,0)).toBe(1)
  expect(b.exposure).toEqual([{label:'Not previously assigned',total:3,answered:1,correct:1},{label:'Previously assigned',total:2,answered:1,correct:0}])
  expect(assessmentBreakdown(slots).exposure).toBeNull()
 })
})

let db:AndCodeDB,dst:AndCodeDB
beforeEach(async()=>{db=new AndCodeDB('cal-'+crypto.randomUUID());dst=new AndCodeDB('cal-'+crypto.randomUUID());await openProfile(db);await openProfile(dst)})
afterEach(async()=>{await db.delete();await dst.delete()})
describe('Phase 5.2 persisted assessment compatibility',()=>{
 it('uses the actual local practice assignment history and preserves calibrated full-length results on reopen and backup/restore',async()=>{
  const p=await startPractice({...defaultFilters,subject:'B',module:'B02'},30,db)
  await act(p.id,p.revision,{type:'abandon'},db)
  let s=await startExam('b20',db,when)
  expect(s.slots.length).toBe(20)
  expect(s.calibration?.priorAssignedIds).toEqual([])
  for(const slot of s.slots)expect(p.slots.some(x=>x.question.id===slot.question.id)).toBe(false)
  s=await actExam(s.id,s.revision,{type:'select',optionId:s.slots[0].question.correctOptionId},db,when+1000)
  s=await actExam(s.id,s.revision,{type:'flag',flagged:true},db,when+2000)
  s=await actExam(s.id,s.revision,{type:'goto',position:19},db,when+3000)
  db.close();await openProfile(db)
  expect((await listSessions(db)).find(x=>x.id===s.id)).toEqual(s)
  expect(remainingSeconds(s,when+3000)).toBe(5997)
  s=await actExam(s.id,s.revision,{type:'expire'},db,when+6000000)
  expect(results(s)).toMatchObject({total:20,correct:1,unanswered:19,raw:5})
  expect(s.finishReason).toBe('expired')
  const b=await createFullBackup(db)
  expect(b.appVersion).toBe('1.25.0');expect(b.contentRelease).toBe('andcode-1.18.0-curriculum-qa-preview')
  const preview=await previewFullRestore(JSON.stringify(b),dst)
  await restoreFullBackup(preview.backup,preview.currentKey,dst)
  const restored=await createFullBackup(dst)
  expect(restored.sessions.find(x=>x.id===s.id)).toEqual({...s,profileId:restored.profile.profileId})
 })
 it('preserves legacy random exams and checks the exact 1.18 backup shape and checksum',async()=>{
  const s=await startExam('a5',db,Date.now()-600000)
  // A genuine legacy-shaped random exam: choose five questions of one group.
  const legacy:ExamSession={...s,slots:bank.filter(q=>q.lessonId.startsWith('A01.01')).slice(0,5).map(question=>({question,optionOrder:question.options.map(o=>o.id),selected:null,answer:null,skipped:false,flagged:false}))}
  delete legacy.calibration
  expect(matchesBlueprint('a5',legacy.slots.map(x=>x.question))).toBe(false)
  expect(sessionSchema.parse(legacy)).toEqual(legacy)
  await db.sessions.put(legacy)
  const b=await createFullBackup(db);b.appVersion='1.18.0'
  const old=await parseFullBackup(signed(b));expect(old.sessions[0]).toEqual(legacy)
  const preview=await previewFullRestore(signed(b),dst)
  await restoreFullBackup(preview.backup,preview.currentKey,dst)
  const restored=(await createFullBackup(dst)).sessions[0] as ExamSession
  expect(restored.calibration).toBeUndefined()
  expect(restored.slots.map(x=>x.question)).toEqual(legacy.slots.map(x=>x.question))
  expect(restored.endedAt).toBe(legacy.deadline)
 })
 it('requires calibrated metadata for new formats and rejects invalid topic mixes or exposure IDs',async()=>{
  const s=await startExam('a60',db,when)
  expect(s.slots.length).toBe(60)
  const bad=(fn:(x:ExamSession)=>void)=>{const x=structuredClone(s);fn(x);expect(sessionSchema.safeParse(x).success).toBe(false)}
  bad(x=>{delete x.calibration})
  bad(x=>{x.calibration!.priorAssignedIds=['foreign']})
  bad(x=>{x.calibration!.priorAssignedIds=[x.slots[0].question.id,x.slots[0].question.id]})
  bad(x=>{const chosen=x.slots[0].question;const question=bank.find(q=>q.lessonId.startsWith('A')&&!hasLengthCue(q)&&examGroup(q)!==examGroup(chosen)&&!x.slots.some(y=>y.question.id===q.id))!;x.slots[0]={...x.slots[0],question,optionOrder:question.options.map(o=>o.id)}})
  bad(x=>{x.deadline=new Date(when+6000000).toISOString()})
  expect(miniPlans.map(x=>x.id)).toEqual(['a5','b5','b10'])
 })
})
