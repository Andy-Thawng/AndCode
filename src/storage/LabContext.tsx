import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {liveQuery} from 'dexie'
import {useProfile} from './ProfileContext'
import {listLabActivities} from './labRepository'
import type {LabActivity} from '../domain/lab'
type State={activities:LabActivity[],loading:boolean,error:string|null}
const initial:State={activities:[],loading:true,error:null}
const Context=createContext<State>(initial)
export function LabProvider({children}:{children:ReactNode}){
 const {profile}=useProfile(),[state,setState]=useState(initial)
 useEffect(()=>{
  setState(initial);if(!profile)return
  const sub=liveQuery(()=>listLabActivities()).subscribe({next:activities=>setState({activities,loading:false,error:null}),error:()=>setState({activities:[],loading:false,error:'Lab activity could not be read. No study records were reset.'})})
  return()=>sub.unsubscribe()
 },[profile?.profileId])
 return <Context.Provider value={state}>{children}</Context.Provider>
}
export const useLab=()=>useContext(Context)
