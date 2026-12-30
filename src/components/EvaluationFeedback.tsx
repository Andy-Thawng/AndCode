import {useState,useRef} from 'react'
import {useStudy} from '../storage/StudyContext'
import {addFeedback,feedbackCategories,type EvaluationTarget,type FeedbackInput} from '../storage/evaluationRepository'

export function EvaluationFeedback({target,label='Learning feedback'}:{target:EvaluationTarget,label?:string}){
 const {sessions,loading,error}=useStudy()
 const [category,setCategory]=useState<FeedbackInput['category']>('unclear'),[rating,setRating]=useState(''),[note,setNote]=useState('')
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[problem,setProblem]=useState('')
 const lock=useRef(false)
 if(loading||error||sessions.some(s=>s.kind==='exam'&&s.status==='active'))return null
 return <details className="evaluation-feedback">
 <summary>{label}</summary>
 <form className="evaluation-form" onSubmit={async e=>{
  e.preventDefault();if(lock.current||!note.trim())return
  lock.current=true;setBusy(true);setMessage('');setProblem('')
  try{await addFeedback({target,category,rating:rating?Number(rating):null,note});setNote('');setRating('');setMessage('Feedback saved on this device.')}
  catch(e){setProblem(e instanceof Error?e.message:'Could not save feedback. Your study data is unchanged.')}
  finally{lock.current=false;setBusy(false)}
 }}>
 <p className="helper-text">{target.title} · {target.id} · v{target.version}. Private to this browser; export from Progress → Learning evaluation. Do not include passwords or personal information.</p>
 <label>Observation<select aria-label="Observation" value={category} disabled={busy} onChange={e=>setCategory(e.target.value as FeedbackInput['category'])}>{feedbackCategories.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>
 <label>Helpfulness (optional)<select aria-label="Helpfulness (optional)" value={rating} disabled={busy} onChange={e=>setRating(e.target.value)}><option value="">Not rated</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}{n===1?' — not helpful':n===5?' — very helpful':''}</option>)}</select></label>
 <label>What did you notice?<textarea aria-label="What did you notice?" required value={note} maxLength={1500} rows={3} disabled={busy} onChange={e=>setNote(e.target.value)} placeholder="Describe what helped or what needs improvement."/></label>
 {problem&&<p role="alert">{problem}</p>}{message&&<p role="status">{message}</p>}
 <button type="submit" className="button secondary" disabled={busy||!note.trim()}>{busy?'Saving…':'Save feedback'}</button>
 </form></details>
}
