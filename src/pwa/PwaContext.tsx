import { createContext,useContext,useEffect,useState,useRef,type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import {createUpdateChecker,UPDATE_CHECK_INTERVAL_MS} from './updateCheck'
type PwaState={online:boolean;ready:boolean;update:boolean;applying:boolean;standalone:boolean;installSupported:boolean;install:()=>Promise<void>;applyUpdate:()=>Promise<void>;error:string|null}
type InstallEvent=Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>}
const Context=createContext<PwaState|null>(null)
export function PwaProvider({children}:{children:ReactNode}){
  const [online,setOnline]=useState(navigator.onLine)
  const [controlled,setControlled]=useState(!!navigator.serviceWorker?.controller)
  const [prompt,setPrompt]=useState<InstallEvent|null>(null)
  const [standalone,setStandalone]=useState(()=>window.matchMedia('(display-mode: standalone)').matches || !!(navigator as Navigator & {standalone?:boolean}).standalone)
  const [error,setError]=useState<string|null>(null)
  const [applying,setApplying]=useState(false)
  const [controllerUpdated,setControllerUpdated]=useState(false)
  const controllerRef=useRef(navigator.serviceWorker?.controller??null)
  const applyingRef=useRef(false)
  const {offlineReady:[offlineReady],needRefresh:[needRefresh]}=useRegisterSW({
    // Reload only from the explicit, study-gated Apply update action.
    onNeedReload(){},
    onRegisterError(){setError('Offline installation could not be completed. Try reloading while online.')}
  })
  useEffect(()=>{
    let disposed=false
    const check=createUpdateChecker(
      async()=>navigator.serviceWorker?.getRegistration(),
      ()=>!disposed&&navigator.onLine&&document.visibilityState!=='hidden'&&!applyingRef.current
    )
    const change=()=>setOnline(navigator.onLine)
    // Re-read connection state after suspension even if an online/offline
    // event was missed. Check for deployments without requiring a reload.
    const wake=()=>{change();void check()}
    const timer=window.setInterval(wake,UPDATE_CHECK_INTERVAL_MS)
    const controller=()=>{const previous=controllerRef.current,next=navigator.serviceWorker?.controller??null;controllerRef.current=next;setControlled(!!next);if(previous&&next&&previous!==next)setControllerUpdated(true)}
    const before=(e:Event)=>{e.preventDefault();setPrompt(e as InstallEvent)}
    const installed=()=>{setPrompt(null);setStandalone(true)}
    window.addEventListener('online',wake);window.addEventListener('offline',change)
    window.addEventListener('pageshow',wake);window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake)
    navigator.serviceWorker?.addEventListener('controllerchange',controller)
    window.addEventListener('beforeinstallprompt',before);window.addEventListener('appinstalled',installed)
    return()=>{disposed=true;window.clearInterval(timer);window.removeEventListener('online',wake);window.removeEventListener('offline',change);window.removeEventListener('pageshow',wake);window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake);navigator.serviceWorker?.removeEventListener('controllerchange',controller);window.removeEventListener('beforeinstallprompt',before);window.removeEventListener('appinstalled',installed)}
  },[])
  async function install(){if(!prompt)return;try{await prompt.prompt();await prompt.userChoice}catch{setError('Install prompt unavailable. Use your browser menu.')}finally{setPrompt(null)}}
  async function applyUpdate(){
    if(applyingRef.current)return
    applyingRef.current=true;setApplying(true);setError(null)
    try{
      const sw=navigator.serviceWorker,registration=await sw?.getRegistration()
      if(!registration)throw Error('No service worker registration')
      const waiting=registration.waiting
      if(waiting){
        // Acknowledge the actual browser activation instead of treating the
        // asynchronous skip-waiting message as completion.
        const previous=sw.controller
        await new Promise<void>((resolve,reject)=>{
          const finish=(ok:boolean)=>{window.clearTimeout(timer);sw.removeEventListener('controllerchange',changed);ok?resolve():reject(Error('Activation not confirmed'))}
          const changed=()=>{if(sw.controller&&sw.controller!==previous)finish(true)}
          const timer=window.setTimeout(()=>finish(false),15000)
          sw.addEventListener('controllerchange',changed)
          try{waiting.postMessage({type:'SKIP_WAITING'});changed()}catch{finish(false)}
        })
      }else if(!controllerUpdated)throw Error('Update waiting for installation')
      window.location.reload()
    }catch{setError('Update activation could not be confirmed. Your saved records remain unchanged. Try Apply update again, or close and reopen AndCode after pausing study.')}
    finally{applyingRef.current=false;setApplying(false)}
  }
  return <Context.Provider value={{online,ready:controlled||offlineReady,update:needRefresh||controllerUpdated,applying,standalone,installSupported:!!prompt,install,applyUpdate,error}}>{children}</Context.Provider>
}
export function usePwa(){const value=useContext(Context);if(!value)throw new Error('PWA provider missing');return value}
