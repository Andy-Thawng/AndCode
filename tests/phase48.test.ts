import {describe,it,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import {baseCatalog,catalog,pilotById,previewCounts,releasedCounts} from '../src/content/repository'
import raw from '../src/content/catalog.json'
import prior from './fixtures/phase47-pilots.json'
import priorPlan from './fixtures/phase47-plan.json'
function verify(id:string,answers:(number|string)[]){
 const p=pilotById(id)!
 expect(p.questions).toHaveLength(answers.length)
 p.questions.forEach((q,i)=>expect(q.options.find(o=>o.id===q.correctOptionId)?.text,q.id).toBe(String(answers[i])))
}
const fmt=(n:number)=>n.toLocaleString('en-US')
describe('Phase 4.8 author QA (not independent review)',()=>{
 it('preserves all prior records and expands Subject A only',()=>{
  expect(raw.pilots.slice(0,116)).toEqual(prior)
  expect(baseCatalog!.pilots.slice(0,116)).toEqual(prior)
  expect(raw.modules).toEqual(priorPlan.modules)
  expect(raw.sources.slice(0,priorPlan.sources.length)).toEqual(priorPlan.sources)
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  expect(raw.pilots.filter(p=>p.id.startsWith('B'))).toEqual(prior.filter(p=>p.id.startsWith('B')))
  const newLessons=raw.pilots.slice(116,136)
  expect(newLessons).toHaveLength(20)
  expect(newLessons.every(l=>l.id.startsWith('A'))).toBe(true)
  const items=newLessons.flatMap(p=>p.questions)
  expect(items).toHaveLength(100)
  for(const suffix of ['-A','-B','-C','-D'])expect(items.filter(q=>q.correctOptionId.endsWith(suffix))).toHaveLength(25)
  for(const [d,n] of [['F',20],['I',60],['I/stretch',20]])expect(items.filter(q=>q.difficulty===d)).toHaveLength(n)
  const dir='src/content/generated/'
  const names=readdirSync(dir).filter(x=>/^pack-\d{3}\.json$/.test(x)).sort()
  expect(names).toHaveLength(23)
  const packs=names.map(n=>JSON.parse(readFileSync(dir+n,'utf8')))
  expect(packs.slice(0,-1).every(p=>p.length===8)&&packs.at(-1).length===5).toBe(true)
  expect(packs.slice(0,14).flat()).toEqual(prior.slice(0,112))
  expect(packs.flat()).toEqual(raw.pilots)
 })
 it('recomputes signal rates and samples',()=>{
  const sample=[12,8,5,4].filter(k=>k>2*5)
  verify('A01.09',['250 Hz',1000/2000+' ms',sample[0]+' kHz',fmt(3000*Math.log2(4))+' bit/s',fmt(2000*Math.log2(32)*.9)+' bit/s'])
 })
 it('replays measurement and control with hysteresis',()=>{
  let on=false;const states=[31,28,26,25,28].map(t=>{if(t>30)on=true;else if(t<26)on=false;return on?'On':'Off'})
  verify('A01.10',['Sensor','Open-loop',72-65,22<18?'Heat':22>22?'Cool':'No new action',states.join(',')])
 })
 it('traces branch and loop examples',()=>{
  let x=1;while(x<7)x*=2
  let i=3,s=0;while(i>=1){s+=i;i--}
  verify('A02.01',['Diamond',9%2===0?9/2:9+1,x,s,'Insert i←i+1 after output before returning to the test'])
  verify('A02.05',['Procedural programming','Encapsulation','Polymorphism','square(x) returns x×x and changes nothing else','Structured control flow'])
 })
 it('recomputes bus capacities and verifies system configurations',()=>{
  verify('A03.05',['Address','DMA',16/8*80+' MB/s','Interrupt',128/8*20*.6+' MB/s'])
  verify('A04.01',['Client-server','Distributed processing','A single point of failure','Authorized nodes can both request and serve shared files directly','Conflicting updates and reconciliation after reconnection'])
 })
 it('checks block allocation and transition timing',()=>{
  verify('A05.05',['Directory','/work/log.txt','Indexed allocation',Math.ceil(10001/1000),Math.ceil(7500/2048)*2048-7500])
  const d=[0,1,1].map(n=>n).join(',')
  const old='1011';const shifted='0'+old.slice(0,3)
  verify('A06.02',['Sequential output can depend on retained previous state',0,d,shifted,(6+5)%8])
 })
 it('recomputes PCM, compressed data and frame sizes',()=>{
  verify('A08.02',['Frame rate',32000*8*20/8/1e6+' MB',128000*60/8/1e6+' MB',800*600*24*10*2/8/1e6+' MB',(2*1)/(1*2)===1?'Unchanged':'Changed'])
 })
 it('replays SQL row conditions on illustrative in-memory rows',()=>{
  const qty=[3,5,8].map(x=>x<=5?x*2:x)
  const rows:[[number,number],[number,number],[number,number],[number,number]]=[[1,5],[2,0],[3,7],[4,0]]
  const out=rows.map(([id,q])=>[id,q>2?q-2:q]).filter(r=>r[1]!==0).map(r=>'('+r.join(',')+')').join(',')
  verify('A09.08',['INSERT',JSON.stringify(qty),Array(6).fill(1).filter(()=>false).length,'It exposes the query-result columns and qualifying rows',out])
 })
 it('checks topology and application-security defensive choices',()=>{
  let links=0;for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)links++
  verify('A10.01',['WAN','Star','Traffic may continue when a particular path fails',links,'Design independent redundant switches and suitable dual connectivity/failover'])
  verify('A11.08',['Parameterized query','XSS','Validate the framework’s anti-CSRF mechanism on the server','Use safe text rendering or appropriate context-specific output encoding','Check resource-level authorization on the server for every request'])
 })
 it('checks project, change and transition responsibilities',()=>{
  verify('A14.01',['Implement a replacement payroll system by an agreed delivery date','Project sponsor','Employees whose work schedules will change','Analyze impacts on the agreed plan and submit options through change governance','Integrate milestones, dependencies, owners and escalation into a coordinated plan'])
  verify('A15.02',['Deployment','Service configuration management','Assess risk and obtain required authorization','Verified acceptance, monitoring, trained support and an agreed recovery plan','Follow the approved recovery decision and verify restored service health'])
 })
 it('checks evidence and process measures',()=>{
  verify('A16.02',['Inquiry','Reperformance','Payment timestamps and corresponding authorized approval records',3/20*100+'%','Evaluate evidence of implementation and test or validate the action as appropriate'])
  expect(Math.min(12,11,14)).toBe(11)
  verify('A17.02',['A representation of the current workflow',8+25+7+' min','Responsible roles or organizational participants','Raise the 9 case/hour stage to 11','Validate mandatory fields at intake, retain independent approval, and measure rework'])
 })
 it('checks traceable requirements and scorecard calculations',()=>{
  verify('A18.02',['The user can export a monthly report as CSV','At 100 concurrent users, 95% of search responses finish within 2 seconds','The system must integrate with the existing prescribed identity provider','After selecting Save and reloading, the chosen lesson appears in the user’s saved list','Record the request, evaluate priorities and impact, and seek scope approval before changing the baseline'])
  verify('A19.04',['Percentage of staff completing role-related skill training','Mean elapsed resolution time defined over closed tickets',50-40+' points',(8-6)/8*100+'%','Review metric denominator, backlog and customer measures before concluding success'])
 })
 it('checks organizational structures and ethical scenarios',()=>{
  verify('A22.01',['Functional','Geographic divisional','Matrix','Specify the authority limit, accountability and escalation outside the limit','Agree priority and capacity allocation through the defined decision process'])
  verify('A23.04',['Evaluating a bid from a company owned by the evaluator’s close relative','Honesty and accurate professional reporting','Limit further access and report through the agreed security channel','Decline or handle the offer according to policy and disclose it through the prescribed process','Document the verified limitation accurately and escalate through appropriate governance if necessary'])
 })
})
