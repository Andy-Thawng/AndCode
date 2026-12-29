import {useState} from 'react'
import {Link,useParams,useNavigate} from 'react-router-dom'
import {ArrowLeft,BookOpen,CheckCircle2,ChevronRight,ClipboardList,LockKeyhole} from 'lucide-react'
import {Panel,PageHeading,Notice,Status,EmptyState,ExternalLink} from '../components/UI'
import {catalog,moduleById,pilotById,plannedLessonById,lessonCompletionKey,hasLessonRevision} from '../content/repository'
import type {ContentBlock,Pilot} from '../content/schema'
import {BookmarkButton} from '../components/BookmarkButton'
import {useStudy} from '../storage/StudyContext'
import {startLearning} from '../storage/studyRepository'
import {unfinished,type LearningSession} from '../domain/study'
import {ProgressLine,StudyWarning,useSessionAction} from '../components/StudyControls'
const difficultyLabels={F:'Foundation',I:'Intermediate',A:'Advanced'}
export function ContentError(){return <Panel><EmptyState icon={BookOpen} title="Content unavailable" description="The content pack did not pass validation or the requested item does not exist." action={<Link className="button secondary" to="/learn">Back to Learn</Link>}/></Panel>}
export function ModulePage(){
 const {moduleId=''}=useParams();const m=moduleById(moduleId)
 const {sessions}=useStudy();const completed=new Set(sessions.filter(s=>s.kind==='learn'&&s.status==='completed').map(s=>s.kind==='learn'?lessonCompletionKey(s.pilot.id,s.pilot.version):''))
 if(!m)return <ContentError/>
 return <><Link className="text-link" to={'/learn?subject='+m.subject}><ArrowLeft size={18}/> Learn</Link><PageHeading title={m.title} description={'Subject '+m.subject+' · '+m.lessons.length+' planned lessons'}/>
  <Panel><h2>Module overview</h2><p>Recommended prerequisites: {m.prerequisites}</p><p>Syllabus scope: {m.scope}</p></Panel>
  <Panel><h2>Lessons</h2><div className="lesson-list">{[...m.lessons].sort((a,b)=>Number(!!pilotById(b.id))-Number(!!pilotById(a.id))).map(l=><Link key={l.id} className="lesson-row" to={'/learn/lesson/'+l.id}><div><span className="quiet-label">{l.id} · {difficultyLabels[l.difficulty]}</span><strong>{l.title}</strong><p>{l.objective}</p></div><span className="lesson-row-end"><Status>{completed.has(l.id+'@'+pilotById(l.id)?.version)?'Pilot completed':pilotById(l.id)?'Pilot available':'Planned'}</Status><ChevronRight size={18}/></span></Link>)}</div></Panel>
 </>
}
export function Blocks({items}:{items:ContentBlock[]}){return <div className="content-blocks">{items.map((b,i)=>b.type==='text'?<p key={i}>{b.text}</p>:b.type==='code'?<pre key={i} className="lesson-code" tabIndex={0} aria-label="Pseudocode example"><code>{b.text}</code></pre>:b.type==='list'?<ul key={i} className="lesson-bullets">{b.items.map((t,j)=><li key={j}>{t}</li>)}</ul>:<div key={i} className="lesson-table-scroll" role="region" aria-label="Worked example table" tabIndex={0}><table className="lesson-table"><thead><tr>{b.headers.map((h,j)=><th key={j} scope="col">{h}</th>)}</tr></thead><tbody>{b.rows.map((r,j)=><tr key={j}>{r.map((c,k)=>k===0?<th scope="row" key={k}>{c}</th>:<td key={k}>{c}</td>)}</tr>)}</tbody></table></div>)}</div>}
function LearningReader({s,onComplete}:{s:LearningSession,onComplete:()=>void}){
 const {busy,error,run}=useSessionAction(),navigate=useNavigate()
 const [confirm,setConfirm]=useState(false)
 const pilot=s.pilot,last=pilot.sections.length+2,guided=last-1
 const section=pilot.sections[s.position-1]
 const command=(type:'next'|'back'|'hint'|'reveal'|'complete'|'resume')=>void run(s,{type},type==='complete'?onComplete:undefined)
 if(s.status==='completed')return <Panel><h2>Pilot lesson completed</h2><p>You have read the lesson. This is not a mastery score.</p><div className="button-row"><Link className="button primary" to={'/practice?lesson='+pilot.id}>Practice this lesson</Link><Link className="button secondary" to={'/learn/module/'+pilot.id.split('.')[0]}>Return to module</Link></div></Panel>
 return <><Panel className="reader-panel"><ProgressLine value={s.position+1} max={last+1} label="Lesson section"/><p className="helper-text">Your last saved section is restored when you return.</p>{hasLessonRevision(pilot.id,pilot.version)&&<Notice>This is your saved earlier lesson version. The latest clarification is available when you start this lesson again.</Notice>}{error&&<div role="alert" className="error-banner">{error}</div>}
 {s.status==='paused'?<><h2>Lesson paused</h2><button className="button primary" disabled={busy} onClick={()=>command('resume')}>Resume lesson</button></>:<>
 {s.position===0?<><h2>Learning objectives</h2><ul className="lesson-bullets">{pilot.objectives.map(o=><li key={o.id}>{o.text}</li>)}</ul></>:s.position===guided?<><h2>Guided exercise</h2><Blocks items={pilot.guided.prompt}/>{pilot.guided.hints.slice(0,s.hints).map((v,i)=><div className="lesson-feedback" key={i}><strong>Hint {i+1}</strong><p>{v}</p></div>)}<div className="button-row">{s.hints<pilot.guided.hints.length&&<button className="button secondary" disabled={busy} onClick={()=>command('hint')}>Show hint {s.hints+1}</button>}{!s.solution&&<button className="button primary" disabled={busy} onClick={()=>command('reveal')}>Show solution</button>}</div>{s.solution&&<div className="lesson-feedback"><strong>Solution</strong><p>{pilot.guided.solution}</p></div>}</>:s.position===last?<><h2>Summary</h2><p>{pilot.summary}</p><h3>References</h3>{pilot.sourceIds.map(id=>{const source=catalog?.sources.find(x=>x.id===id);return source?<ExternalLink key={id} href={source.url}>{source.title}</ExternalLink>:null})}<p>Original content · version {pilot.version}. Independent review pending.</p></>:section?<><h2>{section.title}</h2><Blocks items={section.blocks}/></>:null}
 <div className="button-row"><button className="button secondary" disabled={busy||s.position===0} onClick={()=>command('back')}>Previous section</button><button className="button primary" disabled={busy} onClick={()=>command(s.position===last?'complete':'next')}>{s.position===last?'Complete lesson':'Next section'}</button></div>
 </>}
 <div className="divider"/><div className="button-row">{s.status==='active'&&<button className="button secondary" disabled={busy} onClick={()=>void run(s,{type:'pause'},()=>navigate('/learn'))}>Pause and exit</button>}<button className="button secondary" disabled={busy} onClick={()=>setConfirm(v=>!v)}>Discard session</button></div>{confirm&&<div className="lesson-feedback"><p>Discard this unfinished lesson checkpoint? Previous completed lessons will be kept.</p><div className="button-row"><button className="button secondary" onClick={()=>setConfirm(false)}>Cancel</button><button className="button primary" disabled={busy} onClick={()=>void run(s,{type:'abandon'},()=>setConfirm(false))}>Confirm discard</button></div></div>}
 </Panel></>
}
function Reader({pilot}:{pilot:Pilot}){
 const {sessions,loading,error,commit,profileId}=useStudy(),[started,setStarted]=useState<string|null>(null),[busy,setBusy]=useState(false),[problem,setProblem]=useState('')
 const existing=sessions.find(s=>s.kind==='learn'&&s.pilot.id===pilot.id&&unfinished(s)) as LearningSession|undefined
 const terminal=sessions.find(s=>s.id===started&&s.kind==='learn'&&s.status==='completed') as LearningSession|undefined
 const complete=sessions.some(s=>s.kind==='learn'&&s.pilot.id===pilot.id&&lessonCompletionKey(s.pilot.id,s.pilot.version)===pilot.id+'@'+pilot.version&&s.status==='completed')
 if(existing||terminal)return <LearningReader key={(existing||terminal)!.profileId+":"+(existing||terminal)!.id} s={(existing||terminal)!} onComplete={()=>setStarted((existing||terminal)!.id)}/>
 return <Panel><h2>Learning objectives</h2><ul className="lesson-bullets">{pilot.objectives.map(o=><li key={o.id}>{o.text}</li>)}</ul><p>Recommended prerequisites: {pilot.prerequisites}</p><p>{pilot.minutes.join('–')} minutes · {pilot.scope}</p>{complete&&<Notice>Previously completed pilot lesson. You can study it again.</Notice>}{(error||problem)&&<div role="alert" className="error-banner">{error||problem}</div>}<button className="button primary" disabled={loading||busy||!!error} onClick={async()=>{setBusy(true);setProblem('');try{const row=await startLearning(pilot.id,undefined,profileId);commit(row);setStarted(row.id)}catch{setProblem('Could not start the lesson. Check local storage.')}finally{setBusy(false)}}}><BookOpen size={19}/> {complete?'Study again':'Start pilot lesson'}</button><Link className="text-link" to={'/practice?lesson='+pilot.id}>Practice pilot questions</Link><h3>References</h3>{pilot.sourceIds.map(id=>{const source=catalog?.sources.find(x=>x.id===id);return source?<ExternalLink key={id} href={source.url}>{source.title}</ExternalLink>:null})}</Panel>
}
export function LessonPage(){
 const {lessonId=''}=useParams();const entry=plannedLessonById(lessonId);const p=pilotById(lessonId)
 if(!entry)return <ContentError/>
 return <><Link className="text-link" to={'/learn/module/'+entry.module.id}><ArrowLeft size={18}/> {entry.module.title}</Link><PageHeading title={entry.lesson.title} description={entry.lesson.id+' · '+difficultyLabels[entry.lesson.difficulty]}/>
 {p?<><StudyWarning/><div className="button-row"><BookmarkButton target={{type:'lesson',targetId:p.id,version:p.version}}/>{(p.id==='A01.01'||p.id==='B02.01')&&<Link className="button secondary small" to={'/lab?tool='+(p.id==='A01.01'?'number':'trace')}>Open interactive lab</Link>}</div><Reader key={p.id} pilot={p}/></>:<Panel><EmptyState icon={LockKeyhole} title="Lesson planned" description={entry.lesson.objective}/><p>Learning material is not yet available for this lesson.</p></Panel>}</>
}
