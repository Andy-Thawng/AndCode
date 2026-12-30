import {describe,it,expect,vi} from 'vitest'
import {createUpdateChecker,UPDATE_CHECK_INTERVAL_MS} from '../src/pwa/updateCheck'
import {deferred} from './fixtures/lifecycle'
function registration(){
 return {active:{} as ServiceWorker,installing:null,waiting:null,update:vi.fn(async()=>undefined as unknown as ServiceWorkerRegistration)}
}
describe('foreground service worker update discovery',()=>{
 it('coalesces wake events and caps checks to one per interval',async()=>{
  const reg=registration(),hold=deferred()
  reg.update.mockImplementationOnce(async()=>{await hold.promise;return {} as ServiceWorkerRegistration})
  let now=0
  const fn=createUpdateChecker(async()=>reg,()=>true,()=>now)
  const first=fn();await Promise.resolve();await fn();expect(reg.update).toHaveBeenCalledTimes(1)
  hold.resolve();await first;await fn();expect(reg.update).toHaveBeenCalledTimes(1)
  now=UPDATE_CHECK_INTERVAL_MS-1;await fn();expect(reg.update).toHaveBeenCalledTimes(1)
  now++;await fn();expect(reg.update).toHaveBeenCalledTimes(2)
 })
 it('defers hidden or offline checks and never interrupts a waiting worker',async()=>{
  const reg=registration()
  let eligible=false,now=0
  const fn=createUpdateChecker(async()=>({...reg,waiting:{} as ServiceWorker}),()=>eligible,()=>now)
  await fn();eligible=true;await fn();expect(reg.update).not.toHaveBeenCalled()
  const check=createUpdateChecker(async()=>reg,()=>eligible,()=>now)
  eligible=false;await check();eligible=true;await check();expect(reg.update).toHaveBeenCalledTimes(1)
 })
 it('retries a failed check after the interval without rejecting or bypassing eligibility',async()=>{
  const reg=registration();reg.update.mockRejectedValueOnce(Error('Offline'))
  let now=0
  const fn=createUpdateChecker(async()=>reg,()=>true,()=>now)
  await expect(fn()).resolves.toBeUndefined()
  await fn();expect(reg.update).toHaveBeenCalledTimes(1)
  now=UPDATE_CHECK_INTERVAL_MS;await fn();expect(reg.update).toHaveBeenCalledTimes(2)
 })
 it('rechecks visibility after asynchronous registration lookup',async()=>{
  let eligible=true;const reg=registration(),hold=deferred()
  const fn=createUpdateChecker(async()=>{await hold.promise;return reg},()=>eligible)
  const first=fn();eligible=false;hold.resolve();await first
  expect(reg.update).not.toHaveBeenCalled()
 })
})
