import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {liveQuery} from 'dexie'
import {db,type SyncLink} from '../storage/database'
import {useStudy} from '../storage/StudyContext'
import {usePwa} from '../pwa/PwaContext'
import {useProfile} from '../storage/ProfileContext'
import {commitSync,disconnect,pauseForHandoff,previewSync,type Preview} from './repository'
import {changed,SyncProblem,type Side} from './model'
import type {Channel} from './transport'

type SyncState={
 link?:SyncLink,busy:boolean,active:boolean,timed:boolean,online:boolean,enabled:boolean,
 issue:string,status:string,preview?:Preview,account:string,
 signIn:(email:string,password:string)=>Promise<void>,signOut:()=>Promise<void>,
 syncNow:()=>Promise<void>,confirm:(choice?:Side)=>Promise<void>,cancel:()=>void,pause:()=>Promise<void>
}
const Context=createContext<SyncState|null>(null)
export function useSync(){
 const ctx=useContext(Context)
 if(!ctx)throw Error('Sync context missing')
 return ctx
}
function message(e:unknown){
 if(e instanceof SyncProblem)return e.message
 const code=(e as {code?:string})?.code
 if(code==='auth/operation-not-allowed')return 'Enable Email/Password in Firebase Authentication first.'
 if(code==='auth/too-many-requests')return 'Too many attempts. Wait before signing in again.'
 if(code==='auth/network-request-failed'||e instanceof TypeError)return 'Sync could not reach Firebase. Your progress is saved here. Check your connection and retry.'
 if(code?.startsWith('auth/'))return 'Sign-in failed. Check the Firebase account email, password and provider settings.'
 return 'Sync could not finish. Your local records were kept. Check the network and retry.'
}
export function SyncProvider({children}:{children:ReactNode}){
 const {profile}=useProfile(),{sessions,loading}=useStudy(),{online}=usePwa()
 const [link,setLink]=useState<SyncLink>(),[preview,setPreview]=useState<Preview>(),[account,setAccount]=useState('')
 const [busy,setBusy]=useState(false),[issue,setIssue]=useState(''),[pending,setPending]=useState(true)
 const lock=useRef(false),counter=useRef(0),connection=useRef<Channel|undefined>(undefined)
 const active=sessions.some(s=>s.status==='active'),timed=sessions.some(s=>s.status==='active'&&s.kind==='exam')
 const enabled=!!link?.enabled&&link.profileId===profile?.profileId
 const status=enabled&&!online?'Offline · saved here':busy?'Syncing…':issue?'Check sync':preview?'Review merge':!enabled?'Sync off':timed?'Waiting for exam':active?'Pause to sync':pending?'Changes pending':'Synced'
 useEffect(()=>{
  const sub=liveQuery(()=>db.syncLinks.get('personal')).subscribe({
   next(value){setLink(value);if(!value?.enabled){connection.current=undefined;setAccount('');setPending(true);setPreview(undefined)}},
   error(){setIssue('Local sync settings could not be read.')}
  })
  return ()=>sub.unsubscribe()
 },[])
 async function run(fn:(valid:()=>boolean)=>Promise<void>){
  if(lock.current)return
  lock.current=true
  const generation=counter.current
  const valid=()=>counter.current===generation
  setBusy(true);setIssue('')
  try{await fn(valid)}catch(e){if(valid()){setIssue(message(e));setPreview(undefined)}}
  finally{lock.current=false;setBusy(false)}
 }
 async function perform(valid:()=>boolean,first=false){
  if(!navigator.onLine)throw new SyncProblem('Offline. Progress is saved here and will sync when connected.')
  const auth=await import('./firebase')
  const user=(await auth.getAuthClient()).currentUser
  if(!user)throw new SyncProblem('Sign in again to resume syncing.')
  const channel=auth.channel(user)
  if(!valid())throw changed()
  const p=await previewSync(channel)
  if(!valid())throw changed()
  setAccount(user.email??'Personal account')
  connection.current=channel
  if(!first&&!p.local.link?.enabled)throw changed()
  if(first||p.merged.problems.length){setPreview(p);return}
  setLink(await commitSync(channel,p,undefined,db,valid));setPending(false)
 }
 async function signIn(email:string,password:string){
  await run(async valid=>{
   const auth=await import('./firebase')
   const user=await auth.login(email,password)
   setAccount(user.email??email)
   await perform(valid,true)
  })
 }
 async function signOut(){
  if(lock.current)return
  counter.current++
  await run(async()=>{
   await disconnect()
   connection.current=undefined;setPreview(undefined);setPending(true)
   const auth=await import('./firebase')
   try{await auth.logout();setAccount('')}catch(e){setAccount('Sign-out incomplete');throw e}
  })
 }
 async function confirm(choice?:Side){
  if(!preview||!connection.current)return
  const channel=connection.current
  await run(async valid=>{
   const saved=await commitSync(channel,preview,choice,db,valid)
   setPreview(undefined);setLink(saved);setPending(false)
  })
 }
 const syncNow=()=>run(valid=>perform(valid,!enabled))
 const pause=()=>run(async valid=>{await pauseForHandoff();if(enabled)await perform(valid)})
 const timer=useRef<number|undefined>(undefined)
 const invoke=useRef(syncNow)
 invoke.current=syncNow
 useEffect(()=>{
  if(!enabled||!online||preview||loading||active)return
  let stopped=false
  function schedule(ms:number){
   window.clearTimeout(timer.current)
   timer.current=window.setTimeout(()=>{
    if(stopped||document.visibilityState==='hidden')return
    if(lock.current){schedule(2000);return}
    void invoke.current()
   },ms)
  }
  // The local checkpoint table is deliberately excluded to avoid a sync loop.
  // An identical remote snapshot only updates that table.
  let first=true
  const sub=liveQuery(async()=>{
   const [p,study,bookmarks,lab]=await Promise.all([db.profiles.get('personal'),db.sessions.toArray(),db.bookmarks.toArray(),db.labActivities.toArray()])
   return {p,study,bookmarks,lab}
  }).subscribe({next(){
   setPending(true)
   schedule(first?600:2500);first=false
  },error(){setIssue('Could not watch local study changes. Try Sync now.')}})
  const resume=()=>{if(document.visibilityState==='visible'){setPending(true);schedule(500)}}
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('focus',resume)
  const poll=window.setInterval(()=>{if(document.visibilityState==='visible'&&!lock.current)schedule(500)},120000)
  return ()=>{stopped=true;sub.unsubscribe();clearInterval(poll);window.clearTimeout(timer.current);document.removeEventListener('visibilitychange',resume);window.removeEventListener('focus',resume)}
 },[enabled,online,!!preview,loading,active,profile?.profileId])
 useEffect(()=>{if(active&&enabled)setPending(true)},[active,enabled])
 function cancel(){void signOut()}
 return <Context.Provider value={{link,enabled,active,timed,online,busy,preview,issue,status,account,signIn,signOut,syncNow,confirm,cancel,pause}}>{children}</Context.Provider>
}
