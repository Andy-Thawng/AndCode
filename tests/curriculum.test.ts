import {describe,it,expect} from 'vitest'
import {catalog,pilotById,previewCounts,releasedCounts} from '../src/content/repository'
import {displayRationale} from '../src/content/feedback'
import {eligible,defaultFilters} from '../src/domain/study'
const correct=(id:string)=>{const q=pilotById(id.split('-Q')[0])!.questions.find(q=>q.id===id)!;return q.options.find(o=>o.id===q.correctOptionId)!.text}
const verify=(lesson:string,answers:(string|number)[])=>answers.forEach((answer,i)=>expect(correct(lesson+'-Q'+String(i+1).padStart(2,'0')),lesson+' Q'+(i+1)).toBe(String(answer)))
describe('Phase 4.1–4.10 content quality checks (author QA, not independent review)',()=>{
 it('covers the intended subjects and all 890 core expansion items without changing released counts',()=>{
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  expect(eligible({...defaultFilters,subject:'A'})).toHaveLength(750)
  expect(eligible({...defaultFilters,subject:'B'})).toHaveLength(250)
  const authored=catalog!.pilots.filter(p=>p.version!=='0.2.0')
  expect(authored).toHaveLength(178)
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

describe('Phase 4.2: answer key and computation checks',()=>{
 it('recomputes signed values and fixed-point bounds',()=>{
  const signed=(s:string)=>parseInt(s,2)-(s[0]==='1'?2**s.length:0)
  const encode=(n:number,b:number)=>(n+2**b).toString(2)
  expect(signed('111010')/4).toBe(-1.5)
  verify('A01.02',['−'+Math.abs(signed('10110')),encode(-13,6),'−'+2**6+' to '+(2**6-1),parseInt('00110110',2)/16,'30.75 + 1.25'])
  expect([30.75+1.25,-30.5-1.5,-31.75+0.25,30.5+1.25].filter(x=>x>127/4||x< -128/4)).toEqual([32])
 })
 it('recomputes CPU execution and cache questions',()=>{
  const r=[4,9];r[1]+=r[0]
  let pc=8,v=3;pc++;v-=3;pc++;if(v===0)pc=20;pc++;v+=2
  verify('A03.01',['Arithmetic logic unit','Fetch → decode → execute','PC=31, R1='+r[0]+', R2='+r[1],48,'R='+v+', PC='+pc])
  verify('A03.03',['SSD','Temporal locality','Read successive elements of a contiguous array',4+0.2*50+' ns',0.75*5+0.25*85+' ns'])
  expect(3+0.05*80).toBe(7)
 })
 it('checks OS concepts and transmission calculations',()=>{
  verify('A05.01',['Kernel','Two processes executing the same program','System call','CPU scheduling','Kernel-mediated file access and process memory protection'])
  verify('A10.04',[7*8+' Mbit',24*8/12+' s',40*0.8+' Mbit/s',600/200000*1000+' ms',(1*8/(20*0.5)*1000+4)+' ms'])
 })
 it('checks business classifications and accounting calculations',()=>{
  verify('A19.01',['An experienced in-house development team','Weakness','Economic','Differentiation focus','Improve process efficiency and pursue broad cost leadership'])
  const fmt=(n:number)=>n.toLocaleString('en-US')
  verify('A22.05',['Unpaid supplier invoices',fmt(145000-87000),fmt(48000-31500),'Statement of financial position',fmt(8000-5000)])
 })
 it('checks boundary conditions against the specification',()=>{
  const wanted=(x:number)=>x>=3&&x<=9,actual=(x:number)=>x>=3&&x<9
  expect([2,3,8,9].filter(x=>wanted(x)!==actual(x))).toEqual([9])
  const faulty=(a:number[])=>a.slice(0,Math.max(0,a.length-1)).filter(x=>x===0).length
  expect([[],[0],[4],[0,5],[2,0,3]].filter(a=>faulty(a)!==a.filter(x=>x===0).length)).toEqual([[0]])
  verify('B01.04',[5,9,'An empty array','9, 10, 11, 19, 20, 21','[0] → expected 1'])
 })
 it('recomputes nested loops, immutability assumptions and array updates',()=>{
  let n=0,k=0,c=0,s=0
  for(let i=1;i<=3;i++)for(let j=2;j<=5;j++)n++
  for(let i=1;i<=4;i++)for(let j=i;j<=4;j++)k++
  for(let i=1;i<=3;i++)for(let j=1;j<=i;j++)if((i+j)%2===0){c++;s+=j}
  verify('B02.05',[[1,2,3,4,5].filter(x=>x>2).length,n,k,'Before the for loop, not at X',c+', '+s])
  const a=[4,7,9];a[0]=a[1];a[1]=a[0]+2
  const b=[1,2,3,4];for(let i=1;i<b.length;i++)b[i]+=b[i-1]
  verify('B02.06',[6-1,'['+a.join(', ')+']',[5,1,5,6,5].filter(x=>x===5).length,'for i from 0 to n−1','['+b.join(', ')+']'])
 })
 it('recomputes binary search paths and tests empty, one-element and duplicate inputs',()=>{
  function search(a:number[],target:number){let lo=1,hi=a.length;const mids:number[]=[];while(lo<=hi){const mid=lo+Math.floor((hi-lo)/2);mids.push(mid);if(a[mid-1]===target)return {index:mid,mids};if(a[mid-1]<target)lo=mid+1;else hi=mid-1}return {index:0,mids}}
  expect(search([2,5,8,12,19,23],19)).toEqual({index:5,mids:[3,5]})
  verify('B03.03',['The array is sorted in ascending order',search([2,6,10,13,20,28,31,45],28).mids[1],search([3,8,12,21],20).mids.join(', '),'It repeatedly checks index 1 without progress',[search([],9),search([9],9),search([2,9,9,14],9),search([3,5,8],7)].map(x=>x.index).join(', ')])
 })
 it('checks endpoint protection scenario requirements',()=>{
  verify('B05.03',['Apply its approved security update','Leave the file unopened and report it through the approved channel','Full-disk encryption with protected credentials','Perform approved isolation, notify IT security, and preserve evidence','Approved patching, standard user accounts, EDR, and tested isolated backups'])
 })
})

describe('Phase 4.3 authored answer key and computation checks',()=>{
 it('recomputes counting and probability',()=>{
  const fact=(n:number):number=>n<=1?1:n*fact(n-1)
  const arr=4*3,groups=fact(7)/(fact(3)*fact(4))
  expect(3/8*2/7).toBeCloseTo(3/28)
  expect(6/15).toBeCloseTo(2/5)
  verify('A01.06',[arr,groups,'3/28','2/5',(0*0.2+4*0.5+12*0.3).toFixed(1)])
 })
 it('recomputes availability under the stated model',()=>{
  const pct=(n:number)=>Number((n*100).toFixed(2))+'%'
  const series=(a:number,b:number)=>a*b
  const parallel=(a:number,b:number)=>1-(1-a)*(1-b)
  verify('A04.05',[pct(90/(90+10)),pct((500-15)/500),pct(series(.95,.8)),pct(parallel(.8,.9)),pct(series(parallel(.9,.9),.95))])
 })
 it('independently traces SQL filtering, grouping, order, and missing values',()=>{
  const rows=[[1,15],[2,9],[3,15],[4,20]]
  const ids=rows.filter(x=>x[1]>=15).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(x=>x[0])
  const groups=(items: [string,number][])=>{const m=new Map<string,number>();for(const [key,n] of items)m.set(key,(m.get(key)??0)+n);return [...m].filter(x=>x[1]>=10).map(x=>x.join(', ')).join(' and ')}
  const a=[8,null,4,null],known=a.filter((x):x is number=>x!==null)
  const orders:[string,string,number][]=[['N','open',6],['N','closed',30],['N','open',8],['S','open',7],['S','open',9],['S','closed',50]]
  const totals=new Map<string,number>();for(const [region,status,amount] of orders)if(status==='open')totals.set(region,(totals.get(region)??0)+amount)
  verify('A09.06',['WHERE',ids.join(', '),groups([['X',3],['X',8],['Y',4],['Y',2]]),[a.length,known.length,known.reduce((x,y)=>x+y)/known.length].join(', '),[...totals].filter(x=>x[1]>=15).map(x=>x.join(', ')).join(' and ')])
 })
 it('recomputes CIDR host counts and aligned subnet boundaries',()=>{
  const mask=(p:number)=>Array.from({length:4},(_,i)=>Math.max(0,Math.min(8,p-8*i))).map(n=>256-2**(8-n)).join('.')
  const size=(p:number)=>2**(32-p),net=(last:number,p:number)=>Math.floor(last/size(p))*size(p)
  const prefix=Array.from({length:31},(_,i)=>30-i).find(p=>size(p)-2>=63)
  verify('A10.06',[mask(26),size(28)-2,'192.168.12.'+net(118,26),'10.5.1.'+(net(197,27)+size(27)-1),'/'+prefix])
  expect(net(143,28)).toBe(128)
 })
 it('checks identity, access models, least privilege and test-design criteria',()=>{
  verify('A11.04',['Authorization','Password and registered hardware security key','An identity or name to a public key',{Reader:'Role-based access control'}.Reader,'Remove Payroll rights, assign Support rights and verify effective access'])
  const bounds=[20-1,20,20+1,40-1,40,40+1]
  const outcomes=['T','F'].flatMap(a=>['T','F'].map(b=>a+b))
  const covered=new Set(['first T','second T','first T','second F'])
  expect(covered.size/4).toBe(.75)
  verify('A12.06',['Equivalence partitioning',bounds.join(', '),outcomes.join(', '),18/24*100+'%','75%; first false, second true'])
 })
 it('checks incident response and independently recomputes cost-volume-profit',()=>{
  verify('A15.03',['Restore agreed service operation promptly','Service request','P2','Investigate the cause, document the workaround and plan correction','Restore via failover, verify and communicate service, then investigate and test an approved fix'])
  const fmt=(n:number)=>n.toLocaleString('en-US')
  verify('A22.06',[40-26,1800/(35-20),fmt(2000/(50-30)*50),300*(25-15)-2500,Math.ceil((1000+261)/(18-11))])
  expect(180*7-1000).toBeLessThan(261)
 })
 it('traces two-dimensional indexing, mutations, columns, jagged rows and parity',()=>{
  const a=[[2,5],[7,4]];a[0][1]=a[1][0];a[1][1]=a[0][1]+1
  const b=[[1,4,8],[2,5,3]],columns=b[0].map((_,c)=>b.reduce((n,row)=>n+row[c],0))
  const c=[[6,1],[],[4,9,2]]
  let sum=0;[[2,1,5],[4,3,6]].forEach((row,r)=>row.forEach((x,col)=>{if((r+1+col+1)%2===0)sum+=x}))
  const show=(v:number[][])=>'['+v.map(row=>'['+row.join(', ')+']').join(', ')+']'
  verify('B02.07',['a[3][2]',show(a),'['+columns.join(', ')+']',c.flat().filter(x=>x>=4).length,sum])
 })
 it('replays selection, bubble and insertion steps',()=>{
  const selection=(a:number[],passes:number)=>{for(let i=0;i<passes;i++){let k=i;for(let j=i+1;j<a.length;j++)if(a[j]<a[k])k=j;[a[i],a[k]]=[a[k],a[i]]}return a}
  const bubble=(a:number[])=>{for(let j=0;j<a.length-1;j++)if(a[j]>a[j+1])[a[j],a[j+1]]=[a[j+1],a[j]];return a}
  const insertion=(a:number[],i:number)=>{const v=a[i];let j=i-1;while(j>=0&&a[j]>v){a[j+1]=a[j];j--}a[j+1]=v;return a}
  const fmt=(a:number[])=>'['+a.join(', ')+']'
  verify('B03.04',['Select minimum of unsorted region and exchange into its first position',fmt(selection([9,4,7,2,6],1)),fmt(bubble([5,1,4,3])),fmt(insertion([2,6,9,4,8],3)),fmt(selection([8,3,5,2],2))])
 })
 it('replays LIFO and bracket matching, preserving postfix operand order',()=>{
  const a=[5,8],x=a.pop(),b=[2,6,4],peek=b.at(-1),p=b.pop();b.push(9)
  function balanced(s:string){const stack:string[]=[],pairs:Record<string,string>={')':'(',']':'[','}':'{'};for(const ch of s){if('([{'.includes(ch))stack.push(ch);else if(stack.pop()!==pairs[ch])return false}return stack.length===0}
  const postfix=[12,4],right=postfix.pop()!,left=postfix.pop()!;postfix.push(left/right,5);const rhs=postfix.pop()!,lhs=postfix.pop()!
  const accepted=['([{}])','([)]','(()','())',']['].filter(balanced)
  expect(accepted).toHaveLength(1)
  verify('B03.06',[x!,peek+', '+p+'; ['+b.join(', ')+']','Reject or otherwise explicitly handle overflow',lhs+rhs,accepted[0]])
 })
 it('computes disaster-recovery timing and verifies the plan constraints',()=>{
  const loss=9*60-(8*60+40),duration=9*60+35-9*60
  expect(loss<=30).toBe(true);expect(duration<=30).toBe(false)
  const plans=[{name:'P',loss:25,time:55,copy:true},{name:'Q',loss:20,time:70,copy:true},{name:'R',loss:45,time:40,copy:true},{name:'S',loss:15,time:50,copy:false}].filter(p=>p.loss<=30&&p.time<=60&&p.copy)
  expect(plans).toHaveLength(1)
  verify('B05.06',['RPO of 15 minutes','RPO met; RTO missed','Sunday full and Wednesday differential','Full → I1 → I2 → I3','Plan '+plans[0].name])
 })
})
