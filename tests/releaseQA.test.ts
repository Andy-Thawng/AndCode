import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {catalog,questionCandidates,revisedQuestionIds} from '../src/content/repository'
import {eligible,defaultFilters,results,metrics,sessionSchema,type PracticeSession} from '../src/domain/study'
import {dayKey} from '../src/domain/preferences'
import {analytics} from '../src/domain/analytics'
import {reviewStats} from '../src/domain/review'
import {timedPlans} from '../src/domain/examPlan'
import {matchesBlueprint} from '../src/domain/assessment'
import {AndCodeDB,openProfile} from '../src/storage/database'
import {startPractice,act,listSessions} from '../src/storage/studyRepository'
import {startExam,actExam,remainingSeconds} from '../src/storage/examRepository'

const bank=[...questionCandidates('all','all','all')]
const when=Date.parse('2026-12-30T04:00:00Z')
const date=new Date(when).toISOString()
const sorted=(xs:readonly {id:string}[])=>xs.map(q=>q.id).sort()
const compare=(actual:unknown,expected:unknown,id:string)=>expect(actual,id).toEqual(expected)

describe('Phase 6.1 complete question-bank and filter QA',()=>{
 it('checks indexed filter parity with a direct bank scan at every module, lesson and difficulty, including revised-only and contradictory filters',()=>{
  expect(bank).toHaveLength(1000)
  const levels=['all','F','I','A','I/stretch'] as const
  for(const m of catalog!.modules){
   for(const lesson of ['all',...m.lessons.map(l=>l.id)]){
    for(const difficulty of levels){
     for(const revisedOnly of [false,true]){
      const f={...defaultFilters,subject:m.subject,module:m.id,lesson,difficulty}
      const want=bank.filter(q=>q.lessonId.startsWith(m.id+'.')&&(lesson==='all'||q.lessonId===lesson)&&(difficulty==='all'||q.difficulty===difficulty)&&(!revisedOnly||revisedQuestionIds.has(q.id)))
      compare(sorted(eligible(f,revisedOnly)),sorted(want),JSON.stringify({f,revisedOnly}))
     }
    }
   }
   expect(eligible({...defaultFilters,subject:m.subject==='A'?'B':'A',module:m.id})).toEqual([])
  }
  for(const subject of ['all','A','B'] as const)for(const difficulty of levels){
   const f={...defaultFilters,subject,difficulty}
   compare(sorted(eligible(f)),sorted(bank.filter(q=>(subject==='all'||q.lessonId[0]===subject)&&(difficulty==='all'||q.difficulty===difficulty))),JSON.stringify(f))
  }
  expect(eligible({...defaultFilters,lesson:'missing'})).toEqual([])
  expect(eligible({...defaultFilters,module:'missing'})).toEqual([])
 })
 it('verifies every authored option against the frozen answer key and rejects an inverted correctness flag',()=>{
  const profileId=crypto.randomUUID(),id=crypto.randomUUID()
  let checked=0
  for(const q of bank){
   // Reverse choice order to exercise ID-based scoring instead of original positions.
   const optionOrder=q.options.map(o=>o.id).reverse()
   for(const o of q.options){
    const correct=o.id===q.correctOptionId
    const row={id,profileId,kind:'practice',status:'completed',classification:'pilot',revision:3,startedAt:date,updatedAt:date,endedAt:date,filters:defaultFilters,position:0,slots:[{question:q,optionOrder,selected:o.id,skipped:false,answer:{optionId:o.id,correct,submittedAt:date,day:dayKey(new Date(when))}}]}
    const accepted=sessionSchema.safeParse(row)
    expect(accepted.success,q.id+':'+o.id).toBe(true)
    if(!accepted.success)throw Error(q.id)
    compare(results(accepted.data as PracticeSession).correct,Number(correct),q.id)
    row.slots[0].answer.correct=!correct
    expect(sessionSchema.safeParse(row).success,q.id+': forged score '+o.id).toBe(false)
    checked++
   }
  }
  expect(checked).toBe(bank.reduce((n,q)=>n+q.options.length,0))
 })
 for(const subject of ['A','B'] as const)it('persists and scores every Subject '+subject+' question via the actual practice repository',async()=>{
  const db=new AndCodeDB('release-qa-'+subject+'-'+crypto.randomUUID())
  try{
   await openProfile(db)
   const seen=new Set<string>(),expected=bank.filter(q=>q.lessonId[0]===subject)
   let correct=0
   for(const lesson of catalog!.pilots.filter(p=>p.id[0]===subject)){
    const matching=expected.filter(q=>q.lessonId===lesson.id)
    let s=await startPractice({...defaultFilters,subject,lesson:lesson.id},matching.length,db)
    compare(sorted(s.slots.map(x=>x.question)),sorted(matching),lesson.id)
    let sessionCorrect=0
    for(let i=0;i<matching.length;i++){
     const slot=s.slots[s.position],q=slot.question
     expect(seen.has(q.id),q.id).toBe(false);seen.add(q.id)
     compare([...slot.optionOrder].sort(),q.options.map(o=>o.id).sort(),q.id)
     const wantCorrect=seen.size%2===1
     const option=wantCorrect?q.correctOptionId:q.options.find(o=>o.id!==q.correctOptionId)!.id
     s=await act(s.id,s.revision,{type:'select',optionId:option},db) as PracticeSession
     s=await act(s.id,s.revision,{type:'submit'},db) as PracticeSession
     compare(s.slots[i].answer?.correct,wantCorrect,q.id)
     if(wantCorrect){correct++;sessionCorrect++}
     s=await act(s.id,s.revision,{type:'next'},db) as PracticeSession
    }
    expect(s.status,lesson.id).toBe('completed')
    expect(results(s),lesson.id).toMatchObject({total:matching.length,answered:matching.length,correct:sessionCorrect,unanswered:0})
   }
   db.close();await openProfile(db)
   const saved=await listSessions(db),m=metrics(saved),a=analytics(saved,subject),r=reviewStats(saved)
   compare([...seen].sort(),sorted(expected),subject)
   expect(m).toMatchObject({answered:expected.length,distinct:expected.length,firstAccuracy:Math.round(100*correct/expected.length),latestAccuracy:Math.round(100*correct/expected.length)})
   expect(a).toMatchObject({available:expected.length,distinct:expected.length,attempts:expected.length,firstAccuracy:Math.round(100*correct/expected.length),latestAccuracy:Math.round(100*correct/expected.length)})
   expect(r.mistakes).toBe(expected.length-correct)
   expect(r.reviewAnswers).toBe(0)
   expect(r.current).toHaveLength(expected.length)
  }finally{await db.delete()}
 },120000)
})

describe('Phase 6.1 complete timed-format lifecycle matrix',()=>{
 for(const plan of timedPlans)it(plan.id+' preserves drafts, revision conflicts and strict deadlines through submission or expiry',async()=>{
  const db=new AndCodeDB('release-exam-'+crypto.randomUUID())
  try{
   const p=await openProfile(db)
   for(const mode of ['manual','expired'] as const){
    const start=when+(mode==='expired'?86400000:0),deadline=start+plan.seconds*1000
    let s=await startExam(plan.id,db,start,p.profileId)
    expect(s.slots).toHaveLength(plan.count)
    expect(matchesBlueprint(plan.id,s.slots.map(x=>x.question))).toBe(true)
    expect(remainingSeconds(s,start)).toBe(plan.seconds)
    const key=s.slots[0].question.correctOptionId
    const stale=s.revision
    s=await actExam(s.id,s.revision,{type:'select',optionId:key},db,start+100,p.profileId)
    await expect(actExam(s.id,stale,{type:'flag',flagged:true},db,start+200,p.profileId)).rejects.toThrow('changed')
    expect(s.slots.every(x=>!x.answer&&!x.skipped)).toBe(true)
    expect(analytics([s],plan.subject).attempts).toBe(0)
    await expect(startPractice(defaultFilters,1,db)).rejects.toThrow('unfinished')
    s=await actExam(s.id,s.revision,{type:'flag',flagged:true},db,start+300,p.profileId)
    db.close();await openProfile(db)
    expect((await listSessions(db)).find(x=>x.id===s.id)).toEqual(s)
    if(mode==='manual'){
     s=await actExam(s.id,s.revision,{type:'submit'},db,start+1000,p.profileId)
    }else{
     const other=s.slots[0].question.options.find(o=>o.id!==key)!.id
     // Expiry takes precedence over a stale revision and the last-moment edit.
     s=await actExam(s.id,stale,{type:'select',optionId:other},db,deadline,p.profileId)
     expect(s.endedAt).toBe(new Date(deadline).toISOString())
    }
    expect(s.finishReason).toBe(mode)
    expect(results(s)).toMatchObject({correct:1,answered:1,unanswered:plan.count-1,total:plan.count})
    expect(analytics([s],plan.subject).attempts).toBe(1)
    expect(s.slots[0].flagged).toBe(true)
    expect(s.slots[0].answer?.optionId).toBe(key)
    expect(await actExam(s.id,s.revision,{type:'select',optionId:null},db,deadline+1000,p.profileId)).toEqual(s)
   }
  }finally{await db.delete()}
 })
})

it('independently recomputes a reproducible sample of quantitative answer keys (not a full semantic review)',()=>{
 const signed=(bits:string)=>parseInt(bits,2)-(bits[0]==='1'?2**bits.length:0)
 const bits=(num:number,width:number)=>((num+2**width)%2**width).toString(2).padStart(width,'0')
 const binaryFraction=(s:string)=>[...s].reduce((sum,v,i)=>sum+Number(v)*2**(-i-1),0)
 const choose2=(n:number)=>n*(n-1)/2
 const mean=(xs:number[])=>xs.reduce((t,n)=>t+n,0)/xs.length
 const variance=(xs:number[])=>mean(xs.map(x=>(x-mean(xs))**2))
 const keys:Record<string,string>={
  'A01.01-Q01':String(parseInt('10110',2)),
  'A01.01-Q02':(19).toString(2),
  'A01.01-Q03':parseInt('1110101',2).toString(16).toUpperCase(),
  'A01.01-Q04':String(parseInt('101',2)+binaryFraction('011')),
  'A01.01-Q05':parseInt('3B',16).toString(8),
  'A01.02-Q01':String(signed('10110')).replace('-','−'),
  'A01.02-Q02':bits(-13,6),
  'A01.02-Q03':'−'+2**6+' to '+(2**6-1),
  'A01.02-Q04':String(parseInt('00110110',2)/2**4),
  'A01.03-Q01':String((1+binaryFraction('101'))*2**3),
  'A01.03-Q02':String(130-127),
  'A01.04-Q01':(parseInt('1011',2)+parseInt('0101',2)).toString(2),
  'A01.04-Q02':bits(parseInt('11100',2)+parseInt('00110',2),5)+'; carry '+Math.floor((parseInt('11100',2)+parseInt('00110',2))/32),
  'A01.04-Q03':bits(parseInt('00110100',2)>>2,8),
  'A01.04-Q04':String(83).split('').map(n=>bits(Number(n),4)).join(' '),
  'A01.04-Q05':bits(signed('11110000')>>3,8)+'; '+bits(parseInt('11110000',2)>>>3,8),
  'A01.04-Q06':bits(parseInt('10110010',2)>>>3,8),
  'A01.05-Q03':String(32-(18+15-9)),
  'A01.06-Q01':String(4*3),
  'A01.06-Q02':String(7*6*5/(3*2)),
  'A01.06-Q03':String(choose2(3))+'/'+String(choose2(8)),
  'A01.06-Q04':String(6/3)+'/'+String(15/3),
  'A01.06-Q05':String(0*.2+4*.5+12*.3),
  'A01.06-Q06':String((choose2(12)-choose2(9))/6)+'/'+String(choose2(12)/6),
  'A01.07-Q01':String(mean([5,7,8,12])),
  'A01.07-Q02':String(mean([6,8])),
  'A01.07-Q03':String(variance([1,3,5])*3)+'/3',
  'A01.07-Q06':String(variance([3,5,5,11])),
  'A01.08-Q02':String(-Math.log2(1/16)),
  'A01.08-Q03':String(Math.log2(8)),
  'A01.08-Q04':String([...('1101010')].map(Number).reduce((n,x)=>n+x,0)%2),
  'A01.09-Q01':250+' Hz',
  'A01.09-Q02':String(1000/2000)+' ms',
  'A01.09-Q04':(3000*Math.log2(4)).toLocaleString('en-US')+' bit/s',
  'A01.09-Q05':(2000*Math.log2(32)*.9).toLocaleString('en-US')+' bit/s',
  'A01.10-Q03':String(72-65),
 }
 for(const [id,key] of Object.entries(keys)){
  const q=bank.find(q=>q.id===id)
  expect(q,id).toBeDefined()
  expect(q!.options.find(o=>o.id===q!.correctOptionId)?.text,id).toBe(key)
 }
 expect(Object.keys(keys)).toHaveLength(36)
})
