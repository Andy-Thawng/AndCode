import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {liveQuery} from 'dexie'
import {db,type SyncLink} from '../storage/database'
import {useStudy} from '../storage/StudyContext'
import {usePwa} from '../pwa/PwaContext'
import {useProfile} from '../storage/ProfileContext'
import {commitSync,disconnect,pauseForHandoff,autoPauseForHandoff,previewSync,syncReadiness,uploadCheckpoint,type Preview} from './repository'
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
 const [checking,setChecking]=useState(true),[recovering,setRecovering]=useState(false),[linkReady,setLinkReady]=useState(false)
 const [busy,setBusy]=useState(false),[issue,setIssue]=useState(''),[pending,setPending]=useState(true)
 const seenLink=useRef(false)
 const lock=useRef(false),counter=useRef(0),connection=useRef<Channel|undefined>(undefined)
 const active=sessions.some(s=>s.status==='active'),timed=sessions.some(s=>s.status==='active'&&s.kind==='exam')
 const enabled=!!link?.enabled
 const status=enabled&&!online?'Offline · saved here':(busy||checking&&enabled&&!timed)?'Syncing…':issue?'Check sync':preview?'Review merge':!enabled?'Sync off':timed?'Waiting for exam':active?(pending?'Checkpoint pending':'Checkpoint synced'):pending?'Changes pending':'Synced'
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
 async function perform(valid:()=>boolean,first=false,checkpoint=false){
  if(!navigator.onLine)throw new SyncProblem('Offline. Progress is saved here and will sync when connected.')
  const auth=await import('./firebase')
  const user=(await auth.getAuthClient()).currentUser
  if(!user)throw new SyncProblem('Sign in again to resume syncing.')
  const channel=auth.channel(user)
  if(!valid())throw changed()
  setAccount(user.email??'Personal account')
  connection.current=channel
  if(checkpoint&&!first){
   const result=await uploadCheckpoint(channel,db,valid)
   if(!valid())return
   if(result.kind==='saved'){setLink(result.link);return}
   if(result.kind==='retry'||result.kind==='idle')return
   // The cloud moved while we were active. Pause before any incoming merge;
   // the regular merge preview still protects both versions of conflicting work.
   const stopped=await autoPauseForHandoff()
   if(stopped==='exam'||stopped==='off')return
  }
  const p=await previewSync(channel)
  if(!valid())throw changed()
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
 // The lifecycle watcher stays mounted while enrolled, including offline.
 // Local pausing cannot wait for a network lock or for a foreground timer.
 const invoke=useRef((checkpoint:boolean)=>run(valid=>perform(valid,false,checkpoint)))
 invoke.current=(checkpoint:boolean)=>run(valid=>perform(valid,false,checkpoint))
 const blocked=useRef(false)
 blocked.current=!!preview
 useEffect(()=>{
  if(!enabled){setChecking(false);setRecovering(false);return}
  let stopped=false,timer:number|undefined,blurTimer:number|undefined,due=Infinity,allowHidden=false
  let ready=false,activeLocal=false,timedLocal=false,dirty=false,lastCheckpoint=0
  let recovery:Promise<unknown>|undefined,needsPull=false,away=document.visibilityState==='hidden'
  const visible=()=>document.visibilityState!=='hidden'
  const finishRefresh=()=>{needsPull=false;setRecovering(false);setChecking(false)}
  const clear=()=>{window.clearTimeout(timer);timer=undefined;due=Infinity;allowHidden=false}
  function schedule(ms:number,hidden=false){
   if(stopped||blocked.current||!navigator.onLine)return
   allowHidden||=hidden
   const at=Date.now()+ms
   if(timer!==undefined&&due<=at)return
   window.clearTimeout(timer);due=at
   timer=window.setTimeout(async()=>{
    const canRunHidden=allowHidden
    clear()
    if(stopped)return
    if(blocked.current||!navigator.onLine){finishRefresh();return}
    if(!visible()&&!canRunHidden){finishRefresh();return}
    if(recovery||lock.current){schedule(200,canRunHidden);return}
    try{
     const current=await syncReadiness()
     if(stopped)return
     if(blocked.current||!current.linked||current.timed){finishRefresh();return}
     if(recovery||lock.current){schedule(200,canRunHidden);return}
     if(current.active){
      if(!current.dirty){finishRefresh();return}
      const remaining=lastCheckpoint+4000-Date.now()
      if(remaining>0){schedule(remaining,canRunHidden);return}
      lastCheckpoint=Date.now()
     }
     await invoke.current(current.active)
     if(!stopped&&!recovery&&!current.active)finishRefresh()
     // An active upload may have converted to a normal reconciliation.
     // If a foreground handoff started meanwhile, its own queued pull clears the gate.
    }catch{if(!stopped){finishRefresh();setIssue('Local sync status could not be read. Your records are kept.')}}
   },ms)
  }
  function refresh(){
   if(stopped||!visible()||blocked.current||!navigator.onLine)return
   if(ready&&timedLocal)return
   if(!activeLocal)setChecking(true)
   schedule(0)
  }
  function handoff(foreground:boolean){
   if(stopped)return
   if(foreground){needsPull=true;setRecovering(true);if(navigator.onLine&&!blocked.current)setChecking(true)}
   if(!recovery){
    recovery=autoPauseForHandoff().then(result=>{
     if(stopped)return
     // The exact finalized session is now durable even with no network.
     if((result==='paused'||result==='idle')&&navigator.onLine&&!blocked.current&&(result==='paused'||needsPull||dirty))schedule(0,true)
     else finishRefresh()
    }).catch(()=>{
     if(!stopped){finishRefresh();setIssue('Automatic pause could not finish. Your saved checkpoint is kept.')}
    }).finally(()=>{
     recovery=undefined
    })
   }
  }
  const sub=liveQuery(()=>syncReadiness()).subscribe({
   next(value){
    if(stopped)return
    const paused=ready&&activeLocal&&!value.active
    ready=true;activeLocal=value.active;timedLocal=value.timed;dirty=value.dirty
    setPending(dirty)
    if(!value.linked||timedLocal){clear();finishRefresh();return}
    if(paused)schedule(0,true)
    else if(dirty)schedule(activeLocal?Math.max(700,lastCheckpoint+4000-Date.now()):600,!activeLocal)
   },
   error(){finishRefresh();setIssue('Could not watch local study changes. Try Sync now.')}
  })
  // Cold start recovers untimed sessions left active by an abruptly suspended
  // PWA before making a normal pull. Timed tests continue on their own device.
  handoff(visible())
  const leave=()=>{away=true;window.clearTimeout(blurTimer);handoff(false)}
  const returnToApp=()=>{
   window.clearTimeout(blurTimer)
   if(!visible())return
   if(away){away=false;handoff(true)}else refresh()
  }
  const onVisibility=()=>{if(visible())returnToApp();else leave()}
  const onPageShow=(event:PageTransitionEvent)=>{if(event.persisted)away=true;returnToApp()}
  // Desktop application switching may blur rather than hide the page. Avoid
  // pausing from a fleeting focus change (e.g. opening a native control).
  const onBlur=()=>{window.clearTimeout(blurTimer);blurTimer=window.setTimeout(leave,350)}
  const onOffline=()=>{clear();finishRefresh()}
  const onOnline=()=>{if(visible())returnToApp();else if(dirty)schedule(0,true)}
  document.addEventListener('visibilitychange',onVisibility)
  window.addEventListener('focus',returnToApp)
  window.addEventListener('blur',onBlur)
  window.addEventListener('pageshow',onPageShow)
  window.addEventListener('pagehide',leave)
  window.addEventListener('online',onOnline)
  window.addEventListener('offline',onOffline)
  const poll=window.setInterval(()=>{if(visible()&&ready&&!timedLocal&&(!activeLocal||dirty)&&!lock.current)schedule(0)},30000)
  // A dirty active session interrupted by a fast browser shutdown has a recent
  // projected checkpoint. Retry a missed/failed checkpoint while still studying.
  const activePoll=window.setInterval(()=>{if(visible()&&ready&&activeLocal&&!timedLocal&&dirty&&!lock.current)schedule(0)},5000)
  return ()=>{stopped=true;sub.unsubscribe();clearInterval(poll);clearInterval(activePoll);clear();window.clearTimeout(blurTimer);document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('focus',returnToApp);window.removeEventListener('blur',onBlur);window.removeEventListener('pageshow',onPageShow);window.removeEventListener('pagehide',leave);window.removeEventListener('online',onOnline);window.removeEventListener('offline',onOffline)}
 },[enabled])
 // Block stale study controls during a true foreground recovery, but never
 // interrupt a timed exam or the reader during a foreground checkpoint upload.
 const refreshing=(!linkReady||recovering||checking||!!link?.enabled&&link.profileId!==profile?.profileId||enabled&&loading)&&online&&!timed
 function cancel(){void signOut()}
 return <Context.Provider value={{link,checking:refreshing,enabled,active,timed,online,busy,preview,issue,status,account,signIn,signOut,syncNow,confirm,cancel,pause}}>{children}</Context.Provider>
}
