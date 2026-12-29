import {describe,it,expect} from 'vitest'
import {baseCatalog,catalog,pilotById,previewCounts,releasedCounts} from '../src/content/repository'
import raw from '../src/content/catalog.json'
import original from './fixtures/phase45-pilots.json'
import {readFileSync,readdirSync} from 'node:fs'
const verify=(id:string,answers:(string|number)[])=>{
 const p=pilotById(id)!
 expect(p.questions).toHaveLength(5)
 for(const [i,q] of p.questions.entries())expect(q.options.find(x=>x.id===q.correctOptionId)!.text,q.id).toBe(String(answers[i]))
}
describe('Phase 4.6 author checks (not independent review)',()=>{
 it('preserves all previous snapshots, pack order and curriculum targets',()=>{
  expect(raw.pilots.slice(0,76)).toEqual(original)
  expect(baseCatalog!.pilots.slice(0,76)).toEqual(original)
  const dir='src/content/generated/'
  const names=readdirSync(dir).filter(x=>/^pack-\d{3}\.json$/.test(x)).sort()
  expect(names).toHaveLength(23)
  const packs=names.map(n=>JSON.parse(readFileSync(dir+n,'utf8')))
  expect(packs.slice(0,-1).every(p=>p.length===8)&&packs.at(-1).length===5).toBe(true)
  expect(packs.slice(0,9).flat()).toEqual(original.slice(0,72))
  expect(packs.flat()).toEqual(raw.pilots)
  expect(previewCounts).toEqual({lessons:181,questions:1000})
  expect(releasedCounts).toEqual({lessons:0,questions:0})
  const newItems=raw.pilots.slice(76,96).flatMap(p=>p.questions)
  expect(newItems).toHaveLength(100)
  for(const pos of ['A','B','C','D'])expect(newItems.filter(q=>q.correctOptionId.endsWith('-'+pos))).toHaveLength(25)
  expect(newItems.filter(q=>q.difficulty==='F')).toHaveLength(20)
  expect(newItems.filter(q=>q.difficulty==='I')).toHaveLength(60)
  expect(newItems.filter(q=>q.difficulty==='I/stretch')).toHaveLength(20)
 })
 it('recomputes search cost, sorting stability and paging',()=>{
  type Row=[number,string]
  const records:Row[]=[[4,'A'],[2,'B'],[4,'C'],[2,'D']]
  const order=records.sort((a,b)=>a[0]-b[0]).map(r=>r[1]).join(',')
  const fmt=(n:number)=>n.toLocaleString('en-US')
  verify('A02.03',['Linear search',85,'Merge sort',order,'Sort once + search: '+fmt(2000+500*8)+' vs scan: '+fmt(500*200)])
  const addr=900,sz=256,alloc=2100,pages=Math.ceil(alloc/1024)
  const frames:number[]=[];let faults=0
  for(const v of [2,4,2,6,4,2])if(!frames.includes(v)){faults++;if(frames.length===2)frames.shift();frames.push(v)}
  verify('A05.04',['Frames',[Math.floor(addr/sz),addr%sz].join(','),9*1024+16,pages+' pages; '+(pages*1024-alloc)+' bytes',faults])
 })
 it('recomputes usability and raw image storage',()=>{
  verify('A07.02',['Percentage of users completing it correctly',12/20*100+'%','Provide descriptive error text and another perceivable cue.','Show the previously entered ID and preserve it across steps.','Success rises '+((18-16)/20*100)+' percentage points; median time falls '+((50-40)/50*100)+'%.'])
  verify('A08.01',[2**4,200*100*3,256*128/1024+' KiB','1/4',100*80+256*3])
  expect((400*300)/(800*600)).toBe(.25)
 })
 it('checks DB models and IPv4/IPv6 representation',()=>{
  verify('A09.01',['DBMS','Relational','Key-value','Graph','Evaluate a relational DBMS and confirm constraints, transaction and query needs.'])
  const expand=(s:string)=>{let [left,right]=s.split('::');const a=left?left.split(':'):[],b=right?right.split(':'):[];return a.concat(Array(8-a.length-b.length).fill('0'),b).map(x=>x.padStart(4,'0')).join(':')}
  const priv=(s:string)=>{const [a,b]=s.split('.').map(Number);return a===10||a===172&&b>=16&&b<=31||a===192&&b===168}
  const privateIP=['172.24.8.9','172.32.8.9','192.169.8.9','127.0.0.1'].filter(priv)
  expect(privateIP).toEqual(['172.24.8.9'])
  expect(expand('2001:db8::12')).toBe('2001:0db8:0000:0000:0000:0000:0000:0012')
  verify('A10.05',[8*16,privateIP[0],'2001:db8::12','::1',expand('2001:db8:0:7::a')])
 })
 it('checks threats and testing categories',()=>{
  verify('A11.02',['Vulnerability','Phishing','Worm','Availability','Apply verified updates, restrict access, and test protected backups.'])
  verify('A12.07',['Component testing','Integration testing','Confirmation testing','Run a representative workload and measure response-time distribution.','Check the real interface, confirm the fixed failure, and regress checkout/refund flows.'])
 })
 it('checks iterative delivery and project risk arithmetic',()=>{
  verify('A13.02',['Adding usable integrated capabilities in portions','Product Backlog','Sprint Retrospective','Discuss the evidence and reorder future backlog work as appropriate.','Keep it outside the done Increment until required quality conditions are satisfied.'])
  const fmt=(n:number)=>n.toLocaleString('en-US')
  verify('A14.06',['Project issue',.15*20000,'Avoid',12/240*100+'%','Before '+fmt(.4*10000)+'; after '+fmt(.1*10000+1500)])
 })
 it('checks audit roles and evidence',()=>{
  verify('A16.01',['Evaluate relevant controls and systems against defined criteria with evidence.','A control administrator evaluates only their own operational control as its auditor.','The sampled payment record shows one approval where two are required.','Responsible management and control owners','Disclose the impairment, arrange appropriate independent review, retain evidence.'])
 })
 it('recomputes feasibility, payback and marketing measures',()=>{
  const fmt=(x:number)=>x.toLocaleString('en-US')
  verify('A18.01',['Operational',8000/2000+' years',15000-5000,'Prototype the integration and verify capabilities before committing.','A '+fmt(4*8000-24000)+'; B '+fmt(4*3000-12000)])
  const a=2400/16000*100,b=3000/15000*100
  verify('A19.03',['Segmentation','Targeting','Place',48/600*100+'%',a+'% to '+b+'%, up '+(b-a)+' percentage points'])
 })
 it('checks specification boundaries and expected outputs',()=>{
  const idx=[5,9,9,3].indexOf(Math.max(5,9,9,3))+1
  expect([-1,0,1].filter(x=>x<0)).toHaveLength(1)
  verify('B01.01',['x ≥ 18',idx,'[−1,0,1] → 1; [] → 0',[1,6,3,6].indexOf(4)+1,[2,4,6,4,3,9].filter(n=>n%2===0&&n>3).reduce((a,b)=>a+b,0)])
 })
 it('checks missing statements and replays reversing and adjacent-pair counters',()=>{
  verify('B01.03',['s ← s+A[i]','A[i] ≥ 10','m ← A[i]','A[j] ← temp','n-1'])
  for(let n=1;n<=10;n++){
   const a=Array.from({length:n},(_,i)=>i+1),expected=a.slice().reverse()
   for(let i=0;i<Math.floor(n/2);i++){let j=n-i-1;const temp=a[i];a[i]=a[j];a[j]=temp}
   expect(a).toEqual(expected)
  }
  const a=[2,2,2,1,1];let c=0;for(let i=0;i<a.length-1;i++)if(a[i]===a[i+1])c++
  expect(c).toBe(3)
 })
 it('replays object aliasing and guarded field access',()=>{
  const a={x:3},b=a;b.x=8
  let p={x:4};const q=p;p={x:6}
  let u={k:1};const v=u,w={k:v.k};v.k=5;u=w;u.k=9
  const x:null|{n:number}=null;expect(x!==null&&Boolean((x as {n:number}).n)).toBe(false)
  verify('B02.09',[a.x,'('+[p.x,q.x].join(',')+')','False','p ≠ null AND p.n > 0','('+[v.k,w.k,u.k].join(',')+')'])
 })
 it('replays string overlap, mismatches and mutations',()=>{
  const text='ABABABA',pattern='ABA';let count=0
  for(let i=0;i<=text.length-pattern.length;i++)if(text.slice(i,i+pattern.length)===pattern)count++
  const mismatch=[...'ABCDA'].filter((c,i)=>c!=='AXCYA'[i]).length
  const a=[3,5,7,9];for(let i=1;i<a.length;i++)a[i]-=a[i-1]
  const z=[5,8,2,6];z.push(z.shift()!)
  verify('B03.11',[9-4+1,count,mismatch,JSON.stringify(a),JSON.stringify(z)])
 })
 it('recomputes fixed-width masks and popcount',()=>{
  const b=(s:string)=>parseInt(s,2),bits=(n:number)=>(n&255).toString(2).padStart(8,'0')
  let x=182,count=0;while(x>0){count+=x&1;x>>>=1}
  verify('B04.03',[bits(b('10101010')&b('00111100')),bits(b('00100100')|1),bits(b('11101101')^(1<<3)),(b('10110100')>>>2)&7,count])
 })
 it('recomputes UTF-8 sequences and checks physical controls',()=>{
  const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true})
  const bytes=(n:number)=>enc.encode(String.fromCodePoint(n))
  const hex=(a:Uint8Array)=>Array.from(a,n=>n.toString(16).padStart(2,'0').toUpperCase()).join(' ')
  const cp=(s:string)=>'U+'+s.codePointAt(0)!.toString(16).padStart(4,'0').toUpperCase()
  expect(()=>dec.decode(Uint8Array.of(0xc0,0xaf))).toThrow()
  verify('B04.06',[bytes(0x41).length,[0x42,0xa9,0x6c34].reduce((n,x)=>n+bytes(x).length,0),hex(bytes(0xa3)),cp(dec.decode(Uint8Array.of(0xc2,0xb0))),'Reject as invalid overlong encoding.'])
  verify('B05.01',['Controlled entry requiring verified authorization','Properly sized UPS with a tested shutdown/continuity plan','Reviewed access logs and entry alerts','Protected backups kept at an appropriately separate location and restoration tested.','Plan P'])
 })
})
