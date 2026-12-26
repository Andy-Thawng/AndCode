import { createContext,useContext,useEffect,useState,type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
type PwaState={online:boolean;ready:boolean;update:boolean;standalone:boolean;installSupported:boolean;install:()=>Promise<void>;applyUpdate:()=>Promise<void>;error:string|null}
type InstallEvent=Event & {prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>}
const Context=createContext<PwaState|null>(null)
export function PwaProvider({children}:{children:ReactNode}){
  const [online,setOnline]=useState(navigator.onLine)
  const [controlled,setControlled]=useState(!!navigator.serviceWorker?.controller)
  const [prompt,setPrompt]=useState<InstallEvent|null>(null)
  const [standalone,setStandalone]=useState(()=>window.matchMedia('(display-mode: standalone)').matches || !!(navigator as Navigator & {standalone?:boolean}).standalone)
  const [error,setError]=useState<string|null>(null)
  const {offlineReady:[offlineReady],needRefresh:[needRefresh],updateServiceWorker}=useRegisterSW({
    onRegisterError(){setError('Offline installation could not be completed. Try reloading while online.')}
  })
  useEffect(()=>{
    const change=()=>setOnline(navigator.onLine)
    const controller=()=>setControlled(!!navigator.serviceWorker?.controller)
    const before=(e:Event)=>{e.preventDefault();setPrompt(e as InstallEvent)}
    const installed=()=>{setPrompt(null);setStandalone(true)}
    window.addEventListener('online',change);window.addEventListener('offline',change)
    navigator.serviceWorker?.addEventListener('controllerchange',controller)
    window.addEventListener('beforeinstallprompt',before);window.addEventListener('appinstalled',installed)
    return()=>{window.removeEventListener('online',change);window.removeEventListener('offline',change);navigator.serviceWorker?.removeEventListener('controllerchange',controller);window.removeEventListener('beforeinstallprompt',before);window.removeEventListener('appinstalled',installed)}
  },[])
  async function install(){if(!prompt)return;try{await prompt.prompt();await prompt.userChoice}catch{setError('Install prompt unavailable. Use your browser menu.')}finally{setPrompt(null)}}
  async function applyUpdate(){try{await updateServiceWorker(true)}catch{setError('Update failed. Your local settings remain unchanged.')}}
  return <Context.Provider value={{online,ready:controlled||offlineReady,update:needRefresh,standalone,installSupported:!!prompt,install,applyUpdate,error}}>{children}</Context.Provider>
}
export function usePwa(){const value=useContext(Context);if(!value)throw new Error('PWA provider missing');return value}
