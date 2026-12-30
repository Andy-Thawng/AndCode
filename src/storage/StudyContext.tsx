import {createContext,useContext,useEffect,useState,useMemo,useCallback,type ReactNode} from 'react'
import {liveQuery} from 'dexie'
import {useProfile} from './ProfileContext'
import {actExam} from './examRepository'
import {listSessions} from './studyRepository'
import type {StudySession} from '../domain/study'
import {dayKey} from '../domain/preferences'
type State={epoch:string|null,sessions:StudySession[],loading:boolean,error:string|null}
const empty:State={epoch:null,sessions:[],loading:true,error:null}
const Context=createContext<State&{commit:(s:StudySession)=>void,today:string,profileId?:string}>({...empty,commit:()=>{},today:dayKey()})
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
  setState({...empty,epoch:profile.profileId})
  const sub=liveQuery(()=>listSessions()).subscribe({next:sessions=>setState(prev=>({epoch:profile.profileId,sessions:merge(prev.sessions.filter(s=>s.profileId===profile.profileId),sessions.filter(s=>s.profileId===profile.profileId)),loading:false,error:null})),error:()=>setState({epoch:profile.profileId,sessions:[],loading:false,error:'Study records could not be read. Nothing was reset.'})})
  return()=>sub.unsubscribe()
 },[profile?.profileId])
 useEffect(()=>{
  const running=state.sessions.filter(s=>s.profileId===profile?.profileId&&s.kind==='exam'&&s.status==='active')
  if(!running.length)return
  let busy=false,stopped=false
  const expire=async()=>{if(busy||stopped)return;busy=true;try{for(const s of running)if(s.kind==='exam'&&Date.now()>=Date.parse(s.deadline)){const row=await actExam(s.id,s.revision,{type:'expire'},undefined,undefined,s.profileId);if(!stopped)setState(prev=>prev.epoch===row.profileId?({...prev,sessions:merge(prev.sessions,[row]),error:null}):prev)}}catch{if(!stopped)setState(prev=>({...prev,error:'Timed result could not be saved. Reopen the app to retry; expired answers cannot be edited.'}))}finally{busy=false}}
  void expire();const timer=window.setInterval(expire,1000);window.addEventListener('focus',expire);document.addEventListener('visibilitychange',expire)
  return()=>{stopped=true;clearInterval(timer);window.removeEventListener('focus',expire);document.removeEventListener('visibilitychange',expire)}
 },[state.sessions,profile?.profileId])
 const profileId=profile?.profileId
 const commit=useCallback((row:StudySession)=>{if(row.profileId===profileId)setState(prev=>prev.epoch===row.profileId?({...prev,sessions:merge(prev.sessions,[row])}):prev)},[profileId])
 const visibleSessions=useMemo(()=>state.sessions.filter(s=>s.profileId===profileId),[state.sessions,profileId])
 const value=useMemo(()=>({...state,loading:state.loading||state.epoch!==profileId,profileId,sessions:visibleSessions,commit,today}),[state,profileId,visibleSessions,commit,today])
 return <Context.Provider value={value}>{children}</Context.Provider>
}
export const useStudy=()=>useContext(Context)
