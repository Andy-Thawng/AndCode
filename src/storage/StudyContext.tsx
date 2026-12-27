import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {liveQuery} from 'dexie'
import {useProfile} from './ProfileContext'
import {listSessions} from './studyRepository'
import type {StudySession} from '../domain/study'
import {dayKey} from '../domain/preferences'
type State={sessions:StudySession[],loading:boolean,error:string|null}
const empty:State={sessions:[],loading:true,error:null}
const Context=createContext<State&{commit:(s:StudySession)=>void,today:string}>({...empty,commit:()=>{},today:dayKey()})
const sort=(rows:StudySession[])=>rows.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||a.id.localeCompare(b.id))
function merge(old:StudySession[],fresh:StudySession[]){
 const byId=new Map(old.map(s=>[s.id,s]))
 fresh.forEach(s=>{const prev=byId.get(s.id);if(!prev||s.revision>=prev.revision)byId.set(s.id,s)})
 return sort([...byId.values()])
}
export function StudyProvider({children}:{children:ReactNode}){
 const {profile}=useProfile()
 const [state,setState]=useState<State>(empty)
 const [today,setToday]=useState(dayKey)
 useEffect(()=>{const tick=()=>setToday(dayKey());const timer=window.setInterval(tick,30000);window.addEventListener('focus',tick);document.addEventListener('visibilitychange',tick);return()=>{clearInterval(timer);window.removeEventListener('focus',tick);document.removeEventListener('visibilitychange',tick)}},[])
 useEffect(()=>{
  if(!profile){setState(empty);return}
  setState(empty)
  const sub=liveQuery(()=>listSessions()).subscribe({next:sessions=>setState(prev=>({sessions:merge(prev.sessions,sessions),loading:false,error:null})),error:()=>setState({sessions:[],loading:false,error:'Study records could not be read. Nothing was reset.'})})
  return()=>sub.unsubscribe()
 },[profile?.profileId])
 function commit(row:StudySession){setState(prev=>({...prev,sessions:merge(prev.sessions,[row])}))}
 return <Context.Provider value={{...state,commit,today}}>{children}</Context.Provider>
}
export const useStudy=()=>useContext(Context)
