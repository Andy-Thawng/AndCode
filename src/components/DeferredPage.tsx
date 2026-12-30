import {useEffect,useState,type ComponentType} from 'react'
import {Panel} from './UI'

type Loaded={Page:ComponentType}|{error:unknown}

// Route modules load only on demand; once resolved they are reused synchronously.
// Keep the first-visit status immediate rather than delaying a fast import behind
// Suspense's reveal throttle. Unmounting a route never cancels storage operations.
export function deferredPage(load:()=>Promise<ComponentType>){
 let resolved:Loaded|undefined,pending:Promise<Loaded>|undefined
 function request(){
  return pending??=load().then(Page=>resolved={Page},error=>resolved={error})
 }
 return function DeferredPage(){
  const [result,setResult]=useState<Loaded|undefined>(()=>resolved)
  useEffect(()=>{
   if(result)return
   let mounted=true
   void request().then(value=>{if(mounted)setResult(value)})
   return()=>{mounted=false}
  },[result])
  if(!result)return <Panel><p role="status">Opening page…</p></Panel>
  if('error' in result)throw result.error
  const Page=result.Page
  return <Page/>
 }
}
