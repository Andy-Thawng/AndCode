import {describe,it,expect} from 'vitest'
import {catalog,pilotById,previewCounts,releasedCounts} from '../src/content/repository'
import {displayRationale} from '../src/content/feedback'
import {eligible,defaultFilters} from '../src/domain/study'
const correct=(id:string)=>{const q=pilotById(id.split('-Q')[0])!.questions.find(q=>q.id===id)!;return q.options.find(o=>o.id===q.correctOptionId)!.text}
const verify=(lesson:string,answers:(string|number)[])=>answers.forEach((answer,i)=>expect(correct(lesson+'-Q'+String(i+1).padStart(2,'0')),lesson+' Q'+(i+1)).toBe(String(answer)))
describe('Phase 4.1 content quality checks (author QA, not independent review)',()=>{
 it('covers the intended subjects and all 45 new items without changing released counts',()=>{
  expect(previewCounts).toEqual({lessons:12,questions:60})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  expect(eligible({...defaultFilters,subject:'A'})).toHaveLength(35)
  expect(eligible({...defaultFilters,subject:'B'})).toHaveLength(25)
  const authored=catalog!.pilots.filter(p=>p.version==='1.0.0')
  expect(authored).toHaveLength(9)
  const stems=new Set<string>()
  for(const p of catalog!.pilots)for(const q of p.questions){
   const stem=JSON.stringify(q.stem);expect(stems.has(stem),q.id).toBe(false);stems.add(stem)
   expect(q.options.filter(o=>o.id===q.correctOptionId)).toHaveLength(1)
  }
  for(const p of authored){
   expect(p.sections.length).toBeGreaterThanOrEqual(4)
   expect(p.sections.filter(s=>s.title.startsWith('Worked example')).length).toBeGreaterThanOrEqual(2)
   expect(p.guided.hints.length).toBeGreaterThanOrEqual(2)
   expect(p.objectives.every(o=>p.questions.some(q=>q.objectiveIds.includes(o.id)))).toBe(true)
   expect(p.questions.every(q=>q.options.every(o=>o.explanation.length>10))).toBe(true)
   expect(p.questions[0].difficulty).toBe('F')
   expect(p.questions[4].difficulty).toBe('I/stretch')
  }
 })
 it('recomputes number systems, set and Boolean results',()=>{
  const binaryFraction=5+1/4+1/8
  verify('A01.01',[parseInt('10110',2),(19).toString(2),parseInt('1110101',2).toString(16).toUpperCase(),binaryFraction,parseInt('3B',16).toString(8)])
  const intersection=[2,4,6].filter(x=>[1,2,5,6].includes(x))
  const xor=[0,1].flatMap(a=>[0,1].map(b=>a^b)).join(', ')
  verify('A01.05',['{'+intersection.join(',')+'}',xor,32-(18+15-9),'(NOT P) OR (NOT Q)','V AND NOT(L OR M)'])
  for(const p of [false,true])for(const q of [false,true])expect(!(p&&q)).toBe(!p||!q)
  for(const v of [false,true])for(const l of [false,true])for(const m of [false,true])expect(v&&!(l||m)).toBe(v&&!l&&!m)
 })
 it('replays stack and queue operations',()=>{
  const s=[7,4],returns=[s.pop()];s.push(9,2);returns.push(s.pop())
  const stack=['K','L','M'],queue=['K','L','M'];stack.pop();queue.shift();stack.push('N');queue.push('N')
  verify('A02.02',['Stack','Array',returns.join(', '),'Undirected graph',[stack.pop(),queue.shift()].join(', ')])
 })
 it('cross-checks primary and foreign key, cardinality, and junction constraints',()=>{
  verify('A09.02',['StudentID','One-to-many','P3','(MeetingID, EmployeeID)','Require the pair (DoctorID, PatientID) to be unique in Visit'])
  expect(['P1','P2'].includes(correct('A09.02-Q03'))).toBe(false)
 })
 it('cross-checks layer roles and security outcomes',()=>{
  verify('A10.02',['Network','DNS','UDP','Application message → TCP segment → IP packet → Ethernet frame','Destination TCP port'])
  verify('A11.01',['Confidentiality','Availability','Compute its digest and compare it with the trusted expected digest','Create regular backups and test timed restoration','Role-based update permissions and protected audit records'])
 })
 it('recomputes critical paths and float separately',()=>{
  const finish=(tasks:[string,number,string[]][])=>{
   const ends=new Map<string,number>();for(const [id,d,deps] of tasks)ends.set(id,d+Math.max(0,...deps.map(p=>ends.get(p)!)))
   return Math.max(...ends.values())
  }
  const P:[string,number,string[]][]=[['P',3,[]],['Q',7,[]],['R',5,['P']],['S',2,['Q','R']]]
  const tied=(z:number):[string,number,string[]][]=>[['X',4,[]],['Y',6,[]],['Z',z,['X']],['W',3,['Y']],['F',2,['Z','W']]]
  expect(finish(tied(5))).toBe(finish(tied(3)))
  verify('A14.03',['Day '+(5+3),'Day '+Math.max(6,9),finish(P)+' days',(12-9)+' days','Remains '+finish(tied(3))+' days'])
 })
 it('replays selection conditions and boundary partitions',()=>{
  let n=8;if(n>=8)n-=2;else n+=2
  const charge=(usage:number)=>usage>=100?3:usage>=40?2:1
  expect([39,40,99,100].map(charge)).toEqual([1,2,2,3])
  let v=4;if(v<=4)v+=3;if(v>=7)v-=1
  const booking=(people:number,paid:boolean)=>people>=2&&people<=6&&paid
  expect([booking(1,true),booking(2,true),booking(6,true),booking(7,true),booking(3,false)]).toEqual([false,true,true,false,false])
  let a=5,b=2;if(a>b){b=a-b;if(b===3)a+=b}else if(b===2)a=0;if(a>7)b++
  verify('B02.03',[n,'usage ≥ 100; usage ≥ 40',v,'(people ≥ 2) AND (people ≤ 6) AND paid',[a,b].join(', ')])
 })
 it('replays counted and conditional loops with boundary cases',()=>{
  let i=5,c=0;while(i<5){c++;i++}
  const sum=1+[2,3,4,5].reduce((a,b)=>a+b,0)
  let x=12,k=0;do{x-=5;k++}while(x>5)
  const inclusive=(n:number)=>{let total=0;for(let i=1;i<=n;i++)total+=i;return total}
  expect([inclusive(0),inclusive(1),inclusive(5)]).toEqual([0,1,15])
  let j=1,s=0;while(j<=7){s+=j<4?2*j:j;j+=2}
  verify('B02.04',[c,sum,[x,k].join(', '),'i ≤ n; i ← i + 1',[s,j].join(', ')])
 })
 it('checks search first, last, absent, empty and repeat matches',()=>{
  const first=(a:number[],n:number)=>a.findIndex(x=>x===n)+1
  const last=(a:number[],n:number)=>a.lastIndexOf(n)+1
  const count=(a:number[],n:number)=>a.filter(x=>x===n).length
  expect([first([],3),first([2],3),first([3],3),last([9,9],9),count([],9),count([9,9,2],9)]).toEqual([0,0,1,2,0,2])
  verify('B03.02',[first([12,3,8,3],3),last([4,9,1,9,2],9),'i ≤ n; a[i]',first([11,5,13,6,2,8],2),'Remove the return count inside the if block'])
 })
 it('keeps old question keys and displays letter-free reasoning without changing stored snapshots',()=>{
  verify('B02.01',[10,12,'7, 9','temp',12])
  verify('B05.04',['Authorization check','Deny edit; use the request correction workflow or escalate to authorized staff','Separate roles; reject conflicting assignments; verify submitted state at approval time','Revoke operations role and grant the specified help desk role; verify effective permissions','Clerk, Reviewer and Cashier assigned separately; approval and refund actions verify request state; Auditor read-only.'])
  for(const p of catalog!.pilots)for(const q of p.questions){
   expect(displayRationale(q).length).toBeGreaterThan(0)
   if(q.version==='1.0.0')expect(displayRationale(q)).toBe(q.rationale)
   else expect(displayRationale(q)).not.toMatch(/\b[A-E] (?:omits|uses|ignores|grants|violates|protects|confuses|reverses|keeps)\b/)
  }
 })
})
