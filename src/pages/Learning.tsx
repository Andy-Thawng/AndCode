import { BookOpen, Search, Cpu, ClipboardCheck, BriefcaseBusiness, CodeXml, FlaskConical, Binary, Workflow, BrainCircuit, RotateCcw, Bookmark, ListChecks, GraduationCap, ChartNoAxesCombined, ArrowRight, Clock } from 'lucide-react'
import { useSearchParams,Link } from 'react-router-dom'
import { useState } from 'react'
import {useStudy} from '../storage/StudyContext'
import {metrics} from '../domain/study'
import {SessionList,StudyWarning} from '../components/StudyControls'
import { catalog, pilotById, previewCounts } from '../content/repository'
import { ContentError } from './Content'
import { tracks, planned, examPlans } from '../domain/planning'
import { PageHeading, Panel, EmptyState, Status, TextLink, SectionHeading, ExternalLink, Notice } from '../components/UI'

const trackIcons={technology:Cpu,management:ClipboardCheck,strategy:BriefcaseBusiness,applied:CodeXml}
export function Learn(){
 const [params,setParams]=useSearchParams()
 const {sessions}=useStudy()
 const completed=metrics(sessions).completedIds
 const subject=params.get('subject')==='B'?'B':'A'
 const [query,setQuery]=useState('')
 const needle=query.trim().toLowerCase()
 if(!catalog)return <><PageHeading title="Learn"/><ContentError/></>
 const modules=catalog.modules.filter(m=>m.subject===subject)
 const matching=modules.filter(m=>!needle||[m.id,m.title,...m.lessons.flatMap(l=>[l.id,l.title,l.objective])].some(v=>v.toLowerCase().includes(needle)))
 return <><PageHeading title="Learn" description="Browse the ITPEC FE study plan and preview pilot lessons."/>
  <SessionList sessions={sessions.filter(s=>s.kind==='learn')}/><Panel className="catalog-top"><div><strong>{previewCounts.lessons}</strong><p>Pilot previews</p></div><div><strong>{planned.modules}</strong><p>Planned modules</p></div><div><strong>{planned.lessons}</strong><p>Planned lessons</p></div></Panel>
  <Notice>3 pilot drafts available for preview; 0 released lessons and 0 released practice questions. Preview activity does not count toward mastery.</Notice>
  <div className="filter-row"><div className="segmented" role="group" aria-label="Subject selection">{(['A','B'] as const).map(s=><button key={s} aria-pressed={subject===s} onClick={()=>setParams({subject:s})}>Subject {s}</button>)}</div><label className="search-control"><Search size={19}/><span className="sr-only">Search study tracks</span><input value={query} placeholder="Search modules or lessons" onChange={e=>setQuery(e.target.value)}/></label></div>
  <SectionHeading title={subject==='A'?'Fundamental knowledge':'Applied skills'}/>
  {tracks.filter(t=>t.subject===subject).map(t=>{const list=matching.filter(m=>m.track===t.id);const Icon=trackIcons[t.id];return list.length>0&&<Panel key={t.id}><div className="panel-top"><span className="feature-icon"><Icon size={23}/></span><h2>{t.name}</h2></div><div className="lesson-list">{list.map(m=><div key={m.id}><Link className="lesson-row" to={'/learn/module/'+m.id}><div><span className="quiet-label">{m.id} · {m.lessons.length} lessons</span><strong>{m.title}</strong></div><span className="lesson-row-end"><Status>{m.lessons.some(l=>completed.includes(l.id))?'Pilot completed':m.lessons.some(l=>pilotById(l.id))?'Pilot available':'Planned'}</Status><ArrowRight size={18}/></span></Link>{needle&&m.lessons.filter(l=>[l.id,l.title,l.objective].some(v=>v.toLowerCase().includes(needle))).map(l=><Link key={l.id} className="search-result" to={'/learn/lesson/'+l.id}>{l.title} · {pilotById(l.id)?'Pilot preview':'Planned'}</Link>)}</div>)}</div></Panel>})}
  {!matching.length&&<Panel><EmptyState icon={Search} title="No matching tracks" description="Try another search term or switch subjects."/></Panel>}
  <Link className="feature-link" to="/lab"><FlaskConical size={22}/><div><strong>Interactive Lab</strong><span>Number systems and pseudocode tools</span></div><ArrowRight size={19}/></Link>
 </>
}
export function Review(){return <><PageHeading title="Review" description="Revisit due questions, mistakes and saved items."/><div className="metric-grid">{[{name:'Due',icon:RotateCcw},{name:'Mistakes',icon:ListChecks},{name:'Bookmarks',icon:Bookmark}].map(m=><Panel key={m.name} className="metric"><m.icon size={21}/><span>{m.name}</span><strong>0</strong></Panel>)}</div><Panel><EmptyState icon={RotateCcw} title="Nothing to review" description="Your review queue will populate after you complete independent practice." action={<Link to="/practice" className="button secondary">Go to practice</Link>}/></Panel></>}
export function Exams(){return <><PageHeading title="Exams" description="Prepare for the ITPEC FE examination format."/><div className="subject-grid">{examPlans.map(e=><Panel key={e.subject} className="exam-card"><div className="panel-top"><span className="feature-icon"><GraduationCap size={23}/></span><Status>Planned</Status></div><h2>{e.title}</h2><p>{e.description}</p><div className="exam-facts"><span><ListChecks size={18}/> {e.questions} questions</span><span><Clock size={18}/> {e.minutes} min</span></div></Panel>)}</div><Panel><EmptyState icon={GraduationCap} title="No mock exams available" description="Mini mock exams will be implemented after the reviewed question bank. Full mocks are planned for a later release."/></Panel><Panel className="resource-panel"><h2>Official resources</h2><p>View ITPEC's official past papers and answer keys. AndCode has not imported these papers.</p><ExternalLink href="https://itpec.org/pastexamqa/fe.html">ITPEC FE archive</ExternalLink></Panel></>}
export function Lab(){return <><PageHeading title="Interactive Lab" description="Explore concepts through guided, bounded exercises."/><div className="subject-grid">{[{title:'Number systems',desc:'Convert between binary, decimal, octal and hexadecimal.',icon:Binary},{title:'Pseudocode trace',desc:'Follow scalar variables and assignments step by step.',icon:Workflow}].map(t=><Panel key={t.title} className="track-card"><div className="panel-top"><span className="feature-icon"><t.icon size={24}/></span><Status>Planned</Status></div><h2>{t.title}</h2><p>{t.desc}</p></Panel>)}</div><Notice>These tools are scheduled for Phase 3.5. No arbitrary code execution or paid service is required.</Notice><TextLink to="/learn">Return to Learn</TextLink></>}
export function Progress(){
 const {sessions,loading,error,today}=useStudy(),m=metrics(sessions,today)
 const pct=(n:number|null)=>n===null?'—':n+'%'
 return <><PageHeading title="Progress" description="Track learning evidence without overstating exam readiness."/>
 <Panel><h2>Released curriculum</h2><p>No independently reviewed lessons or questions have been released yet.</p><div className="metric-grid"><div><p>Lessons completed</p><strong>0 / 181 planned</strong></div><div><p>Independent answers</p><strong>0</strong></div><div><p>Accuracy</p><strong>—</strong></div></div>{tracks.map(t=><div key={t.id} className="coverage-row"><div><strong>{t.name}</strong><span>0 / {t.lessons} planned</span></div><progress value={0} max={t.lessons} aria-label={t.name+' planned coverage'}/></div>)}</Panel>
 <StudyWarning/>{loading?<Panel><p role="status">Opening study history…</p></Panel>:error?<Panel><p role="alert">{error}</p></Panel>:<>
 <div className="metric-grid"><Panel className="metric"><BookOpen size={22}/><span>Pilot lessons completed</span><strong>{m.completed} / 3</strong></Panel><Panel className="metric"><ListChecks size={22}/><span>Pilot answers</span><strong>{m.answered}</strong><p>{m.distinct} distinct question versions</p></Panel><Panel className="metric"><ChartNoAxesCombined size={22}/><span>First-attempt pilot accuracy</span><strong>{pct(m.firstAccuracy)}</strong><p>Latest: {pct(m.latestAccuracy)}</p></Panel></div>
 <Panel><h2>Pilot activity</h2><p>{m.today} unique questions answered today · {m.days} active practice days</p><p className="helper-text">Repeats count as additional attempts, but only once per question ID per study day. First and latest accuracy use distinct question versions. Reading completion is not mastery.</p></Panel>
 <Panel><h2>Pilot module progress</h2>{catalog?.pilots.map(p=>{const attempts=m.attempts.filter(a=>a.lessonId===p.id),distinct=new Set(attempts.map(a=>a.key)).size;return <div className="coverage-row" key={p.id}><div><Link to={'/learn/lesson/'+p.id} className="text-link">{p.title}</Link><span>{m.completedIds.includes(p.id)?'Read':'Not completed'}</span></div><progress aria-label={p.title+' question coverage'} value={Math.min(distinct,p.questions.length)} max={p.questions.length}/><p>{distinct} question versions answered · {attempts.length} attempts</p></div>})}</Panel>
 </>}</>
}
