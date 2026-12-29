import {describe,it,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import {baseCatalog,catalog,pilotById,previewCounts,releasedCounts} from '../src/content/repository'
import raw from '../src/content/catalog.json'
import prior from './fixtures/phase48-pilots.json'
import priorPlan from './fixtures/phase48-plan.json'
const verify=(id:string,answers:string[])=>{
 const p=pilotById(id)!
 expect(p.questions).toHaveLength(5)
 p.questions.forEach((q,i)=>expect(q.options.find(o=>o.id===q.correctOptionId)?.text,q.id).toBe(answers[i]))
}
describe('Phase 4.9 author QA — independent review pending',()=>{
 it('preserves all prior content, source and syllabus snapshots and full packs',()=>{
  expect(raw.pilots.slice(0,136)).toEqual(prior)
  expect(baseCatalog!.pilots.slice(0,136)).toEqual(prior)
  expect(raw.modules).toEqual(priorPlan.modules)
  expect(raw.sources.slice(0,priorPlan.sources.length)).toEqual(priorPlan.sources)
  expect(raw.pilots.filter(p=>p.id.startsWith('B'))).toEqual(prior.filter(p=>p.id.startsWith('B')))
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  const packs=readdirSync('src/content/generated').filter(n=>/^pack-\d{3}\.json$/.test(n)).sort().map(n=>JSON.parse(readFileSync('src/content/generated/'+n,'utf8')))
  expect(packs).toHaveLength(23)
  expect(packs.slice(0,17).flat()).toEqual(prior)
  expect(packs.flat()).toEqual(raw.pilots)
  expect(packs.map(p=>p.length)).toEqual([...Array(22).fill(8),5])
  const newLessons=raw.pilots.slice(136,156)
  expect(newLessons).toHaveLength(20)
  expect(newLessons.every(p=>p.id.startsWith('A'))).toBe(true)
  const questions=newLessons.flatMap(p=>p.questions)
  for(const l of 'ABCD')expect(questions.filter(q=>q.correctOptionId.endsWith('-'+l))).toHaveLength(25)
  for(const [d,n] of [['F',20],['I',60],['I/stretch',20]])expect(questions.filter(q=>q.difficulty===d)).toHaveLength(n)
  const genres=raw.modules.filter(m=>m.track==='management').flatMap(m=>m.lessons)
  expect(genres.every(l=>!!pilotById(l.id))).toBe(true)
 })
 it('verifies markup and business validation',()=>{
  verify('A02.07',['HTML','<a><b>7</b></a>','Update a shared CSS rule.','An attribute of book','Reject it using a business validation rule.'])
 })
 it('recalculates sizing and lifetime costs',()=>{
  verify('A04.06',[160*.75+' transactions/s',String(4800+4*1100),String(Math.ceil(750/(250*.8))),'A representative load test with response-time and throughput measurements.',String(Math.ceil(450/(180*.8))+1)])
  expect(420/(200*.7)).toBe(3)
  expect((500+12*80)/.8).toBe(1825)
 })
 it('checks middleware and development-tool choices',()=>{
  verify('A05.06',['Message broker','Execute intermediate code and manage runtime resources.','A synchronous request to the approval service.','Record the processed job identifier and make repeated handling safe.','Define failure behavior, monitoring, retry limits and recovery for that dependency.'])
  verify('A05.07',['Debugger','Version control system','License terms govern rights to use, modify and redistribute it.','License compatibility, provenance, update history and vulnerabilities.','Run regression tests and review the release changes before deployment.'])
 })
 it('replays real-time deadlines, hysteresis and energy calculations',()=>{
  let heat=true;const temp=19;if(temp<18)heat=true;else if(temp>21)heat=false
  verify('A06.03',['Temperature sensor','Maximum response time under specified conditions.','An interrupt from the input pin.',heat?'Stay on.':'Switch off.',12-3-5-2+' ms'])
  verify('A06.04',[30*5+' Wh','Environmental operating ratings and enclosure suitability.',12*4+' Wh',14/(4*.25+1*.75)+' h','Verify cooling, thermal ratings and sustained workload before selecting a revised configuration.'])
  expect(14/(5*.2+.5*.8)).toBe(10)
 })
 it('checks interface and accessibility decisions and completion rate',()=>{
  verify('A07.01',['Menu selection','Command-line interface','State the valid date format and identify the field with an actionable message.','Labeled category menus.','Offer an accessible labeled control and appropriate cancellation feedback.'])
  verify('A07.03',['Task-based usability testing',12/15*100+'%','Perform manual and assistive-technology checks as well.','A required submit control cannot receive focus or be activated by keyboard.','Successful users were faster in the new sample, but completion dropped; assess both metrics.'])
 })
 it('calculates compression, raster storage and data rates',()=>{
  verify('A08.03',['The original data can be reconstructed exactly.',((1-30/90)*100).toFixed(1)+'% approximately','PNG','Use a lossless audio format such as FLAC.',(1-100/500)*100+'%'])
  verify('A08.04',['Vector graphics','Augmented reality',200*100*32/8+' bytes','Computer-aided design',320*240*16/8*20/1e6+' MB/s'])
 })
 it('checks indexing, logging and recovery continuity',()=>{
  verify('A09.10',['B-tree index','More storage and update maintenance.','Relevant log records become durable before corresponding changed pages are written.','A suitable base backup plus the complete required archived log sequence.','Recovery through the available continuous sequence, not guaranteed across the missing interval.'])
  const segments=[true,true,true,true,false,true,true];expect(segments.findIndex(x=>!x)).toBe(4)
 })
 it('recomputes serialization and replays switch learning',()=>{
  const table=new Map([['M',1],['N',2]])
  table.set('M',3)
  verify('A10.03',['Optical fiber','Source MAC address','Flood it to other eligible ports in that VLAN.',1000*8/10e6*1e6+' µs','Update M→port '+table.get('M')+' and forward to port '+table.get('N')+'.'])
  verify('A10.10',['High channel contention from other stations.','Use an appropriate secure WPA3 mode with managed credentials.','SNMP','Check that workstation’s link and IP configuration.','Inspect cabling, transceivers and link quality, and compare peer-side counters.'])
 })
 it('checks procurement and service objectives against measured outcomes',()=>{
  verify('A14.07',['Compare internal delivery and external procurement options against requirements and constraints.','Fixed price','Audience, information needs, timing, channel and owner.','Record gaps and follow agreed corrective and acceptance procedures.','Analyze requirement, risk, cost and schedule impacts; seek authorized change approval before adopting it.'])
  const rto=3<=2,rpo=10<=20
  verify('A15.04',['Capacity management',(400-2)/400*100+'%','Restored data should be no more than 30 minutes behind the disruption point.','RTO '+(rto?'met':'missed')+', RPO '+(rpo?'met':'missed')+'.','Independent versioned backups with tested restoration to earlier points.'])
  verify('A15.05',['Describe repeatable actions, checks and escalation for operational tasks.','Provide temporary power during interruption or enable controlled shutdown.','Prevent dependent execution and raise an actionable alert.','Controlled entry with authorized credentials and visitor logging.','Validate backup scope and add periodic restoration checks and tracked remediation.'])
 })
 it('checks enterprise transition and adoption outcomes',()=>{
  verify('A17.03',['Data architecture','To-be model','Define authoritative ownership and shared customer identifiers with integration rules.','Identify changes needed to reach the target.','Assess the target platform against mandatory needs and plan a controlled transition or retained exception.'])
  verify('A17.04',['Role-specific training and accessible support during transition.','Average processing time for comparable transactions before and after implementation.','Percentage of eligible staff actively using the new workflow.',(25-20)/25*100+'%','Adoption is high but the quality outcome worsened; investigate and act.'])
 })
 it('recomputes vendor weights and checks roadmap sequencing',()=>{
  verify('A18.03',['RFI','RFP',(.7*8+.3*5).toFixed(1),'Treat the bidder as ineligible unless the requirement is validly changed through authority.','Evaluate exit costs, portability, continuity risks and contract terms.'])
  expect(.3*6+.7*8).toBeGreaterThan(.3*9+.7*6)
  verify('A20.02',['Relate business objectives to capabilities, technology development and timing.','Authentication readiness precedes the portal rollout as a dependency.','Plan a time-bounded pilot with measurable success criteria and a decision gate.','Prototype passes the agreed throughput and reliability tests.','Reassess dependencies, transition options, costs and priorities; update milestones and communicate changes.'])
 })
})
