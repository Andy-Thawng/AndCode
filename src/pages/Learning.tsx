import { BookOpen, Search, Cpu, ClipboardCheck, BriefcaseBusiness, CodeXml, FlaskConical, Binary, Workflow, BrainCircuit, RotateCcw, Bookmark, ListChecks, GraduationCap, ChartNoAxesCombined, ArrowRight, Clock } from 'lucide-react'
import { useSearchParams,Link } from 'react-router-dom'
import { useState } from 'react'
import {useStudy} from '../storage/StudyContext'
import {metrics} from '../domain/study'
import {SessionList} from '../components/StudyControls'
import { catalog, pilotById, previewCounts, questionCandidates } from '../content/repository'
import { ContentError } from '../components/ContentBlocks'
import { tracks } from '../domain/planning'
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
 const matching=modules.filter(m=>(!needle||[m.id,m.title,...m.lessons.flatMap(l=>[l.id,l.title,l.objective])].some(v=>v.toLowerCase().includes(needle))))
 return <><PageHeading title="Learn" description="Browse topics and lessons."/>
  <SessionList sessions={sessions.filter(s=>s.kind==='learn')}/><Panel className="catalog-top"><div><strong>{previewCounts.lessons}</strong><p>Lessons</p></div><div><strong>{catalog.modules.length}</strong><p>Modules</p></div><div><strong>{previewCounts.questions.toLocaleString('en-US')}</strong><p>Practice questions</p></div></Panel>
  <div className="filter-row"><div className="segmented" role="group" aria-label="Subject selection">{(['A','B'] as const).map(s=><button key={s} aria-pressed={subject===s} onClick={()=>setParams({subject:s})}>Subject {s}</button>)}</div><label className="search-control"><Search size={19}/><span className="sr-only">Search study tracks</span><input value={query} placeholder="Search modules or lessons" onChange={e=>setQuery(e.target.value)}/></label></div>
  <SectionHeading title={subject==='A'?'Fundamental knowledge':'Applied skills'}/>
  {tracks.filter(t=>t.subject===subject).map(t=>{const list=matching.filter(m=>m.track===t.id);const Icon=trackIcons[t.id];return list.length>0&&<Panel key={t.id}><div className="panel-top"><span className="feature-icon"><Icon size={23}/></span><h2>{t.name}</h2></div><div className="lesson-list">{list.map(m=><div key={m.id}><Link className="lesson-row" to={'/learn/module/'+m.id}><div><span className="quiet-label">{m.id} · {m.lessons.length} lessons</span><strong>{m.title}</strong></div><span className="lesson-row-end"><Status>{m.lessons.some(l=>pilotById(l.id))?m.lessons.filter(l=>completed.includes(l.id)).length+' / '+m.lessons.filter(l=>pilotById(l.id)).length+' read':'Unavailable'}</Status><ArrowRight size={18}/></span></Link>{needle&&m.lessons.filter(l=>[l.id,l.title,l.objective].some(v=>v.toLowerCase().includes(needle))).map(l=><Link key={l.id} className="search-result" to={'/learn/lesson/'+l.id}>{l.title}{!pilotById(l.id)&&' · Unavailable'}</Link>)}</div>)}</div></Panel>})}
  {!matching.length&&<Panel><EmptyState icon={Search} title="No matching tracks" description="Try another search term or switch subjects."/></Panel>}
  <Link className="feature-link" to="/lab"><FlaskConical size={22}/><div><strong>Interactive Lab</strong><span>Number systems and pseudocode tools</span></div><ArrowRight size={19}/></Link>
 </>
}
