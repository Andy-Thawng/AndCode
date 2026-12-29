import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import raw from '../src/content/catalog.json'
import prior from './fixtures/phase410-pilots.json'
import plan from './fixtures/phase410-plan.json'
import keyFixture from './fixtures/phase411-answers.json'
import {catalogSchema,type Question} from '../src/content/schema'
import {baseCatalog,catalog,pilotById,previewCounts,releasedCounts,questionCandidates} from '../src/content/repository'
import {eligible,defaultFilters,type PracticeSession,metrics} from '../src/domain/study'
import {availableQuestions,keyOf,queue,reviewStats} from '../src/domain/review'
import {AndCodeDB,openProfile} from '../src/storage/database'
import {startPractice,act,listSessions} from '../src/storage/studyRepository'
import {setBookmark,listBookmarks} from '../src/storage/bookmarkRepository'
import {createFullBackup,previewFullRestore,restoreFullBackup,missingVersions} from '../src/storage/fullBackup'
import {startExam} from '../src/storage/examRepository'
const all=()=>[...questionCandidates('all','all','all')]
const answer=(id:string)=>{const q=all().find(q=>q.id===id)!;return q.options.find(o=>o.id===q.correctOptionId)!.text}
const keys=(qs:readonly Question[])=>qs.map(keyOf)
const newIds=['A22.04','A22.07','A23.02','A23.03','A23.05']
describe('Phase 4.11 content completion — author QA, independent review pending',()=>{
 it('preserves all 176 prior lesson snapshots, all earlier source records, the plan, and the old complete shards',()=>{
  expect(raw.pilots.slice(0,176)).toEqual(prior)
  expect(baseCatalog!.pilots.slice(0,176)).toEqual(prior)
  expect(raw.modules).toEqual(plan.modules)
  expect(raw.sources.slice(0,plan.sources.length)).toEqual(plan.sources)
  const dir='src/content/generated/'
  const load=(pattern:RegExp)=>readdirSync(dir).filter(n=>pattern.test(n)).sort().map(n=>{const b=readFileSync(dir+n,'utf8');expect(Buffer.byteLength(b)).toBeLessThan(350000);return JSON.parse(b)})
  const packs=load(/^pack-\d{3}\.json$/),supp=load(/^supplement-\d{3}\.json$/)
  expect(packs.map(p=>p.length)).toEqual([...Array(22).fill(8),5])
  expect(packs.slice(0,22).flat()).toEqual(prior)
  expect(packs.flat()).toEqual(raw.pilots)
  expect(supp.map(p=>p.length)).toEqual([25,25,25,20])
  expect(supp.flat()).toEqual(raw.supplementalQuestions)
  expect(raw.pilots.slice(176).map(p=>p.id)).toEqual(newIds)
  expect(raw.modules.flatMap(m=>m.lessons).every(l=>!!pilotById(l.id))).toBe(true)
 })
 it('counts core and supplemental items exactly once and indexes every subject, module, lesson and difficulty',()=>{
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  expect(raw.pilots.every(p=>p.questions.length===5)).toBe(true)
  expect(raw.pilots.flatMap(p=>p.questions)).toHaveLength(905)
  expect(raw.supplementalQuestions).toHaveLength(95)
  expect(raw.supplementalQuestions.filter(q=>q.lessonId.startsWith('A'))).toHaveLength(60)
  expect(raw.supplementalQuestions.filter(q=>q.lessonId.startsWith('B'))).toHaveLength(35)
  expect(eligible({...defaultFilters,subject:'A'})).toHaveLength(750)
  expect(eligible({...defaultFilters,subject:'B'})).toHaveLength(250)
  expect(availableQuestions()).toEqual(all())
  expect(new Set(keys(all())).size).toBe(1000)
  expect(new Set(all().map(q=>JSON.stringify(q.stem).toLowerCase())).size).toBe(1000)
  for(const q of raw.supplementalQuestions){
   expect(eligible({...defaultFilters,subject:q.lessonId[0] as 'A'|'B',module:q.lessonId.split('.')[0],lesson:q.lessonId,difficulty:q.difficulty as any}).map(x=>x.id)).toContain(q.id)
   expect(q.id.endsWith('Q06')).toBe(true)
   expect(pilotById(q.lessonId)!.objectives.map(o=>o.id)).toContain(q.objectiveIds[0])
   expect(pilotById(q.lessonId)!.questions.map(q=>q.id)).not.toContain(q.id)
  }
  expect(new Set(raw.supplementalQuestions.map(q=>q.lessonId.split('.')[0])).size).toBe(28)
 })
 it('checks all 120 original answer keys, per-option explanations and balanced stored correct positions',()=>{
  const additions=[...raw.pilots.slice(176).flatMap(p=>p.questions),...raw.supplementalQuestions]
  expect(additions).toHaveLength(120)
  expect(Object.keys(keyFixture)).toHaveLength(120)
  for(const q of additions){
   const correct=q.options.find(o=>o.id===q.correctOptionId)!
   expect(correct.text,q.id).toBe(keyFixture[q.id as keyof typeof keyFixture])
   expect(q.rationale,q.id).toBe(correct.explanation)
   expect(q.options).toHaveLength(4)
   expect(q.options.every(o=>o.explanation.length>10)).toBe(true)
   expect(q.origin).toBe('original')
   expect(q.status).toBe('author-checked')
  }
  for(const l of 'ABCD')expect(additions.filter(q=>q.correctOptionId.endsWith('-'+l))).toHaveLength(30)
  for(const p of raw.pilots.slice(176)){
   expect(p.objectives).toHaveLength(3);expect(p.sections).toHaveLength(4);expect(p.guided.hints).toHaveLength(2)
   expect(p.objectives.every(o=>p.questions.some(q=>q.objectiveIds.includes(o.id)))).toBe(true)
  }
 })
 it('recalculates business analysis and finance answers',()=>{
  expect(answer('A22.04-Q02')).toBe((1000-800)/800*100+'%')
  expect(answer('A22.04-Q03')).toBe((30+84)/(50+100)*100+'%')
  expect(answer('A22.04-Q06')).toBe((34/500*100).toFixed(1)+'%')
  expect(answer('A22.07-Q01')).toBe((55000-50000)/50000*100+'%')
  expect(answer('A22.07-Q02')).toBe(String(96000/64000))
  expect(answer('A22.07-Q03')).toBe(((22000-2000)/5).toLocaleString('en-US'))
  expect(answer('A22.07-Q04')).toBe(Math.round(13310/1.1**3).toLocaleString('en-US'))
  expect(answer('A22.07-Q05')).toBe(String(Math.round(5500/1.1+12100/1.1**2-14500)))
  expect(answer('A22.07-Q06')).toBe((30000-3*(30000-6000)/6).toLocaleString('en-US'))
  expect(answer('A22.06-Q06')).toBe(String((8400+2100)/(32-18)))
 })
 it('recalculates supplemental quantitative questions using separate formulas',()=>{
  const x=(n:number)=>String(n)
  const fmt=(n:number)=>n.toLocaleString('en-US')
  expect(answer('A01.02-Q06')).toBe(((126+5)&255).toString(2).padStart(8,'0')+' with signed overflow')
  expect(answer('A01.04-Q06')).toBe((parseInt('10110010',2)>>>3).toString(2).padStart(8,'0'))
  expect(1-9/12*8/11).toBeCloseTo(5/11)
  expect(answer('A01.06-Q06')).toBe('5/11')
  const sample=[3,5,5,11],mean=sample.reduce((a,b)=>a+b)/sample.length
  expect(answer('A01.07-Q06')).toBe(x(sample.reduce((a,b)=>a+(b-mean)**2,0)/sample.length))
  expect(answer('A02.04-Q06')).toBe(x(18*17/2))
  expect(answer('A03.02-Q06')).toBe(x(.012*800e6/3e6))
  expect(answer('A03.04-Q06')).toBe((1-(12-2)/50)*100+'%')
  expect(answer('A04.03-Q06')).toBe((6-2)*2+' TB')
  expect(answer('A04.05-Q06')).toBe(((1-(1-.9)*(1-.95))*100).toFixed(1)+'%')
  expect(answer('A05.04-Q06')).toBe(x(9*1024+3175%1024))
  expect(answer('A08.01-Q06')).toBe(x(640*480*16/8))
  expect(answer('A08.02-Q06')).toBe(fmt(48000*16/8*15)+' bytes')
  expect(answer('A10.06-Q06')).toBe('/'+(32-Math.ceil(Math.log2(45+2))))
  expect(answer('A11.03-Q06')).toBe(fmt((.3-.1)*40000-3000))
  expect(answer('A12.06-Q06')).toBe(3/4*100+'%')
  expect(answer('A14.03-Q06')).toBe(Math.max(4+5,7+2)+' time units')
  expect(answer('A14.05-Q06')).toBe('EV '+fmt(120000*.75)+'; CPI '+(120000*.75/100000).toFixed(2))
  expect(answer('A14.06-Q06')).toBe(x(24/8))
  expect(answer('A15.01-Q06')).toBe((100-45/60)+'%')
  expect(answer('A21.02-Q06')).toBe(x(90*4-80-60))
 })
 it('independently traces applied-code answer cases',()=>{
  let n=0;for(let i=1;i<=4;i++)for(let j=i;j<=4;j++)if((i+j)%2===0)n++
  expect(answer('B02.05-Q06')).toBe(String(n))
  const a=[2,5,1,4];for(let i=3;i>=1;i--)a[i]+=a[i-1]
  expect(answer('B02.06-Q06')).toBe('['+a.join(', ')+']')
  const g=(n:number):number=>n<=1?2:n+g(n-2)
  expect(answer('B03.01-Q06')).toBe(String(g(5)))
  const v=[2,5,9,11,16,21,30,35],midpoints=[];let lo=1,hi=v.length
  while(lo<=hi){const m=Math.floor((lo+hi)/2);midpoints.push(m);if(v[m-1]===16)break;if(v[m-1]<16)lo=m+1;else hi=m-1}
  expect(answer('B03.03-Q06')).toBe(midpoints.join(', '))
  const left=[2,6,12],right=[3,4,11,13];let comparisons=0
  while(left.length&&right.length){comparisons++;(left[0]<right[0]?left:right).shift()}
  expect(answer('B03.05-Q06')).toBe(String(comparisons))
  const edges:Record<string,string[]>={A:['B','C'],B:['A','D'],C:['A','D','E'],D:['B','C','F'],E:['C'],F:['D']}
  const pending=['A'],visited=new Set(pending),order=[]
  while(pending.length){const node=pending.shift()!;order.push(node);for(const k of edges[node].sort())if(!visited.has(k)){visited.add(k);pending.push(k)}}
  expect(answer('B03.10-Q06')).toBe(order.join(', '))
  let g1=84,g2=30;while(g2)[g1,g2]=[g2,g1%g2]
  expect(answer('B04.02-Q06')).toBe(String(g1))
  expect(answer('B04.03-Q06')).toBe(String(0b00101101&~0b00000100))
  expect(answer('B04.06-Q06')).toBe(String(new TextEncoder().encode(String.fromCodePoint(0x41,0xe9,0x3042,0x1f600)).length))
 })
 it('rejects supplemental duplicate IDs, orphan lessons, bad objective refs, invalid keys and base-ID collisions',()=>{
  const invalid=(mutate:(c:typeof raw)=>void)=>{const c=structuredClone(raw);mutate(c);expect(catalogSchema.safeParse(c).success).toBe(false)}
  invalid(c=>{c.supplementalQuestions.push(c.supplementalQuestions[0])})
  invalid(c=>{c.supplementalQuestions[0].lessonId='A99.99'})
  invalid(c=>{c.supplementalQuestions[0].objectiveIds=['missing']})
  invalid(c=>{c.supplementalQuestions[0].correctOptionId='missing'})
  invalid(c=>{c.supplementalQuestions[0].id=c.pilots.find(p=>p.id===c.supplementalQuestions[0].lessonId)!.questions[0].id})
  invalid(c=>{c.supplementalQuestions[0].sourceIds=['S99']})
  // Schema remains compatible with pre-completion content.
  expect(catalogSchema.safeParse({schemaVersion:1,releaseId:'old',sources:plan.sources,modules:plan.modules,pilots:prior}).success).toBe(true)
 })
 it('includes supplemental snapshots in practice, bookmark/review and full backup restore, without altering lesson snapshots',async()=>{
  const db=new AndCodeDB('phase411-'+crypto.randomUUID()),target=new AndCodeDB('phase411-'+crypto.randomUUID())
  try{
   await openProfile(db);await openProfile(target)
   const lesson='A22.04',q=raw.supplementalQuestions.find(q=>q.lessonId===lesson)!
   await setBookmark({type:'lesson',targetId:lesson,version:pilotById(lesson)!.version},true,db)
   await setBookmark({type:'question',targetId:q.id,version:q.version},true,db)
   const selected={type:'bookmarks' as const,filters:{...defaultFilters,lesson},includeDue:false,includeMistakes:false,includeBookmarks:true}
   const saved=queue([],await listBookmarks(db),selected)
   expect(saved).toHaveLength(6);expect(saved.map(q=>q.id)).toContain(q.id)
   let row=await startPractice({...defaultFilters,lesson},6,db)
   expect(new Set(row.slots.map(s=>s.question.id)).size).toBe(6)
   for(let i=0;i<6;i++){const slot=row.slots[row.position];row=await act(row.id,row.revision,{type:'select',optionId:slot.question.correctOptionId},db) as PracticeSession;row=await act(row.id,row.revision,{type:'submit'},db) as PracticeSession;row=await act(row.id,row.revision,{type:'next'},db) as PracticeSession}
   expect(metrics(await listSessions(db)).distinct).toBe(6)
   expect(reviewStats(await listSessions(db)).current).toHaveLength(6)
   const backup=await createFullBackup(db)
   expect(backup.contentRelease).toBe('andcode-1.18.0-curriculum-qa-preview');expect(backup.appVersion).toBe('1.20.0')
   const preview=await previewFullRestore(JSON.stringify(backup),target)
   expect(missingVersions(preview.backup)).toEqual([])
   await restoreFullBackup(preview.backup,preview.currentKey,target)
   expect((await listSessions(target))[0].kind).toBe('practice')
   expect(metrics(await listSessions(target)).distinct).toBe(6)
   expect((await listBookmarks(target)).map(b=>b.targetId)).toContain(q.id)
   expect(pilotById(lesson)!.questions).toHaveLength(5)
   const exam=await startExam('a5',target)
   expect(exam.slots.every(s=>s.question.lessonId.startsWith('A'))).toBe(true)
   expect(new Set(exam.slots.map(s=>s.question.id)).size).toBe(5)
  }finally{await db.delete();await target.delete()}
 })
})
