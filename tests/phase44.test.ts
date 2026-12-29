import {describe,it,expect} from 'vitest'
import {readFileSync,readdirSync} from 'node:fs'
import revisions from '../src/content/revisions.json'
import {catalog,pilotById,moduleById,plannedLessonById,questionCandidates} from '../src/content/repository'
import {eligible,defaultFilters} from '../src/domain/study'
import raw from '../src/content/catalog.json'
import v19 from './fixtures/phase43-pilots.json'
function verify(id:string,answers:(string|number)[]){
 const p=pilotById(id)!
 expect(p.questions).toHaveLength(answers.length)
 p.questions.forEach((q,i)=>expect(q.options.find(x=>x.id===q.correctOptionId)?.text,q.id).toBe(String(answers[i])))
}
describe('Phase 4.4 packaging and immutable indexing',()=>{
 it('reconstructs exact canonical catalog from bounded generated shards and unchanged complete prior packs',()=>{
  const dir='src/content/generated/'
  const files=readdirSync(dir).filter(s=>/^pack-\d{3}\.json$/.test(s)).sort()
  expect(files).toHaveLength(Math.ceil(raw.pilots.length/8))
  const parts=files.map(f=>{const s=readFileSync(dir+f,'utf8');expect(Buffer.byteLength(s)).toBeLessThan(350000);const rows=JSON.parse(s);expect(rows.length).toBeLessThanOrEqual(8);return rows})
  const {pilots,supplementalQuestions,...meta}=raw
  expect(JSON.parse(readFileSync(dir+'metadata.json','utf8'))).toEqual(meta)
  expect(parts.flat()).toEqual(pilots)
  expect(parts.slice(0,4).flat()).toEqual(v19.slice(0,32))
 })
 it('indexed lookups return same result and order as full scan, including incompatible filters',()=>{
  const updates=new Map(revisions.questionRevisions.map(r=>[r.question.id,r.question]))
  const flat=[...catalog!.pilots.flatMap(p=>p.questions),...catalog!.supplementalQuestions].map(q=>updates.get(q.id)??q)
  expect(questionCandidates('all','all','all')).toEqual(flat)
  for(const m of catalog!.modules){
   expect(moduleById(m.id)).toEqual(m)
   for(const l of m.lessons){
    expect(plannedLessonById(l.id)).toEqual({module:m,lesson:l})
    for(const difficulty of ['all','F','I','I/stretch'] as const){
     const f={...defaultFilters,subject:m.subject,module:m.id,lesson:l.id,difficulty}
     expect(eligible(f)).toEqual(flat.filter(q=>q.lessonId===l.id&&(difficulty==='all'||q.difficulty===difficulty)))
    }
   }
   expect(eligible({...defaultFilters,module:m.id})).toEqual(flat.filter(q=>q.lessonId.startsWith(m.id+'.')))
  }
  expect(eligible({...defaultFilters,subject:'B',lesson:'A01.04'})).toEqual([])
  expect(eligible({...defaultFilters,module:'A02',lesson:'A01.04'})).toEqual([])
  expect(eligible({...defaultFilters,lesson:'missing'})).toEqual([])
 })
})
describe('Phase 4.4 author QA — new answer keys and calculations',()=>{
 it('recomputes arithmetic shifts, BCD and overflow',()=>{
  const binary=(x:number,n:number)=>x.toString(2).padStart(n,'0')
  const x=parseInt('11100',2)+parseInt('00110',2)
  const bcd=(n:number)=>String(n).split('').map(x=>binary(Number(x),4)).join(' ')
  verify('A01.04',[(11+5).toString(2),binary(x&31,5)+'; carry '+(x>>5),binary(52>>>2,8),bcd(83),binary((-16>>3)&255,8)+'; '+binary(240>>>3,8)])
 })
 it('recomputes statistics and approximation interval',()=>{
  const mean=(x:number[])=>x.reduce((a,b)=>a+b)/x.length
  const sorted=[15,2,6,10,4,8].sort((a,b)=>a-b)
  const a=[1,3,5],variance=a.reduce((s,x)=>s+(x-mean(a))**2,0)
  let lo=4,hi=5;for(let i=0;i<2;i++){const mid=(lo+hi)/2;if(mid*mid<20)lo=mid;else hi=mid}
  verify('A01.07',[mean([5,7,8,12]),(sorted[2]+sorted[3])/2,variance+'/'+a.length,'Mean increases, median unchanged','['+lo+', '+hi+']'])
 })
 it('checks algorithm growth and CPU performance',()=>{
  let operations=0;for(let i=1;i<=12;i++)for(let j=1;j<=i;j++)operations++
  verify('A02.04',['O(1)','O(n)',operations,'O(n), O(1)',5*(3*10)**2/(5*10**2)])
  const ratio=(1/2)/(2/3)
  expect(ratio).toBe(.75)
  verify('A03.02',[1/2+' ns',4e6*1.5/3e9*1000+' ms',.8*1+.2*4,4+10-1,'X, with '+ratio*100+'% of Y’s CPU time'])
 })
 it('recomputes RAID capacities and failure model',()=>{
  const cap=(n:number,s:number,parity:number)=>(n-parity)*s
  verify('A04.03',['RAID 0',cap(5,4,1)+' TB',8*2/2+' TB','C and D','RAID 6'])
  expect(cap(6,5,2)).toBeGreaterThanOrEqual(18)
 })
 it('traces scheduling and gate truth tables',()=>{
  const bursts=[2,4,7],wait=[0,bursts[0],bursts[0]+bursts[1]]
  const remaining=[5,3],ready=[0,1],finish=[0,0];let tt=0
  while(ready.length){const i=ready.shift()!,run=Math.min(2,remaining[i]);remaining[i]-=run;tt+=run;if(remaining[i])ready.push(i);else finish[i]=tt}
  verify('A05.02',['Process address space',3,wait.reduce((a,b)=>a+b)+'/'+wait.length,12-3-5,finish.join(', ')])
  const nand=(a:number,b:number)=>1-(a&b),nor=(a:number,b:number)=>1-(a|b)
  for(let a=0;a<=1;a++)for(let b=0;b<=1;b++)expect(nand(nand(a,b),nand(a,b))).toBe(a&b)
  verify('A06.01',[1^1,'NOR',nor(nand(1,1),0),[1^1,1&1].join(', '),'A AND B'])
 })
 it('checks relational anomaly/dependency reasoning and join queries',()=>{
  verify('A09.04',['1NF violation in the stated atomic-value model','Update anomaly','B→C','Customer(CustomerID,RegionID), Region(RegionID,RegionName)','Order(OrderID,OrderDate), Item(ItemID,ItemName), Line(OrderID,ItemID,Qty)'])
  const matches=[1,2,3].flatMap(k=>[1,1,3].filter(x=>x===k))
  const values=[6,10,14],avg=values.reduce((a,b)=>a+b)/values.length
  const scores=[[1,20],[1,40],[2,15],[3,60]],totals=new Map<number,number>()
  scores.forEach(([id,x])=>totals.set(id,(totals.get(id)??0)+x))
  const mean=scores.reduce((a,x)=>a+x[1],0)/scores.length
  verify('A09.07',['LEFT JOIN',matches.length,'Customers with no matching orders',values.map((x,i)=>[i+1,x]).filter(x=>x[1]>avg).map(x=>x[0]).join(', '),[...totals].filter(x=>x[1]>mean).map(x=>x[0]).join(', ')])
 })
 it('checks transport and cryptographic controls',()=>{
  verify('A10.08',['TCP','The stream may be read in different-sized pieces','Source and destination IP addresses and ports','The application must tolerate missing or reordered samples','TCP with properly validated TLS and application framing'])
  verify('A11.05',['Symmetric encryption','Mina’s verified public encryption key','Publisher’s trusted public verification key','Efficient protection with a shared session secret','Validate server identity and public key through a trusted mechanism'])
 })
 it('computes earned value and verifies enterprise workflows',()=>{
  expect(90-105).toBe(-15);expect(300-250).toBe(50);expect(300-330).toBe(-30)
  verify('A14.05',['Earned value (EV)','−'+Math.abs(90-105),'−'+Math.abs(100-120)+'; behind planned progress',[72/60,72/80].join(', '),'Ahead of planned earned progress, unfavorable cost performance'])
  verify('A21.01',['ERP','CRM','SCM','To link transactions consistently to the same master data record','Integrated ERP workflows with configured document links and tested accounting/stock rules'])
 })
 it('recomputes arithmetic expressions and function call returns',()=>{
  let x=19,y=x%5;x=Math.floor(x/5);y+=x
  const a=Math.floor(26/7),b=26%7,m=a*2+b
  verify('B02.02',[23%6,8+Math.floor(15/4)*2,String((7>4&&3===2)||5<8),[x,y].join(', '),m+', '+(m>=10&&b<6)])
  const combine=(x:number,y:number)=>(x+y)*2
  const first=combine(3,2)
  verify('B02.08',[7+1,[6,6*2].join(', '),0,(4+2)*3,[3,first,combine(first,3)].join(', ')])
 })
 it('traces recursive calls and queues',()=>{
  const f=(n:number):number=>n<=1?n:f(n-1)+f(n-2)
  const g=(n:number):number=>n===0?1:1+g(n-2)
  verify('B03.01',['Return without another recursive call',2**4,g(6),[3,8,2,6].slice(0,3).reduce((a,b)=>a+b),f(5)])
  const fifo=[4,9],removed=fifo.shift(),q=[5,7,2],peek=q[0],pop=q.shift();q.push(6)
  const priority=[{v:'A',p:2},{v:'B',p:1},{v:'C',p:1}]
  const deq=()=>priority.sort((a,b)=>a.p-b.p).shift()!.v
  const first=deq();priority.push({v:'D',p:0})
  verify('B03.07',[removed!,peek+', '+pop+'; ['+q.join(', ')+']',(4+1)%5,'Full',[first,deq(),deq(),deq()].join(', ')])
 })
 it('replays tree traversals and data summaries',()=>{
  type Tree={v:string,l?:Tree,r?:Tree}
  const t=(v:string,l?:Tree,r?:Tree):Tree=>({v,l,r})
  const pre=(x?:Tree):string[]=>x?[x.v,...pre(x.l),...pre(x.r)]:[]
  const post=(x?:Tree):string[]=>x?[...post(x.l),...post(x.r),x.v]:[]
  const inorder=(x?:Tree):string[]=>x?[...inorder(x.l),x.v,...inorder(x.r)]:[]
  const tree=t('8',t('3',undefined,t('6')),t('14',t('10'))),pending=[tree],bfs=[]
  while(pending.length){const n=pending.shift()!;bfs.push(n.v);if(n.l)pending.push(n.l);if(n.r)pending.push(n.r)}
  verify('B03.09',['A node with no children',pre(t('A',t('B',t('D'),t('E')),t('C'))).join(', '),post(t('A',t('B'),t('C',t('D')))).join(', '),'10, 18, 12',inorder(tree).join(', ')+'; '+bfs.join(', ')])
  const s=[3,8,4,12,6].filter(x=>x>4)
  const meanEven=(a:number[])=>{const v=a.filter(x=>x%2===0);return v.length?v.reduce((a,b)=>a+b)/v.length:'NA'}
  verify('B04.04',[[2,8,5].reduce((a,b)=>a+b),s.reduce((a,b)=>a+b)+'/'+s.length,[-6,-3,-9].reduce((a,b)=>Math.max(a,b),0),1+[72,99,85,72,60].filter(x=>x>72).length,[meanEven([]),meanEven([3,5]),meanEven([2,6,9])].join(', ')])
 })
 it('checks secure-transfer policy evaluation',()=>{
  const plans=[['P',true,true,true,true],['Q',true,true,false,true],['R',false,true,true,true],['S',true,false,true,true]].filter(x=>x.slice(1).every(Boolean))
  verify('B05.07',['Properly configured TLS encryption','Stop the transfer and verify the destination through approved support','Digital signature checked with trusted publisher verification key','At-rest confidentiality and authorization','Plan '+plans[0][0]])
  expect(plans).toHaveLength(1)
 })
})
