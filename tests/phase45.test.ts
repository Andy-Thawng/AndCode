import {describe,it,expect} from 'vitest'
import {baseCatalog,catalog,pilotById,previewCounts,releasedCounts} from '../src/content/repository'
import raw from '../src/content/catalog.json'
import original from './fixtures/phase44-pilots.json'
import {readFileSync,readdirSync} from 'node:fs'
function verify(id:string,answers:(string|number)[]){
 const p=pilotById(id)!
 expect(p.questions).toHaveLength(5)
 p.questions.forEach((q,i)=>expect(q.options.find(x=>x.id===q.correctOptionId)?.text,q.id).toBe(String(answers[i])))
}
describe('Phase 4.5 author checks',()=>{
 it('preserves every previous snapshot and complete static pack; covers the expanded target exactly',()=>{
  expect(raw.pilots.slice(0,56)).toEqual(original)
  expect(baseCatalog!.pilots.slice(0,56)).toEqual(original)
  const dir='src/content/generated/'
  const shards=readdirSync(dir).filter(x=>/^pack-\d{3}\.json$/.test(x)).sort()
  expect(shards).toHaveLength(23)
  const records=shards.map(x=>JSON.parse(readFileSync(dir+x,'utf8')))
  expect(records.slice(0,7).flat()).toEqual(original)
  expect(records.flat()).toEqual(raw.pilots)
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  const moduleTrack=new Map(raw.modules.map(m=>[m.id,m.track]))
  expect(['technology','management','strategy','applied'].map(t=>raw.pilots.filter(p=>moduleTrack.get(p.id.split('.')[0])===t).length)).toEqual([91,15,32,43])
  expect(raw.pilots.slice(56,76).every(p=>p.objectives.length===3&&p.sections.length===4&&p.guided.hints.length===2&&p.questions.length===5)).toBe(true)
 })
 it('checks floating point and cache arithmetic, rounding and replacement',()=>{
  verify('A01.03',[parseInt('1101',2),130-127,'A finite result exceeds the format’s maximum finite magnitude.','1.10₂','Cancellation after operand rounding'])
  expect(Math.fround(1.625)*8).toBe(13)
  const scaled=1.375*4, rounded=scaled%1===0.5?Math.floor(scaled)+(Math.floor(scaled)%2):Math.round(scaled)
  expect(rounded/4).toBe(1.5)
  const direct=(b:number[])=>{const lines:Record<number,number>={};let hits=0;for(const n of b){const slot=n%2;if(lines[slot]===n)hits++;lines[slot]=n}return hits}
  const lru:string[]=[], hits:number[]=[]
  ;['A','B','A','C','B'].forEach((k,i)=>{const j=lru.indexOf(k);if(j>=0){hits.push(i+1);lru.splice(j,1)}lru.push(k);if(lru.length>2)lru.shift()})
  expect(hits).toEqual([3])
  verify('A03.04',['Temporal',(1-32/400)*100+'%',4+.1*80+' ns',direct([1,3,3,0,1]),'Only the third request (A)'])
 })
 it('checks virtualization models and concurrency reasoning',()=>{
  verify('A04.02',['Container','IaaS','SaaS','Automatically adding and removing instances as demand changes','PaaS; team controls app permissions'])
  const original=8;let x=original;const t1=x+2,t2=x+2;x=t1;x=t2
  verify('A05.03',['Correctness changes with timing of shared-state access',x,'Circular wait','All tasks acquire locks in increasing lock-number order','Increment race prevented; separate resource deadlock remains'])
 })
 it('checks relationships and transactions',()=>{
  verify('A09.03',['Unique and non-null','Employee.DepartmentID','(StudentID, CourseID)','CustomerID=11','UNIQUE on Locker.PersonID'])
  expect([10,12].includes(11)).toBe(false)
  let q=15;const r1=q-1,r2=q-1;q=r1;q=r2
  verify('A09.09',['Atomicity','Dirty read','Nonrepeatable read',q,'Retry the full transaction with fresh reads under the application’s retry policy'])
 })
 it('recalculates longest prefix and checks cryptographic guarantees',()=>{
  const ip=(s:string)=>s.split('.').reduce((n,k)=>n*256+Number(k),0)
  const hop=(s:string,t:[string,number,string][])=>t.filter(([a,p])=>Math.floor(ip(a)/2**(32-p))===Math.floor(ip(s)/2**(32-p))).sort((a,b)=>b[1]-a[1])[0][2]
  const a:[string,number,string][]=[['192.168.0.0',16,'P'],['192.168.4.0',24,'Q'],['0.0.0.0',0,'R']]
  const b:[string,number,string][]=[['10.8.0.0',16,'A'],['10.8.32.0',19,'B'],['10.8.48.0',20,'C'],['0.0.0.0',0,'D']]
  verify('A10.07',['Destination MAC address',hop('192.168.4.37',a),'A layer-3 router with suitable routes and policy','To distinguish return-flow mappings',[hop('10.8.55.9',b),hop('10.8.71.9',b)].join(', ')])
  verify('A11.06',['Fixed length for a chosen algorithm','HMAC','Alice’s trusted public key','Confidentiality','The match alone cannot establish publisher authenticity'])
 })
 it('checks requirements and WBS scope',()=>{
  verify('A12.01',['A member can cancel their own reservation.','95% of 1,000 test searches finish within 2 seconds at 50 concurrent users.','Clarify conflicting needs and constraints with relevant stakeholders.','Requirements to related design and verification artifacts','Assess effects on inventory rules, workflows and tests, then approve or reject the change.'])
  verify('A14.02',['Decompose defined project scope into manageable work',6+14+10+' staff-hours','Complete scope without double counting','Document and evaluate the change, then obtain the required decision.',160+24-10+' staff-hours'])
 })
 it('recomputes SLA and portfolio classifications',()=>{
  verify('A15.01',['An agreement specifying service commitments and measurement conditions',(100-2)/100*100+'%',Math.round((1-.995)*200)+' hour','Response met; resolution missed',(240-20-11)/(240-20)*100+'%'])
  const classify=(g:number,a:number,b:number)=>g>=10?(a/b>=1?'Star':'Question mark'):(a/b>=1?'Cash cow':'Dog')
  verify('A19.02',['Market penetration','Product development',classify(14,10,40),18/30,classify(4,36,18)+', '+classify(14,10,40).toLowerCase()])
 })
 it('recomputes operations research and queue units',()=>{
  const best=[[0,0],[2,0],[1,3],[0,4]].sort((a,b)=>4*b[0]+3*b[1]-4*a[0]-3*a[1])[0]
  verify('A22.02',['(4,2)','('+best.join(',')+')','About '+Math.round(Math.sqrt(2*800*10/4))+' units',15*4+10+' units',30*6/60])
  expect(4+2).toBeGreaterThan(5)
 })
 it('replays trace tables and debugger counterexamples',()=>{
  let a=9,b=2;a-=b;b=a+b
  let s=1;for(let i=1;i<=3;i++)s*=2
  let odd=0;for(let i=1;i<=5;i++)if(i%2===1)odd+=i
  const out=[];let x=10;while(x>3){x-=3;out.push(x)}
  let u=1,v=2;for(let i=1;i<=3;i++)[u,v]=[v,u+v]
  verify('B01.02',['('+a+','+b+')',s,odd,out.join(', '),'('+u+','+v+')'])
  expect([3,6,8].reduce((a,b)=>a+b,0)).toBe(17)
  expect([8,3,8,1].findIndex(x=>x===8)+1).toBe(1)
  verify('B01.05',['Change upper bound to n','Use A[i] > 0','i never changes','s ← s+A[i]','Set r ← i and immediately exit the loop on equality.'])
 })
 it('recomputes merge, partition and counting',()=>{
  const merge=<T,>(a:T[],b:T[],key:(x:T)=>number)=>{const r:T[]=[];while(a.length&&b.length)r.push(key(a[0])<=key(b[0])?a.shift()!:b.shift()!);return r.concat(a,b)}
  const records:[number,string][] = merge([[3,'A'],[5,'B']],[[3,'C'],[4,'D']],x=>x[0])
  const z=[7,1,4,9,4,2], sorted=[...z.filter(x=>x<4),...z.filter(x=>x===4),...z.filter(x=>x>4)]
  const freq=[0,0,0,0];for(const k of [2,0,2,3,1,0])freq[k]++
  const emitted=freq.flatMap((n,i)=>Array(n).fill(i))
  verify('B03.05',[JSON.stringify(merge([2,8],[1,5,9],x=>x)),records.map(x=>x[1]).join(','),JSON.stringify(sorted),'O(n log n)',JSON.stringify(freq)+'; '+JSON.stringify(emitted)])
 })
 it('replays linked reference changes',()=>{
  type N={name:string,next:N|null}
  const chain=(...labels:string[])=>{const nodes=labels.map(name=>({name,next:null} as N));nodes.forEach((p,i)=>p.next=nodes[i+1]??null);return nodes}
  const sequence=(head:N|null)=>{const n:string[]=[];while(head){n.push(head.name);head=head.next}return n.join(',')}
  const [A,B,C,D]=chain('A','B','C','D');let head=A;const p=head.next!,q=p.next!;p.next=q.next;q.next=head;head=q
  const [d,e]=chain('D','E','F','G');e.next=e.next!.next
  verify('B03.08',[B.name,'N.next ← P.next; P.next ← N',sequence(d),'head ← head.next',sequence(head)])
 })
 it('replays graph traversals and predecessor selection',()=>{
  const graph:Record<string,string[]>={A:['B','C'],B:['D'],C:['E'],D:['E'],E:[]}
  const bfs=(g:Record<string,string[]>,root:string)=>{const seen=new Set([root]),pred=new Map<string,string>(),queue=[root],out:string[]=[];while(queue.length){const v=queue.shift()!;out.push(v);for(const w of g[v])if(!seen.has(w)){seen.add(w);pred.set(w,v);queue.push(w)}}return {out,pred}}
  const out:string[]=[],seen=new Set<string>();function dfs(v:string){seen.add(v);out.push(v);for(const w of graph[v])if(!seen.has(w))dfs(w)}dfs('A')
  const g={A:['B','C'],B:['A','D'],C:['A','E'],D:['B','F'],E:['C','F'],F:['D','E']},p=bfs(g,'A').pred,route=['F']
  while(route[0]!=='A')route.unshift(p.get(route[0])!)
  verify('B03.10',['FIFO queue',bfs(graph,'A').out.join(','),out.join(','),'S→X→T, cost '+(3+4),route.join('→')])
 })
 it('replays integer algorithms and verifies logging scenarios',()=>{
  const gcd=(a:number,b:number)=>{while(b)[a,b]=[b,a%b];return a}
  let n=246,s=0;while(n>0){s+=n%10;n=Math.floor(n/10)}
  verify('B04.02',[[Math.floor(47/6),47%6].join(','),'(24,'+54%24+')',gcd(96,36),s,18/gcd(18,30)*30])
  verify('B05.05',['Authenticated actor identifier','Separation of duties','Forward logs to restricted storage under independent review','Independent review of access-change alerts','Plan A'])
 })
})
