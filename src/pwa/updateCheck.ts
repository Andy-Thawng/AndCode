// A long-lived installed app cannot rely on navigations to discover updates.
export const UPDATE_CHECK_INTERVAL_MS=60_000
type UpdateRegistration=Pick<ServiceWorkerRegistration,'active'|'installing'|'waiting'|'update'>
export function createUpdateChecker(getRegistration:()=>Promise<UpdateRegistration|undefined>,eligible:()=>boolean,now=Date.now){
 let last=-Infinity,inFlight=false
 return async()=>{
  if(inFlight||!eligible()||now()-last<UPDATE_CHECK_INTERVAL_MS)return
  inFlight=true
  last=now()
  try{
   const registration=await getRegistration()
   if(!eligible()||!registration?.active||registration.installing||registration.waiting)return
   // Discovery only: a waiting worker is activated solely by the explicit
   // study-gated update flow, never by this lifecycle watcher.
   await registration.update()
  }catch{
   // A transient update-check failure does not disable offline study or
   // change the active service worker. The next eligible pass retries.
  }finally{inFlight=false}
 }
}
