import { BookOpen, Search, Cpu, ClipboardCheck, BriefcaseBusiness, CodeXml, FlaskConical, Binary, Workflow, BrainCircuit, RotateCcw, Bookmark, ListChecks, GraduationCap, ChartNoAxesCombined, ArrowRight, Clock } from 'lucide-react'
import { useSearchParams,Link } from 'react-router-dom'
import { useState } from 'react'
import {useLab} from '../storage/LabContext'
import {useStudy} from '../storage/StudyContext'
import {metrics} from '../domain/study'
import {reviewStats} from '../domain/review'
import {SessionList,StudyWarning} from '../components/StudyControls'
import { catalog, pilotById, previewCounts, questionCandidates } from '../content/repository'
import { ContentError } from './Content'
import { tracks, planned, examPlans } from '../domain/planning'
import { PageHeading, Panel, EmptyState, Status, TextLink, SectionHeading, ExternalLink, Notice } from '../components/UI'

const trackIcons={technology:Cpu,management:ClipboardCheck,strategy:BriefcaseBusiness,applied:CodeXml}
export function Learn(){
 const [params,setParams]=useSearchParams()
 const {sessions}=useStudy()
 const completed=metrics(sessions).completedIds
 const subject=params.get('subject')==='B'?'B':'A'
 const [query,setQuery]=useState(''),[availableOnly,setAvailableOnly]=useState(true)
 const needle=query.trim().toLowerCase()
 if(!catalog)return <><PageHeading title="Learn"/><ContentError/></>
 const modules=catalog.modules.filter(m=>m.subject===subject)
 const matching=modules.filter(m=>(!availableOnly||m.lessons.some(l=>pilotById(l.id)))&&(!needle||[m.id,m.title,...m.lessons.filter(l=>!availableOnly||pilotById(l.id)).flatMap(l=>[l.id,l.title,l.objective])].some(v=>v.toLowerCase().includes(needle))))
 return <><PageHeading title="Learn" description="Browse the ITPEC FE study plan and preview pilot lessons."/>
  <SessionList sessions={sessions.filter(s=>s.kind==='learn')}/><Panel className="catalog-top"><div><strong>{previewCounts.lessons}</strong><p>Pilot previews</p></div><div><strong>{planned.modules}</strong><p>Planned modules</p></div><div><strong>{planned.lessons}</strong><p>Planned lessons</p></div></Panel>
  <Notice>{previewCounts.lessons} pilot lessons and {previewCounts.questions} original questions available. Independently reviewed content remains pending; pilot activity does not count toward mastery.</Notice>
  <div className="filter-row"><div className="segmented" role="group" aria-label="Subject selection">{(['A','B'] as const).map(s=><button key={s} aria-pressed={subject===s} onClick={()=>setParams({subject:s})}>Subject {s}</button>)}</div><label className="search-control"><Search size={19}/><span className="sr-only">Search study tracks</span><input value={query} placeholder="Search modules or lessons" onChange={e=>setQuery(e.target.value)}/></label></div>
  <label className="toggle-label"><input type="checkbox" checked={availableOnly} onChange={e=>setAvailableOnly(e.target.checked)}/> Show modules with available lessons only</label>
  <SectionHeading title={subject==='A'?'Fundamental knowledge':'Applied skills'}/>
  {tracks.filter(t=>t.subject===subject).map(t=>{const list=matching.filter(m=>m.track===t.id);const Icon=trackIcons[t.id];return list.length>0&&<Panel key={t.id}><div className="panel-top"><span className="feature-icon"><Icon size={23}/></span><h2>{t.name}</h2></div><div className="lesson-list">{list.map(m=><div key={m.id}><Link className="lesson-row" to={'/learn/module/'+m.id}><div><span className="quiet-label">{m.id} · {m.lessons.length} lessons</span><strong>{m.title}</strong></div><span className="lesson-row-end"><Status>{m.lessons.some(l=>pilotById(l.id))?m.lessons.filter(l=>completed.includes(l.id)).length+' / '+m.lessons.filter(l=>pilotById(l.id)).length+' read':'Planned'}</Status><ArrowRight size={18}/></span></Link>{needle&&m.lessons.filter(l=>(!availableOnly||pilotById(l.id))&&[l.id,l.title,l.objective].some(v=>v.toLowerCase().includes(needle))).map(l=><Link key={l.id} className="search-result" to={'/learn/lesson/'+l.id}>{l.title} · {pilotById(l.id)?'Pilot preview':'Planned'}</Link>)}</div>)}</div></Panel>})}
  {!matching.length&&<Panel><EmptyState icon={Search} title="No matching tracks" description="Try another search term or switch subjects."/></Panel>}
  <Link className="feature-link" to="/lab"><FlaskConical size={22}/><div><strong>Interactive Lab</strong><span>Number systems and pseudocode tools</span></div><ArrowRight size={19}/></Link>
 </>
}
export function Progress(){
 const {sessions,loading,error,today}=useStudy(),m=metrics(sessions,today),review=reviewStats(sessions,today)
 const lab=useLab()
 const timed=sessions.filter(s=>s.kind==='exam'&&s.status==='completed').length
 const pct=(n:number|null)=>n===null?'—':n+'%'
 return <><PageHeading title="Progress" description="Track learning evidence without overstating exam readiness."/>
 <Panel><h2>Released curriculum</h2><p>No independently reviewed lessons or questions have been released yet.</p><div className="metric-grid"><div><p>Lessons completed</p><strong>0 / 181 planned</strong></div><div><p>Independent answers</p><strong>0</strong></div><div><p>Accuracy</p><strong>—</strong></div></div>{tracks.map(t=><div key={t.id} className="coverage-row"><div><strong>{t.name}</strong><span>0 / {t.lessons} planned</span></div><progress value={0} max={t.lessons} aria-label={t.name+' planned coverage'}/></div>)}</Panel>
 <StudyWarning/>{loading?<Panel><p role="status">Opening study history…</p></Panel>:error?<Panel><p role="alert">{error}</p></Panel>:<>
 <div className="metric-grid"><Panel className="metric"><BookOpen size={22}/><span>Pilot lessons completed</span><strong>{m.completed} / {previewCounts.lessons}</strong></Panel><Panel className="metric"><ListChecks size={22}/><span>Pilot answers</span><strong>{m.answered}</strong><p>{m.distinct} distinct question versions</p></Panel><Panel className="metric"><ChartNoAxesCombined size={22}/><span>First-attempt pilot accuracy</span><strong>{pct(m.firstAccuracy)}</strong><p>Latest: {pct(m.latestAccuracy)}</p></Panel></div>
 <Panel><h2>Timed practice</h2><p>{timed} completed pilot timed tests · submitted answers included in pilot activity only.</p><Link className="text-link" to="/exams">Open timed practice</Link></Panel><Panel><h2>Pilot review progress</h2><p>{review.reviewAnswers} review answers · {review.corrected} previously missed question versions now answered correctly · {review.mistakes} unresolved current mistakes · {review.due} due for repetition.</p><Link className="text-link" to="/review">Open review</Link></Panel><Panel><h2>Pilot activity</h2><p>{m.today} unique questions answered today · {m.days} active practice days</p><p className="helper-text">Repeats count as additional attempts, but only once per question ID per study day. First and latest accuracy use distinct question versions. Reading completion is not mastery.</p></Panel>
 <Panel><h2>Guided lab activity</h2><p>{lab.loading?'Opening lab history…':lab.error?'Lab activity unavailable.':lab.activities.length+' recorded guided exercises · not included in independent question counts.'}</p><Link className="text-link" to="/lab">Open Interactive Lab</Link></Panel><Panel><h2>Pilot module progress</h2>{catalog?.pilots.map(p=>{const attempts=m.attempts.filter(a=>a.lessonId===p.id),current=questionCandidates('all','all',p.id),currentKeys=new Set(current.map(q=>q.id+'@'+q.version)),distinct=new Set(attempts.map(a=>a.key)).size,covered=new Set(attempts.filter(a=>currentKeys.has(a.key)).map(a=>a.key)).size;return <div className="coverage-row" key={p.id}><div><Link to={'/learn/lesson/'+p.id} className="text-link">{p.title}</Link><span>{m.completedIds.includes(p.id)?'Read':'Not completed'}</span></div><progress aria-label={p.title+' question coverage'} value={covered} max={current.length}/><p>{distinct} question versions answered · {attempts.length} attempts</p></div>})}</Panel>
 </>}</>
}
