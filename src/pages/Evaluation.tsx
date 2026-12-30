import {useEffect,useMemo,useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowLeft,Download} from 'lucide-react'
import {liveQuery} from 'dexie'
import {Panel,PageHeading,Notice} from '../components/UI'
import {EvaluationFeedback} from '../components/EvaluationFeedback'
import {FeedbackRecovery} from '../components/FeedbackRecovery'
import {evaluateLearning,validDay,type LearningEvaluation,type WindowDays} from '../domain/evaluation'
import type {SubjectFilter} from '../domain/analytics'
import {useStudy} from '../storage/StudyContext'
import {listFeedback,deleteFeedback,feedbackCategories,type FeedbackEntry} from '../storage/evaluationRepository'
import {miniPlan} from '../domain/examPlan'

const pct=(value:number|null)=>value===null?'—':value+'%'
const duration=(seconds:number)=>Math.round(seconds/60*10)/10+' min'
const ratingLabel=(n:number|null)=>n===null?'Not rated':n+'/5 helpfulness'
const levels={F:'Foundation',I:'Intermediate','I/stretch':'Intermediate / stretch',A:'Advanced'}
function PeriodCard({title,p}:{title:string,p:LearningEvaluation['recent']}){
 return <div className="analytics-tile evaluation-period"><h3>{title}</h3><p className="helper-text">{p.from} to {p.to}</p>
 <strong>{pct(p.fresh.accuracy)}</strong><p>{p.fresh.correct} / {p.fresh.total} first-assigned independent answers correct</p>
 <dl className="status-list"><div><dt>Repeat answers</dt><dd>{p.repeated.correct}/{p.repeated.total} correct</dd></div><div><dt>Distinct questions</dt><dd>{p.distinct}</dd></div><div><dt>Active answer days</dt><dd>{p.activeDays}</dd></div><div><dt>Lessons read</dt><dd>{p.lessonsRead}</dd></div><div><dt>Objectives assessed</dt><dd>{p.objectiveSeen}/{p.objectiveTotal}</dd></div></dl></div>
}
export function Evaluation(){
 const {sessions,today,loading,error}=useStudy()
 const [subject,setSubject]=useState<SubjectFilter>('all'),[days,setDays]=useState<WindowDays>(7),[end,setEnd]=useState(today)
 const [notes,setNotes]=useState<FeedbackEntry[]>([]),[journalLoading,setJournalLoading]=useState(true),[journalError,setJournalError]=useState('')
 const [shown,setShown]=useState(10),[remove,setRemove]=useState<string|null>(null),[message,setMessage]=useState(''),[actionError,setActionError]=useState('')
 const active=sessions.some(s=>s.kind==='exam'&&s.status==='active')
 useEffect(()=>{
  if(active)return
  setJournalLoading(true);setJournalError('')
  const sub=liveQuery(()=>listFeedback()).subscribe({next(rows){setNotes(rows);setJournalLoading(false);setJournalError('')},error(){setJournalLoading(false);setJournalError('Feedback journal could not be read. Your study records are unchanged.')}})
  return ()=>sub.unsubscribe()
 },[active])
 const evaluation=useMemo(()=>!loading&&!error&&!active&&validDay(end)&&end>='2000-03-01'&&end<=today?evaluateLearning(sessions,end,days,subject):null,[sessions,end,days,subject,today,loading,error,active])
 function saveReport(){
  if(!evaluation||journalLoading||journalError||active)return
  try{
   // No account or profile identifiers, raw answer options, tokens or exam
   // drafts. The report is separate from recoverable study backups.
   const recorded={format:'andcode-learning-evaluation',formatVersion:1,appVersion:'1.27.0',exportedAt:new Date().toISOString(),timeZone:'Asia/Yangon',
    scope:'Observed local/synced study history and device-local self-reported feedback. Not an independent learner trial or a pass prediction.',
    evidence:evaluation,feedback:notes}
   const url=URL.createObjectURL(new Blob([JSON.stringify(recorded,null,2)],{type:'application/json'})),a=document.createElement('a')
   a.href=url;a.download='AndCode-learning-evaluation-'+end+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
   setActionError('');setMessage('Evaluation report download requested. Keep it private and check that the file was saved.')
  }catch{setActionError('Could not export the evaluation report. No study records were changed.')}
 }
 return <><Link to="/progress" className="text-link"><ArrowLeft size={18}/> Progress</Link><PageHeading title="Learning evaluation" description="Compare your real study evidence and record what helps you learn."/>
 {active?<Notice>Learning evaluation is available after your timed test ends. No active exam answers or feedback are shown here.</Notice>:loading?<Panel><p role="status">Opening study history…</p></Panel>:error?<Panel><p role="alert">{error}</p></Panel>:<>
 <Notice>These are personal learning observations from your saved study records, not a controlled trial, official exam score, or proof of mastery. Different questions and difficulty can affect the comparison.</Notice>
 <Panel><h2>Evaluation period</h2><div className="evaluation-filters">
 <label>Subject<select aria-label="Subject" value={subject} onChange={e=>setSubject(e.target.value as SubjectFilter)}><option value="all">All subjects</option><option value="A">Subject A</option><option value="B">Subject B</option></select></label>
 <label>Days per period<select aria-label="Days per period" value={days} onChange={e=>setDays(Number(e.target.value) as WindowDays)}><option value={7}>7 days</option><option value={14}>14 days</option><option value={30}>30 days</option></select></label>
 <label>End date<input aria-label="End date" type="date" value={end} max={today} min="2000-03-01" onChange={e=>setEnd(e.target.value)}/></label></div><p className="helper-text">Two consecutive equal windows, using Yangon study dates, ending on the date selected. All saved history before each period is used to identify prior exposure.</p></Panel>
 {!evaluation?<Panel><p role="alert">Choose a valid end date up to today.</p></Panel>:<>
 <Panel><h2>Learning evidence</h2><div className="analytics-readiness"><PeriodCard title="Earlier period" p={evaluation.baseline}/><PeriodCard title="Recent period" p={evaluation.recent}/></div>
 {evaluation.freshDelta===null?<p>Insufficient first-assigned evidence for a comparison. Aim for at least {evaluation.minimumFirstAssigned} first-assigned answers in each period.</p>:<p>Observed first-assigned accuracy difference: <strong>{evaluation.freshDelta>0?'+':''}{evaluation.freshDelta} percentage points</strong>. Samples are not equivalent test forms.</p>}
 <p className="helper-text">First-assigned means the question ID was first allocated in the recorded history of this profile, not that it was unseen elsewhere. Review, unanswered assignments and older question versions count as prior exposure; only submitted current-version independent answers count in scores.</p>
 <div className="divider"/><h3>Repeated question evidence</h3><p>{evaluation.recent.paired.total} question versions answered both before and during the recent period.</p><p>{evaluation.recent.paired.improved} corrected · {evaluation.recent.paired.regressed} regressed · {evaluation.recent.paired.unchanged} unchanged. The most recent answer in each interval is used; repeats may reflect familiarity.</p>
 </Panel>
 <Panel><h2>Difficulty evidence</h2><p>First-assigned answers by author-estimated difficulty. Not a measured difficulty calibration.</p>{evaluation.recent.byDifficulty.map((r,i)=><div key={r.level} className="analytics-row"><div><strong>{levels[r.level as keyof typeof levels]}</strong><p>Earlier: {evaluation.baseline.byDifficulty[i].correct}/{evaluation.baseline.byDifficulty[i].total} correct · {pct(evaluation.baseline.byDifficulty[i].accuracy)}</p><p>Recent: {r.correct}/{r.total} correct · {pct(r.accuracy)}</p></div></div>)}</Panel>
 <Panel><h2>Objective coverage</h2><p>{evaluation.observedQuestionIds} / {evaluation.bankQuestions} current question IDs answered independently through {end}. Unassessed objectives are evidence gaps, not established weaknesses.</p>{evaluation.objectiveGaps.length===0?<p>No unassessed objectives found in this filter.</p>:evaluation.objectiveGaps.slice(0,5).map(g=><div key={g.id} className="coverage-row"><div><strong>{g.title}</strong><span>{g.seen}/{g.total} assessed</span></div><progress value={g.seen} max={g.total} aria-label={g.title+' objective coverage'}/><Link className="text-link" to={'/learn/module/'+g.id}>Study topic</Link><Link className="text-link" to={'/practice?module='+g.id}>Practise topic</Link></div>)}<Link className="text-link" to="/progress">See all topic performance and recommendations</Link></Panel>
 <Panel><h2>Timed rehearsal evidence</h2><p>{evaluation.baseline.timed.length} earlier · {evaluation.recent.timed.length} recent completed tests. Review comparable formats; no official passing prediction.</p>{evaluation.recent.timed.length===0?<p>No completed timed tests in the recent period.</p>:evaluation.recent.timed.slice(0,6).map(e=><div className="analytics-row" key={e.id}><div><Link className="text-link" to={'/exams/session/'+e.id}>{miniPlan(e.planId)?.title} · {e.day}</Link><p>{e.correct}/{e.total} correct · {e.total-e.answered} unanswered · {duration(e.elapsed)} elapsed</p><p>{e.fresh===null?'Prior assignment unknown':e.freshCorrect+'/'+e.fresh+' correct on not previously assigned questions'}{!e.current?' · Older question versions':''}</p></div></div>)}<Link to="/exams" className="text-link">Open timed practice</Link></Panel>
 </>}
 <Panel><h2>Study feedback journal</h2><p>Record what was clear, confusing, inaccurate or difficult. Entries are stored only in this browser and are not included in the normal study backup or Firebase synchronization. Export from each device before clearing browser data.</p>
 <EvaluationFeedback target={{kind:'general',id:'learning-evaluation',version:'1.27.0',title:'General learning experience'}} label="Add study feedback"/>
 {journalLoading?<p role="status">Opening feedback journal…</p>:journalError?<p role="alert">{journalError}</p>:<>
 <p>{notes.length} {notes.length===1?'entry':'entries'} on this device.</p>
 {notes.slice(0,shown).map(n=><div className="analytics-row evaluation-note" key={n.id}><div><strong>{n.target.title}</strong><p className="helper-text">{n.target.id} · v{n.target.version} · {new Date(n.createdAt).toLocaleString('en-GB',{timeZone:'Asia/Yangon'})}</p><p>{feedbackCategories.find(c=>c[0]===n.category)?.[1]} · {ratingLabel(n.rating)}</p><p className="evaluation-note-text">{n.note}</p>
 {remove===n.id?<div className="button-row"><button className="button secondary small" onClick={()=>setRemove(null)}>Cancel</button><button className="button secondary small" onClick={async()=>{try{await deleteFeedback(n.id);setRemove(null);setActionError('');setMessage('Feedback entry removed.')}catch{setActionError('Could not remove the feedback entry.')}}}>Confirm remove</button></div>:<button className="button secondary small" onClick={()=>setRemove(n.id)}>Remove entry</button>}</div></div>)}
 {notes.length>shown&&<button className="button secondary" onClick={()=>setShown(n=>n+10)}>Show more feedback</button>}
 </>}
 <FeedbackRecovery unavailable={journalLoading||!!journalError}/><div className="divider"/><h3>Export evaluation report</h3><p>Includes the selected-period evidence and all local feedback entries. Only feedback entries can be recovered from this report; it is not a study restore file. Your notes may contain private information.</p><button className="button primary" disabled={!evaluation||journalLoading||!!journalError} onClick={saveReport}><Download size={18}/> Export evaluation JSON</button>{actionError&&<p role="alert">{actionError}</p>}{message&&<p role="status">{message}</p>}</Panel>
 </>}
 </>
}
