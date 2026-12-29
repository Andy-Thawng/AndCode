import {describe,it,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import {baseCatalog,catalog,pilotById,previewCounts,releasedCounts} from '../src/content/repository'
import raw from '../src/content/catalog.json'
import prior from './fixtures/phase46-pilots.json'
import priorPlan from './fixtures/phase46-plan.json'
function verify(id:string,answers:(number|string)[]){
 const p=pilotById(id)!
 expect(p.questions).toHaveLength(answers.length)
 p.questions.forEach((q,i)=>expect(q.options.find(o=>o.id===q.correctOptionId)?.text,q.id).toBe(String(answers[i])))
}
describe('Phase 4.7 content author QA (not independent review)',()=>{
 it('preserves all prior curriculum and reaches all 28 modules and every Subject B topic',()=>{
  expect(raw.pilots.slice(0,96)).toEqual(prior)
  expect(baseCatalog!.pilots.slice(0,96)).toEqual(prior)
  expect(raw.modules).toEqual(priorPlan.modules)
  expect(raw.sources.slice(0,priorPlan.sources.length)).toEqual(priorPlan.sources)
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  const b=raw.modules.filter(m=>m.subject==='B').flatMap(m=>m.lessons.map(l=>l.id)).sort()
  expect(raw.pilots.filter(p=>p.id.startsWith('B')).map(p=>p.id).sort()).toEqual(b)
  expect(new Set(raw.pilots.map(p=>p.id.split('.')[0])).size).toBe(28)
  const newItems=raw.pilots.slice(96,116).flatMap(p=>p.questions)
  expect(newItems).toHaveLength(100)
  for(const suffix of ['-A','-B','-C','-D'])expect(newItems.filter(q=>q.correctOptionId.endsWith(suffix))).toHaveLength(25)
  for(const [d,n] of [['F',20],['I',60],['I/stretch',20]])expect(newItems.filter(q=>q.difficulty===d)).toHaveLength(n)
  const dir='src/content/generated/'
  const names=readdirSync(dir).filter(x=>/^pack-\d{3}\.json$/.test(x)).sort()
  expect(names).toHaveLength(23)
  const packs=names.map(n=>JSON.parse(readFileSync(dir+n,'utf8')))
  expect(packs.slice(0,12).flat()).toEqual(prior)
  expect(packs.flat()).toEqual(raw.pilots)
 })
 it('checks IT alignment and innovation calculations',()=>{
  verify('A17.01',['Reduce average order completion time','Real-time stock visibility and reorder alerts','Late deliveries divided by total orders',(12-9)/12*100+'%','Investigate workflow adoption and bottlenecks; review the wait-time KPI'])
  verify('A20.01',['Research','Development','Implemented process innovation','Investigate, improve and retest before scale-up','Y: '+45000/15000+' years versus X: '+70000/20000+' years'])
 })
 it('checks generalized intellectual-property scenarios',()=>{
  verify('A23.01',['Trademark','An original software manual','Use is authorized within the granted terms','Limit access and document confidentiality obligations','Check both sets of terms and replace or license the image as needed'])
 })
 it('computes information and parity and checks translation stages',()=>{
  const parity=(s:string)=>[...s].filter(x=>x==='1').length%2
  expect(parity('1101010')).toBe(0)
  expect(parity('0001010')).toBe(0)
  verify('A01.08',['Lossless compression',-Math.log2(1/16),-Math.log2(1/8),parity('1101010'),'The resulting parity stays even'])
  verify('A02.06',['Assembler','Object file','Linker','A possible logic defect','Rebuild compatible source and dependencies for the new target, or use a supported runtime/emulation approach'])
 })
 it('recomputes storage, throughput, utilization and bottleneck models',()=>{
  verify('A03.06',['HDD',900/180+' s',2e9/1e9+' GB',400*5/1000+' s',1200/Math.min(240,100,150)+.5+' s'])
  expect(Math.min(20,18,25)).toBe(18)
  verify('A04.04',['Throughput',45/60*100+'%',(840/(3*60)).toFixed(2),'Increase the 15 jobs/s stage to 18',5*1.8])
 })
 it('evaluates set projection, product, difference and join cardinalities',()=>{
  const projected=new Set([[1,'Open'],[2,'Closed'],[3,'Open']].map(r=>r[1])).size
  const r=['a','b','c','d'],s=new Set(['b','d','e'])
  const a=['x','y','x'],b=['x','x','z']
  verify('A09.05',['Selection',projected,7*4,'{'+r.filter(x=>!s.has(x)).join(',')+'}',a.flatMap(x=>b.filter(y=>y===x)).length])
 })
 it('checks network services and defense mappings',()=>{
  verify('A10.09',['DHCP','DNS','IMAP','Protect data in transit and authenticate the endpoint under trust validation','Inspect DNS configuration and the relevant records'])
  verify('A11.07',['Firewall','IDS','Separate guest network and enforce restrictive inter-segment rules','Compromised endpoints and excessive privileges can still create risk','Follow response procedures to isolate the affected endpoint, preserve evidence and investigate'])
 })
 it('recomputes resource estimates and tests control classifications',()=>{
  verify('A14.04',['Person-day',36/3+' workdays',8*(.75+.50)+' hours',Math.ceil(51/12),3+30/5+' workdays'])
  verify('A16.03',['Require authorized approval before payment','Reconcile recorded cash with bank statements','Reject orders with missing required customer IDs','Requester and approver are different authorized people','Exception report, authorized correction, then validated allowed codes'])
 })
 it('executes equivalent safe local traces for nested calls and shared array mutation',()=>{
  const f=(n:number)=>n*n-1,step=(n:number)=>n>3?n-3:n*2
  let x=2;for(let i=0;i<3;i++)x=step(x)
  const a=[3,2,5],change=(k:number)=>a[k]+=a[0]
  const p=change(0),q=change(2)
  verify('B01.06',[f(f(3)-5),x,'(5,'+(2*5+2*(5-1))+')',[2,5,8,4].reduce((s,n)=>s+(n>4?n-4:1),0),'('+p+','+q+','+JSON.stringify(a)+')'])
 })
 it('executes mixed pseudocode traces',()=>{
  const a=[2,7,4];for(let i=0;i<2;i++)if(a[i]<a[i+1])a[i+1]-=a[i]
  let pairs=0;for(let i=1;i<=4;i++)for(let j=1;j<=i;j++)if((i+j)%2===0)pairs++
  const pick=(x:number,y:number)=>x>=y?x-y:x+y
  verify('B02.10',[[3,6,9][1]+2,[1,2,3,4].filter(i=>(i+1)%2===0).reduce((s,n)=>s+n,0),JSON.stringify(a),pairs,[1,6,2].reduce(pick,4)])
 })
 it('recomputes search costs and mathematical formulas',()=>{
  const fmt=(n:number)=>n.toLocaleString('en-US')
  verify('B03.12',['Queue','Binary search','Stable merge sort with left-first tie handling','Index '+fmt(900+25*10)+'; scan '+fmt(25*70),'Scan without sorting: 800 per cycle versus '+fmt(1500+12)])
  const a=[50,80,90],w=[1,2,2]
  verify('B04.01',[(7+8)/2,'('+2*(6+4)+','+6*4+')','('+Math.floor(23/5)+','+23%5+','+(5*Math.floor(23/5)+23%5)+')',Math.hypot(10-2,9-3),a.reduce((s,v,i)=>s+v*w[i],0)/w.reduce((s,v)=>s+v,0)])
 })
 it('replays BFS and minimax and checks data classification statistics',()=>{
  const children:Record<string,string[]>={R:['A','B'],A:['C','D'],B:['E','F']}
  const queue=['R'],seen:string[]=[];while(queue.length){const n=queue.shift()!;seen.push(n);queue.push(...(children[n]??[]))}
  const min=[Math.min(3,10),Math.min(6,7),Math.min(4,9)]
  const max=[Math.max(2,8,4),Math.max(5,6,1)]
  verify('B04.05',['Hot',seen.join(','),'−'+Math.abs(Math.min(7,-2,5)),['A','B','C'][min.indexOf(Math.max(...min))]+','+Math.max(...min),['P','Q'][max.indexOf(Math.min(...max))]+','+Math.min(...max)])
  const actual=[true,false,true,false,true],pred=[true,true,false,false,true]
  const counts=[0,0,0,0];actual.forEach((a,i)=>counts[a?(pred[i]?0:2):(pred[i]?1:3)]++)
  const points=[[1,4],[5,2],[3,5]],dist=points.map(([x,y])=>(x-3)**2+(y-2)**2)
  verify('B04.07',[JSON.stringify([3,7,9,1].filter(x=>x>=7)),[2,4,8,12].filter(x=>x>4).reduce((s,v)=>s+v,0)/2,'('+counts.join(',')+')','('+9/(9+3)*100+'%,'+9/(9+6)*100+'%)',['A','B','C'][dist.indexOf(Math.min(...dist))]+', distance squared '+Math.min(...dist)])
 })
 it('checks responsibility and integrated cases against explicit constraints',()=>{
  verify('B05.02',['Customer','Customer system owner','Exposure, business impact and applicable severity','Obtain appropriate status evidence and verify affected service state under the agreement','Restrict export permissions, review logging and enforce approved destinations'])
  expect(10*60-(9*60+45)).toBeLessThanOrEqual(20)
  expect(11*60+10-10*60).toBeGreaterThan(60)
  verify('B05.08',['Confidentiality','Individual authorized accounts and protected audit logs','RPO only','Contain unauthorized access, revoke affected sessions as appropriate and preserve relevant evidence','Role-based approval, protected individual audit records and tested restores meeting RTO'])
 })
})
