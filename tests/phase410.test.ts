import {describe,it,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import {catalog,pilotById,previewCounts,releasedCounts} from '../src/content/repository'
import raw from '../src/content/catalog.json'
import prior from './fixtures/phase49-pilots.json'
import priorPlan from './fixtures/phase49-plan.json'
const verify=(id:string,answers:string[])=>{
 const pilot=pilotById(id)!
 expect(pilot.questions).toHaveLength(5)
 pilot.questions.forEach((q,i)=>{
  const key=q.options.find(o=>o.id===q.correctOptionId)!
  expect(key.text,q.id).toBe(answers[i])
  expect(q.rationale,q.id).toBe(key.explanation)
 })
}
describe('Phase 4.10 author QA — independent review pending',()=>{
 it('preserves every prior lesson, question, source and mapping, and completes the technology track',()=>{
  expect(raw.pilots.slice(0,156)).toEqual(prior)
  expect(catalog!.pilots.slice(0,156)).toEqual(prior)
  expect(raw.modules).toEqual(priorPlan.modules)
  expect(raw.sources.slice(0,priorPlan.sources.length)).toEqual(priorPlan.sources)
  expect(raw.pilots.filter(p=>p.id.startsWith('B'))).toEqual(prior.filter(p=>p.id.startsWith('B')))
  expect(previewCounts).toEqual({lessons:176,questions:880})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  const packs=readdirSync('src/content/generated').filter(n=>/^pack-\d{3}\.json$/.test(n)).sort().map(n=>JSON.parse(readFileSync('src/content/generated/'+n,'utf8')))
  expect(packs.map(p=>p.length)).toEqual(Array(22).fill(8))
  expect(packs.slice(0,19).flat()).toEqual(prior.slice(0,152))
  expect(packs.flat()).toEqual(raw.pilots)
  const newLessons=raw.pilots.slice(156)
  expect(newLessons).toHaveLength(20)
  expect(newLessons.every(p=>p.id.startsWith('A'))).toBe(true)
  const questions=newLessons.flatMap(p=>p.questions)
  for(const l of 'ABCD')expect(questions.filter(q=>q.correctOptionId.endsWith('-'+l))).toHaveLength(25)
  for(const [d,n] of [['F',20],['I',60],['I/stretch',20]])expect(questions.filter(q=>q.difficulty===d)).toHaveLength(n)
  const remaining=raw.modules.flatMap(m=>m.lessons).filter(l=>!pilotById(l.id)).map(l=>l.id)
  expect(remaining).toEqual(['A22.04','A22.07','A23.02','A23.03','A23.05'])
  const tracks=raw.modules.filter(m=>m.track!=='strategy').flatMap(m=>m.lessons)
  expect(tracks.every(l=>!!pilotById(l.id))).toBe(true)
 })
 it('recomputes exposure and verifies security risk and treatment choices',()=>{
  verify('A11.03',['A vulnerability is a weakness; a threat can exploit it or cause harm.',String(18000*.25),'Risk avoidance','Check',String(12000-3000-4000)])
  expect(.4*25000-.1*25000).toBe(7500)
 })
 it('evaluates recovery, monitoring and evidence',()=>{
  const rto=55<=60,rpo=25<=15
  verify('A11.09',['Performing a representative restoration exercise.','Containment','Exposure, severity, business impact and safe deployment constraints.', 'RTO '+(rto?'met':'missed')+'; RPO '+(rpo?'met':'missed')+'.','Analyze the cause, response evidence and recovery results; assign and verify improvements.'])
  verify('A11.10',['ISO/IEC 27001','Evaluate defined security properties and assurance evidence within a stated scope.','Functional requirements describe security behavior; assurance requirements address confidence in the claims.','Results of a representative timed restoration exercise.','Assess the deployed configuration separately; the certificate does not establish its unevaluated claims.'])
 })
 it('validates architecture tradeoffs and combined availability',()=>{
  verify('A12.02',['Validate whether an order satisfies purchase limits.','More network coordination and operational complexity.','At least 95% of specified search requests finish within 2 seconds at 100 concurrent users.',(.95*.96*100).toFixed(1)+'%','Define a freshness policy and test latency, stale-data handling and failure behavior.'])
  expect(.99*.98).toBeCloseTo(.9702)
 })
 it('replays the modeled state path and checks modular boundaries',()=>{
  let state='New'
  const model:Record<string,Record<string,string>>={New:{verify:'Verified'},Verified:{activate:'Active'},Active:{suspend:'Suspended'}}
  for(const event of ['verify','activate','suspend'])state=model[state][event]
  expect(state).toBe('Suspended')
  verify('A12.03',['Sequence diagram','Each employee belongs to one department; a department may contain zero or more employees.','Data-flow diagram','verify, activate, suspend','Balance the external flows or establish an authorized change to the parent model.'])
  verify('A12.04',['A module dedicated to calculating an invoice total from its line items.','A reporting module directly modifies another module’s private internal variables.','The implementation can change without requiring compatible callers to change.','Extract the discount rule into a function receiving explicit inputs and returning the result.','Create one authoritative rule behind an agreed interface and test boundary cases.'])
 })
 it('traces assignment, validation boundaries and migration reconciliation',()=>{
  let s=0;for(const x of [2,5,4])s=x
  const low=10,high=30
  verify('A12.05',['Give it a descriptive name, explicit inputs and documented exceptional rules.','Inspect source for suspicious constructs without executing the program.',String(s),[low-1,low,high,high+1].join(', '),'Reproduce with an empty list, inspect the cause, correct it and add a regression test.'])
  expect(98000-97500).toBe(500)
  verify('A12.08',['Parallel operation','Pilot introduction','Investigate and reconcile the 500 difference before acceptance.','Agreed acceptance scenarios passed and recorded by authorized stakeholders.','Preserve and reconcile the new transactions, then verify the restored authoritative system.'])
 })
 it('verifies maintenance categories and selection of lifecycle models',()=>{
  verify('A12.09',['Corrective','Adaptive','Preventive','Regression results against affected and related requirements.','Identify and migrate or replace that dependency, verify historical access, and authorize retirement afterward.'])
  verify('A13.01',['V-model','Incremental delivery adds capability in subsets; iteration revises and improves a solution.','Identification and resolution of important risks.','Throwaway prototyping','Use early risk-focused experiments with documented approval and verification gates.'])
 })
 it('checks license, reproducibility, configuration and release decisions',()=>{
  verify('A13.03',['A dependency lockfile','Its permitted uses and conditions remain to be checked.','Repository history and copies may expose credentials to unauthorized parties.','Security exposure, support, alternatives, license and compatibility.','Pause distribution of the uncertain component, establish provenance and permissions, or replace it with an authorized alternative.'])
  verify('A13.04',['An agreed set of identified item versions subject to controlled change.','Assess impacts and obtain approval from the designated authority.','Recorded approval linked to the tested build artifacts and configuration.','Investigate and record the mismatch, verify authorization and correct or approve it through control.','A verified compatible application/data restoration or migration path.'])
 })
 it('calculates quality metrics and paybacks',()=>{
  verify('A13.05',['Execute acceptance checks against agreed product requirements.',21/7+' defects/KLOC','Integrate changes frequently and run automated build and verification checks.',(84/(84+6)*100).toFixed(1)+'% approximately','Restore transparent results, investigate root causes and verify corrective actions against quality objectives.'])
  const pb=45000/15000,revised=45000/(15000*.8)
  verify('A18.04',[28000/7000+' years',String(12000-3000),2+(50000-20000-20000)/25000+' years','It ignores benefits received after the recovery point and the time value of money.','From '+pb+' years to '+revised+' years'])
 })
 it('verifies knowledge, outcome indicators and technology feasibility',()=>{
  verify('A19.05',['Guided practice and mentoring on representative cases.','Learning and growth','The proportion of completed customers reporting satisfaction.','The proportion of closed tickets subsequently reopened within a defined period.','Review article relevance and use, measure repeat error rate and validate improved procedures with staff.'])
  const fmt=(n:number)=>n.toLocaleString('en-US')
  verify('A20.03',['Greater ability to implement unique domain requirements.','Operational feasibility','A representative load test with agreed performance and failure criteria.','X: '+fmt(20000+4*6000)+'; Y: '+fmt(11000+4*9000),'Treat the mandatory gap as unresolved; evaluate a validated remedy or compliant alternative before ranking it as eligible.'])
 })
 it('recomputes BOM material planning and e-commerce measures',()=>{
  verify('A21.02',['CAD','CAE','MES',60*5-70-30+' bearings','Update and verify affected BOM and manufacturing instructions under version control before authorizing production.'])
  const gross=200*50,fee=gross*.08
  verify('A21.03',['B2B','C2C','Exchange purchase orders and invoices in agreed structured electronic formats.',45/900*100+'%',gross.toLocaleString('en-US')+' and '+fee])
 })
 it('calculates sensor payload, Pareto cumulative share and good throughput',()=>{
  verify('A21.04',['Fan motor','SCADA','Local control and remote monitoring are separate functions.',5*12*60*2+' bytes','Assess risk and operational constraints, verify the update and deploy through authorized controlled maintenance.'])
  const defects=[45,25,20,10],total=defects.reduce((a,b)=>a+b,0)
  verify('A22.03',['Pareto chart',(defects[0]+defects[1])/total*100+'%','Investigate possible special-cause variation.',(360-30)/15+' units/hour','Process capability and changes needed to align its distribution with specifications.'])
  expect(58>56).toBe(true)
 })
})
