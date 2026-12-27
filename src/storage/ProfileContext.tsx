import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { liveQuery } from 'dexie'
import { db, openProfile, updatePreferences, validateProfile, type LocalProfile } from './database'
import type { Preferences } from '../domain/preferences'
type State={profile:LocalProfile|null,error:string|null,loading:boolean,retry:()=>void,save:(patch:Partial<Preferences>)=>Promise<void>}
const Context=createContext<State|null>(null)
export function ProfileProvider({children}:{children:ReactNode}) {
  const [profile,setProfile]=useState<LocalProfile|null>(null)
  const [error,setError]=useState<string|null>(null)
  const [loading,setLoading]=useState(true)
  const [retryKey,setRetryKey]=useState(0)
  useEffect(()=>{
    let active=true
    setLoading(true);setError(null)
    const sub=openProfile().then(()=>{
      if(!active)return
      subscription=liveQuery(async()=>validateProfile(await db.profiles.get('personal'))).subscribe({
        next(row){if(active){setProfile(row);setLoading(false);setError(null)}},
        error(){if(active){setProfile(null);setError('Local storage could not be read. Existing data was not reset.');setLoading(false)}}
      })
    }).catch(()=>{if(active){setProfile(null);setError('Local storage is unavailable. Check browser permissions or storage space.');setLoading(false)}})
    let subscription:{unsubscribe:()=>void}|undefined
    void sub
    return()=>{active=false;subscription?.unsubscribe()}
  },[retryKey])
  async function save(patch:Partial<Preferences>){
    const row=await updatePreferences(patch,undefined,profile?.profileId)
    setProfile(old=>!old||row.revision>=old.revision?row:old)
  }
  return <Context.Provider value={{profile,error,loading,retry:()=>setRetryKey(n=>n+1),save}}>{children}</Context.Provider>
}
export function useProfile(){const ctx=useContext(Context);if(!ctx)throw new Error('Profile provider missing');return ctx}
