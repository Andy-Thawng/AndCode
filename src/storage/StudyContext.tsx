import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {liveQuery} from 'dexie'
import {useProfile} from './ProfileContext'
import {actExam} from './examRepository'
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
 useEffect(()=>{
  const running=state.sessions.filter(s=>s.kind==='exam'&&s.status==='active')
  if(!running.length)return
  let busy=false,stopped=false
  const expire=async()=>{if(busy||stopped)return;busy=true;try{for(const s of running)if(s.kind==='exam'&&Date.now()>=Date.parse(s.deadline)){const row=await actExam(s.id,s.revision,{type:'expire'});if(!stopped)setState(prev=>({...prev,sessions:merge(prev.sessions,[row]),error:null}))}}catch{if(!stopped)setState(prev=>({...prev,error:'Timed result could not be saved. Reopen the app to retry; expired answers cannot be edited.'}))}finally{busy=false}}
  void expire();const timer=window.setInterval(expire,1000);window.addEventListener('focus',expire);document.addEventListener('visibilitychange',expire)
  return()=>{stopped=true;clearInterval(timer);window.removeEventListener('focus',expire);document.removeEventListener('visibilitychange',expire)}
 },[state.sessions])
 function commit(row:StudySession){setState(prev=>({...prev,sessions:merge(prev.sessions,[row])}))}
 return <Context.Provider value={{...state,commit,today}}>{children}</Context.Provider>
}
export const useStudy=()=>useContext(Context)
