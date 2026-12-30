import {describe,it,expect} from 'vitest'
import {questionById,questionCandidates} from '../src/content/repository'
import {workedExplanation,workedExplanations} from '../src/content/workedExplanations'
import {examPool} from '../src/domain/assessment'
describe('release candidate worked explanations',()=>{
 it('matches all 16 current question versions and exact answer keys without changing the timed pool',()=>{
  expect(Object.keys(workedExplanations)).toHaveLength(16)
  for(const [key,supplement] of Object.entries(workedExplanations)){
   const [id,version]=key.split('@'),q=questionById(id)!
   expect(q.version,id).toBe(version)
   expect(q.options.find(o=>o.id===q.correctOptionId)?.text,id).toBe(supplement.answer)
   expect(workedExplanation(q),id).toBe(supplement.working)
   expect(workedExplanation({...q,version:'0.0.0'})).toBeNull()
   expect(workedExplanation({...q,correctOptionId:q.options.find(o=>o.id!==q.correctOptionId)!.id})).toBeNull()
  }
  expect(examPool(questionCandidates('all','all','all'))).toHaveLength(967)
 })
 it('recomputes the numeric and tracing worked examples',()=>{
  expect(4*3).toBe(12);expect(-Math.log2(1/16)).toBe(4);expect(1000/2000).toBe(.5)
  expect(Array.from({length:12},(_,i)=>i+1).reduce((a,b)=>a+b)).toBe(78)
  expect(4+.1*80).toBe(12);expect([Math.floor(900/256),900%256]).toEqual([3,132]);expect(9*1024+16).toBe(9232)
  expect((6+5)%8).toBe(3);expect(.005*200).toBe(1);expect((8-6)/8).toBe(.25)
  expect([9/(9+3),9/(9+6)]).toEqual([.75,.6])
  expect([[1,4],[5,2],[3,5]].map(([x,y])=>(3-x)**2+(2-y)**2)).toEqual([8,4,9])
  expect([1,6,2].reduce((v,x)=>v>=x?v-x:v+x,4)).toBe(7)
  expect((8-3)*2+4).toBe(14);const g=(n:number):number=>n<=1?2:n+g(n-2);expect(g(5)).toBe(10)
  expect(new TextEncoder().encode('B©水').length).toBe(6)
 })
})
