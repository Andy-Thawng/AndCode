import {EvaluationFeedback} from '../components/EvaluationFeedback'
import {displayRationale,revisionNotice} from '../content/feedback'
import {workedExplanation} from '../content/workedExplanations'
import {useState} from 'react'
import {Link,useNavigate,useParams,useSearchParams,useLocation} from 'react-router-dom'
import {Panel,PageHeading,Notice,EmptyState} from '../components/UI'
import {BookOpen} from 'lucide-react'
import {BookmarkButton} from '../components/BookmarkButton'
import {availableQuestions} from '../domain/review'
import {Blocks} from '../components/ContentBlocks'
import {catalog,previewCounts,revisionCounts} from '../content/repository'
import {defaultFilters,eligible,results,unfinished,type Filters,type PracticeSession} from '../domain/study'
import {useStudy} from '../storage/StudyContext'
import {startPractice} from '../storage/studyRepository'
import {ProgressLine,SessionList,StudyWarning,useSessionAction,useStepFocus} from '../components/StudyControls'
// The setup parameters are a navigation target, not a persisted session.
// Reinitialize only this setup when the URL query changes. Session routes stay intact.
export function Practice(){
 const {search}=useLocation()
 return <PracticeSetup key={search}/>
}
function PracticeSetup(){
 const {sessions,loading,error,commit,profileId}=useStudy(),navigate=useNavigate(),[params]=useSearchParams()
 const initial=params.get('lesson')??'all'
 const initialModule=params.get('module')??'all'
 const initialLesson=catalog?.pilots.find(p=>p.id===initial)
 const targetModule=catalog?.modules.find(m=>m.id===(initialLesson?initialLesson.id.split('.')[0]:initialModule))
 const [filters,setFilters]=useState<Filters>({...defaultFilters,subject:targetModule?.subject??'all',module:targetModule?.id??'all',lesson:initialLesson?.id??'all'})
 const [count,setCount]=useState('5'),[busy,setBusy]=useState(false),[problem,setProblem]=useState('')
 const [revisedOnly,setRevisedOnly]=useState(params.get('revised')==='1')
 const available=eligible(filters,revisedOnly).length
 const active=sessions.find(s=>s.kind!=='learn'&&unfinished(s))
 const history=sessions.filter((s):s is PracticeSession=>s.kind==='practice'&&s.mode!=='review'&&s.status==='completed')
 const modules=catalog?.modules.filter(m=>(filters.subject==='all'||m.subject===filters.subject)&&catalog?.pilots.some(p=>p.id.startsWith(m.id+'.')))??[]
 const lessons=catalog?.pilots.filter(p=>(filters.subject==='all'||p.id[0]===filters.subject)&&(filters.module==='all'||p.id.startsWith(filters.module+'.')))??[]
 return <><PageHeading title="Practice" description="Build problem-solving skills with original pilot questions."/><StudyWarning/><SessionList sessions={sessions.filter(s=>s.kind!=='learn')}/>
 <Panel><h2>Set up practice</h2><p>Choose from {previewCounts.questions} pilot questions. No reviewed questions have been released.</p>
 <div className="practice-filters"><label>Subject<select aria-label="Subject" value={filters.subject} onChange={e=>setFilters({...filters,subject:e.target.value as Filters['subject'],module:'all',lesson:'all'})}><option value="all">All subjects</option><option value="A">Subject A</option><option value="B">Subject B</option></select></label>
 <label>Module<select aria-label="Module" value={filters.module} onChange={e=>setFilters({...filters,module:e.target.value,lesson:'all'})}><option value="all">All modules</option>{modules.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
 <label>Lesson<select aria-label="Lesson" value={filters.lesson} onChange={e=>setFilters({...filters,lesson:e.target.value})}><option value="all">All lessons</option>{lessons.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
 <label>Difficulty<select aria-label="Difficulty" value={filters.difficulty} onChange={e=>setFilters({...filters,difficulty:e.target.value as Filters['difficulty']})}><option value="all">All levels</option><option value="F">Foundation</option><option value="I">Intermediate</option><option value="I/stretch">Intermediate / stretch</option><option value="A">Advanced</option></select></label>
 <label>Number of questions<input aria-label="Number of questions" type="number" min={1} max={Math.max(1,Math.min(100,available))} value={count} onChange={e=>setCount(e.target.value)}/></label></div>
 {revisionCounts.questions>0&&<label className="toggle-label"><input type="checkbox" checked={revisedOnly} onChange={e=>setRevisedOnly(e.target.checked)}/> Revised questions only (Phase 5.1)</label>}
 <p role="status">{available} unique questions available.</p>
 {available>100&&<p className="helper-text">Practice supports up to 100 questions per session. Use filters to study a smaller set.</p>}
 {Number(count)>100&&<Notice>Choose up to 100 questions per session.</Notice>}
 {Number(count)>available&&<Notice>Not enough matching questions. Lower the requested number or change your filters.</Notice>}
 {active&&<Notice>Finish or resume your unfinished practice, review or timed session before starting another.</Notice>}{(error||problem)&&<div role="alert" className="error-banner">{error||problem}</div>}
 <button className="button primary" disabled={loading||busy||!!active||!!error||!Number.isInteger(Number(count))||Number(count)<1||(Number(count)>available||Number(count)>100)} onClick={async()=>{setBusy(true);setProblem('');try{const s=await startPractice(filters,Number(count),undefined,profileId,revisedOnly);commit(s);navigate('/practice/session/'+s.id)}catch(e){setProblem(e instanceof Error?e.message:'Unable to start practice.')}finally{setBusy(false)}}}>Start pilot practice</button></Panel>
 {history.length>0&&<Panel><h2>Past practice sessions</h2><div className="lesson-list">{history.map(s=><Link key={s.id} to={'/practice/session/'+s.id} className="lesson-row"><div><strong>{results(s).correct} / {s.slots.length} correct</strong><p>{new Date(s.updatedAt).toLocaleString('en-GB',{timeZone:'Asia/Yangon'})}</p></div><span className="status-tag">Results</span></Link>)}</div></Panel>}
 <Link className="text-link" to="/lab">Interactive Lab</Link></>
}
function Feedback({slot}:{slot:PracticeSession['slots'][number]}){
 const q=slot.question
 return <div className="lesson-feedback answer-feedback"><strong className={'answer-outcome '+(slot.skipped?'neutral':slot.answer?.correct?'correct':'incorrect')} role="status">{slot.skipped?'Skipped':slot.answer?.correct?'Correct':'Incorrect'}</strong><p>Correct answer: {q.options.find(o=>o.id===q.correctOptionId)?.text}</p><p>{displayRationale(q)}</p>{workedExplanation(q)&&<p><strong>Step-by-step working:</strong> {workedExplanation(q)}</p>}{revisionNotice(q)&&<p className="helper-text">{revisionNotice(q)}</p>}<ul className="lesson-bullets">{slot.optionOrder.map((id,i)=>{const o=q.options.find(v=>v.id===id)!;return <li key={id}><strong>{String.fromCharCode(65+i)}. {o.text}{id===q.correctOptionId?' (correct)':''}:</strong> {o.explanation}</li>})}</ul><Link to={'/learn/lesson/'+q.lessonId} className="text-link">Review related lesson</Link><EvaluationFeedback key={q.id+'@'+q.version} target={{kind:'question',id:q.id,version:q.version,title:'Question '+q.id}} label="Question feedback"/></div>
}
function Results({s}:{s:PracticeSession}){
 const r=results(s),review=s.mode==='review'
 return <><PageHeading title={review?'Pilot review results':'Pilot practice results'} description="Saved results · not an exam readiness score"/><StudyWarning/><div className="metric-grid"><Panel className="metric"><span>Correct / total</span><strong>{r.correct} / {r.total}</strong><p>{r.raw}% overall</p></Panel><Panel className="metric"><span>Answered accuracy</span><strong>{r.accuracy===null?'—':r.accuracy+'%'}</strong><p>{r.answered} answered</p></Panel><Panel className="metric"><span>Incorrect / skipped</span><strong>{r.incorrect} / {r.unanswered}</strong></Panel></div><Panel><h2>Question breakdown</h2>{s.slots.map((slot,i)=><details key={slot.question.id} className="study-detail"><summary>Question {i+1} · {slot.skipped?'Skipped':slot.answer?.correct?'Correct':'Incorrect'}</summary><Blocks items={slot.question.stem}/><p>Selected: {slot.question.options.find(o=>o.id===slot.answer?.optionId)?.text??'None'}</p><Feedback slot={slot}/><BookmarkButton target={{type:'question',targetId:slot.question.id,version:slot.question.version}} available={availableQuestions().some(q=>q.id===slot.question.id&&q.version===slot.question.version)}/></details>)}</Panel><Link className="button primary" to={review?'/review':'/practice'}>{review?'Back to review':'New practice'}</Link></>
}
function ActivePractice({s}:{s:PracticeSession}){
 const {busy,error,run}=useSessionAction(),navigate=useNavigate(),[confirm,setConfirm]=useState(false)
 const slot=s.slots[s.position],q=slot.question,locked=!!slot.answer||slot.skipped,review=s.mode==='review',back=review?'/review':'/practice'
 const stepFocus=useStepFocus<HTMLFieldSetElement>(s.position,s.status==='active')
 return <><PageHeading title={review?'Pilot review':'Pilot practice'} description="Untimed · saved on this device"/><StudyWarning/><Panel className="reader-panel"><ProgressLine value={s.position+1} max={s.slots.length} label="Question"/>{error&&<div className="error-banner" role="alert">{error}</div>}
 {s.status==='paused'?<><h2>{review?'Review paused':'Practice paused'}</h2><button disabled={busy} className="button primary" onClick={()=>void run(s,{type:'resume'})}>{review?'Resume review':'Resume practice'}</button></>:<><section className="preview-question"><fieldset ref={stepFocus} tabIndex={-1} className="reader-step"><legend>Question {s.position+1} · {q.duration}</legend><Blocks items={q.stem}/><div className="choice-list">{slot.optionOrder.map((id,i)=>{const o=q.options.find(v=>v.id===id)!;return <label className={'choice-row '+(slot.selected===id?'chosen':'')} key={id}><input type="radio" name={q.id} disabled={busy||locked} checked={slot.selected===id} onChange={()=>void run(s,{type:'select',optionId:id})}/><span>{String.fromCharCode(65+i)}. {o.text}</span></label>})}</div></fieldset>
 <BookmarkButton target={{type:'question',targetId:q.id,version:q.version}} available={availableQuestions().some(v=>v.id===q.id&&v.version===q.version)}/>
 {locked?<><Feedback slot={slot}/><button className="button primary" disabled={busy} onClick={()=>void run(s,{type:'next'})}>{s.position===s.slots.length-1?(review?'Finish review':'Finish practice'):'Next question'}</button></>:<div className="button-row"><button className="button primary" disabled={busy||!slot.selected} onClick={()=>void run(s,{type:'submit'})}>Submit answer</button><button className="button secondary" disabled={busy} onClick={()=>void run(s,{type:'skip'})}>Skip question</button></div>}</section></>}
 <div className="divider"/><div className="button-row">{s.status==='active'&&<button className="button secondary" disabled={busy} onClick={()=>void run(s,{type:'pause'},()=>navigate(back))}>Pause and exit</button>}<button className="button secondary" disabled={busy} onClick={()=>setConfirm(v=>!v)}>Discard session</button></div>{confirm&&<div className="lesson-feedback"><p>End this session? Submitted answers remain in pilot history; unanswered items will not count.</p><div className="button-row"><button className="button secondary" onClick={()=>setConfirm(false)}>Cancel</button><button className="button primary" disabled={busy} onClick={()=>void run(s,{type:'abandon'},()=>navigate(back))}>Confirm discard</button></div></div>}</Panel></>
}
export function PracticeSessionPage(){
 const {sessionId}=useParams(),{sessions,loading,error}=useStudy(),reviewRoute=useLocation().pathname.startsWith('/review/')
 const s=sessions.find((v):v is PracticeSession=>v.id===sessionId&&v.kind==='practice')
 if(loading)return <Panel><p role="status">Opening saved practice…</p></Panel>
 if(!s||error||s.status==='abandoned'||(s.mode==='review')!==reviewRoute)return <Panel><EmptyState icon={BookOpen} title={reviewRoute?'Review unavailable':'Practice unavailable'} description={error??'This session is missing or was discarded.'} action={<Link className="button secondary" to={reviewRoute?'/review':'/practice'}>{reviewRoute?'Back to Review':'Back to Practice'}</Link>}/></Panel>
 return s.status==='completed'?<Results s={s}/>:<ActivePractice key={s.profileId+":"+s.id} s={s}/>
}
