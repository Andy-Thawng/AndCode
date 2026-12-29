import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {liveQuery} from 'dexie'
import {db,type SyncLink} from '../storage/database'
import {useStudy} from '../storage/StudyContext'
import {usePwa} from '../pwa/PwaContext'
import {useProfile} from '../storage/ProfileContext'
import {commitSync,disconnect,pauseForHandoff,previewSync,syncReadiness,type Preview} from './repository'
import {changed,SyncProblem,type Side} from './model'
import type {Channel} from './transport'

type SyncState={
 link?:SyncLink,checking:boolean,busy:boolean,active:boolean,timed:boolean,online:boolean,enabled:boolean,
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
 const [checking,setChecking]=useState(true),[linkReady,setLinkReady]=useState(false)
 const [busy,setBusy]=useState(false),[issue,setIssue]=useState(''),[pending,setPending]=useState(true)
 const seenLink=useRef(false)
 const lock=useRef(false),counter=useRef(0),connection=useRef<Channel|undefined>(undefined)
 const active=sessions.some(s=>s.status==='active'),timed=sessions.some(s=>s.status==='active'&&s.kind==='exam')
 const enabled=!!link?.enabled
 const status=enabled&&!online?'Offline · saved here':(busy||checking&&enabled&&!active)?'Syncing…':issue?'Check sync':preview?'Review merge':!enabled?'Sync off':timed?'Waiting for exam':active?'Pause to sync':pending?'Changes pending':'Synced'
 useEffect(()=>{
  const sub=liveQuery(()=>db.syncLinks.get('personal')).subscribe({
   next(value){if(!seenLink.current&&value?.enabled)setChecking(true);seenLink.current=true;setLink(value);setLinkReady(true);if(!value?.enabled){setChecking(false);connection.current=undefined;setAccount('');setPending(true);setPreview(undefined)}},
   error(){setLinkReady(true);setChecking(false);setIssue('Local sync settings could not be read.')}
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
  finally{lock.current=false;setBusy(false);setChecking(false)}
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
 // Keep one scheduler alive across pause and incoming profile-epoch changes.
 // A foreground request does not get postponed by subsequent local edits.
 const invoke=useRef(syncNow)
 invoke.current=syncNow
 useEffect(()=>{
  if(!enabled||!online||preview){setChecking(false);return}
  let stopped=false,timer:number|undefined,due=Infinity,allowHidden=false
  let ready=false,activeLocal=true,first=true,wasActive=false,dirty=false
  const visible=()=>document.visibilityState!=='hidden'
  const clear=()=>{window.clearTimeout(timer);timer=undefined;due=Infinity;allowHidden=false}
  function schedule(ms:number,hidden=false){
   if(stopped)return
   allowHidden||=hidden
   const at=Date.now()+ms
   if(timer!==undefined&&due<=at)return
   window.clearTimeout(timer);due=at
   timer=window.setTimeout(async()=>{
    const canRunHidden=allowHidden
    clear()
    if(stopped||!ready||activeLocal||!navigator.onLine){setChecking(false);return}
    if(!visible()&&!canRunHidden){setChecking(false);return}
    if(lock.current){schedule(250,canRunHidden);return}
    // A new session may have started after the last liveQuery emission.
    try{
     const current=await syncReadiness()
     if(stopped)return
     if(!current.linked||current.active){setChecking(false);return}
     if(lock.current){schedule(250,canRunHidden);return}
     await invoke.current()
    }catch{if(!stopped){setChecking(false);setIssue('Local sync status could not be read. Your records are kept.')}}
   },ms)
  }
  const refresh=()=>{
   if(!visible()||stopped)return
   if(ready&&activeLocal)return
   setChecking(true)
   schedule(0)
  }
  // Read all relevant tables including the merge checkpoint in one transaction.
  // The incoming merge updates both together, so it does not echo an upload.
  const sub=liveQuery(()=>syncReadiness()).subscribe({
   next(value){
    if(stopped)return
    ready=true;activeLocal=value.active
    const startup=first,paused=wasActive&&!value.active
    const changedDirty=value.dirty
    first=false;wasActive=value.active;dirty=changedDirty
    setPending(dirty)
    if(!value.linked||value.active){clear();setChecking(false);return}
    if(startup){if(visible())refresh();else if(dirty)schedule(0,true)}
    else if(paused){schedule(0,true)}
    else if(dirty){schedule(600,true)}
   },
   error(){setChecking(false);setIssue('Could not watch local study changes. Try Sync now.')}
  })
  // Mobile Safari/PWA restores may emit pageshow instead of focus. Hidden pages
  // do not poll. Saved changes can still start best-effort upload while hidden.
  const onVisibility=()=>{if(visible())refresh();else if(ready&&!activeLocal&&dirty)schedule(0,true)}
  const onPageHide=()=>{if(ready&&!activeLocal&&dirty)schedule(0,true)}
  document.addEventListener('visibilitychange',onVisibility)
  window.addEventListener('focus',refresh)
  window.addEventListener('pageshow',refresh)
  window.addEventListener('pagehide',onPageHide)
  const poll=window.setInterval(()=>{if(visible()&&ready&&!activeLocal&&!lock.current)schedule(0)},30000)
  return ()=>{stopped=true;sub.unsubscribe();clearInterval(poll);clear();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('focus',refresh);window.removeEventListener('pageshow',refresh);window.removeEventListener('pagehide',onPageHide)}
 },[enabled,online,!!preview])
 // Keep the receiving screen read-only until the incoming epoch is visible.
 const refreshing=(!linkReady||checking||!!link?.enabled&&link.profileId!==profile?.profileId||enabled&&loading)&&online&&!active
 function cancel(){void signOut()}
 return <Context.Provider value={{link,checking:refreshing,enabled,active,timed,online,busy,preview,issue,status,account,signIn,signOut,syncNow,confirm,cancel,pause}}>{children}</Context.Provider>
}
