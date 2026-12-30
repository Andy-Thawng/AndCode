import {useState,useRef,useLayoutEffect} from 'react'
import {Link} from 'react-router-dom'
import {useStudy} from '../storage/StudyContext'
import {act,type Action} from '../storage/studyRepository'
import {type StudySession,resumeUrl,unfinished} from '../domain/study'
import {Panel,Notice} from './UI'
export function useSessionAction(){
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const lock=useRef(false),{commit}=useStudy()
 async function run(s:StudySession,a:Action,after?:()=>void){
  if(lock.current)return
  lock.current=true;setBusy(true);setError('')
  try{commit(await act(s.id,s.revision,a,undefined,s.profileId));after?.()}catch(e){setError(e instanceof Error?e.message:'Study state could not be saved. Try again.') }
  finally{lock.current=false;setBusy(false)}
 }
 return {busy,error,run}
}
export function SessionList({sessions}:{sessions:StudySession[]}){
 const rows=sessions.filter(unfinished)
 if(!rows.length)return null
 return <Panel><h2>Continue studying</h2><div className="lesson-list">{rows.map(s=><Link className="lesson-row" key={s.id} to={resumeUrl(s)}><div><strong>{s.kind==='learn'?s.pilot.title:(s.kind==='exam'?'Timed pilot test':s.mode==='review'?'Pilot review':'Pilot practice')+' · '+s.slots.length+' questions'}</strong><p>{s.kind==='learn'?'Section '+(s.position+1)+' of '+(s.pilot.sections.length+3):'Question '+(s.position+1)+' of '+s.slots.length} · {s.kind==='exam'?'Clock running':s.status==='paused'?'Paused':'Saved'}</p></div><span className="status-tag">Resume</span></Link>)}</div></Panel>
}
export function StudyWarning(){return <Notice>Pilot mode · Author-checked drafts awaiting independent review. Saved activity is separate from released exam-preparation metrics.</Notice>}
export function ProgressLine({value,max,label}:{value:number,max:number,label:string}){return <div className="study-progress"><div><strong>{label}</strong><span>{value} / {max}</span></div><progress value={value} max={max} aria-label={label}/></div>}

// Focus only after a saved step changes, not on a radio selection or timer tick.
// The focus target is programmatically focusable but not an extra Tab stop.
export function useStepFocus<T extends HTMLElement>(step:number,active=true){
 const target=useRef<T>(null),previous=useRef(step)
 useLayoutEffect(()=>{
  const changed=previous.current!==step
  previous.current=step
  if(changed&&active&&target.current){target.current.focus({preventScroll:true});target.current.scrollIntoView({block:'start',behavior:'instant'})}
 },[step,active])
 return target
}
