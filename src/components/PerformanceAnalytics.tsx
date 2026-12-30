import {useMemo,useState} from 'react'
import {Link} from 'react-router-dom'
import {Panel,Notice,SectionHeading,TextLink} from './UI'
import {analytics,type SubjectFilter,type TopicEvidence,type TimedEvidence} from '../domain/analytics'
import type {StudySession} from '../domain/study'
import {miniPlan,timedPlans} from '../domain/examPlan'

const pct=(value:number|null)=>value===null?'—':Math.round(value)+'%'
const duration=(seconds:number)=>{const n=Math.round(seconds);return Math.floor(n/60)+'m '+String(n%60).padStart(2,'0')+'s'}
const reason=(t:TopicEvidence)=>t.wrong? t.wrong+' of '+t.seen+' latest independent answers incorrect':t.seen===0?'Not yet assessed · '+t.available+' questions available':t.missing+' questions not yet answered'
function TimedRow({e}:{e:TimedEvidence}){
 return <div className="analytics-row">
  <div><Link className="text-link" to={'/exams/session/'+e.id}>{e.day} · {miniPlan(e.planId)?.count} questions</Link><p>{e.correct}/{e.total} correct · {e.total-e.answered} unanswered</p><p>{duration(e.elapsed)} / {duration(e.limit)} elapsed{e.expired?' · Time expired':''}</p><p>{duration(e.elapsed/e.total)} elapsed per allocated item · {duration(e.limit/e.total)} budget per item</p><p>{e.fresh===null?'Prior assignment unknown':e.fresh+' not previously assigned · '+e.freshCorrect+' correct'}{!e.current?' · Older item versions':''}</p></div>
  <strong>{pct(e.raw)}</strong>
 </div>
}
export function PerformanceAnalytics({sessions,today,examDate}:{sessions:StudySession[],today:string,examDate?:string|null}){
 const [subject,setSubject]=useState<SubjectFilter>('all'),[topicFilter,setTopicFilter]=useState('all'),[format,setFormat]=useState('all'),[showAllTopics,setShowAllTopics]=useState(false)
 const a=useMemo(()=>analytics(sessions,subject,today),[sessions,subject,today])
 const visibleTopics=a.topics.filter(t=>topicFilter==='all'||topicFilter==='missed'&&t.wrong>0||topicFilter==='unassessed'&&t.seen===0)
 const remaining=examDate?Math.round((Date.parse(examDate+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000):null
 const displayedTopics=showAllTopics?visibleTopics:visibleTopics.slice(0,8)
 const exams=a.exams.filter(e=>format==='all'||e.planId===format).slice(0,6)
 const latestComparison=exams.length?exams.find((e,i)=>i>0&&e.planId===exams[0].planId&&e.calibrated===exams[0].calibrated&&e.current&&exams[0].current):undefined
 const change=latestComparison?Math.round((exams[0].raw-latestComparison.raw)*10)/10:null
 if(a.available===0)return <Panel><h2>Performance analytics</h2><p role="alert">The current question bank could not be loaded. Analytics is unavailable; saved study history is not changed.</p></Panel>
 return <>
 <SectionHeading title="Performance analytics"/>
 <div className="segmented analytics-filter" role="group" aria-label="Analytics subject">{(['all','A','B'] as const).map(s=><button key={s} aria-pressed={subject===s} onClick={()=>{setSubject(s);setFormat('all');setShowAllTopics(false)}}>{s==='all'?'All subjects':'Subject '+s}</button>)}</div>
 <Notice>Practice-bank evidence only. Not a prediction of passing the ITPEC exam. Current question versions and submitted independent practice or timed answers only; review attempts are tracked separately.</Notice>
 <div className="metric-grid analytics-metrics">
  <Panel className="metric"><span>First independent accuracy</span><strong>{pct(a.firstAccuracy)}</strong><p>{a.distinct} distinct {a.distinct===1?'question':'questions'}</p></Panel>
  <Panel className="metric"><span>Latest independent accuracy</span><strong>{pct(a.latestAccuracy)}</strong><p>{a.attempts} submitted attempts</p></Panel>
  <Panel className="metric"><span>Question bank coverage</span><strong>{a.distinct}/{a.available}</strong><p>{pct(a.available?100*a.distinct/a.available:null)} answered</p></Panel>
 </div>
 <Panel><h2>Practice readiness</h2><p>Personal practice target: 70% on each of two latest balanced, current-version full-length rehearsals with sufficient fresh-item evidence. This is not the official passing standard.</p>
  <div className="analytics-readiness">{a.readiness.map(r=><div className="analytics-tile" key={r.subject}><h3>Subject {r.subject}</h3><strong>{r.status}</strong><p>{r.count} qualifying full-length {r.count===1?'rehearsal':'rehearsals'}</p>{r.recent.length>0&&<p>Recent scores: {r.recent.map(e=>pct(e.raw)).join(' · ')}</p>}<p>{r.fresh} not previously assigned in latest two · minimum {r.minimumFresh} · {pct(r.fresh?100*r.freshCorrect/r.fresh:null)} correct</p></div>)}</div>
  <TextLink to="/exams">Open timed practice</TextLink>
 </Panel>
 <Panel><h2>Recommended next steps</h2>{remaining!==null&&remaining>=0&&<p>{remaining===0?'Exam date is today.':remaining+' days until your exam.'} {remaining<=14?'Focus on observed misses and a timed rehearsal if time allows.':'Work through observed misses, then expand question coverage.'}</p>}{a.recommendations.length===0?<p>No uncovered questions or latest misses in this filter. Practise a timed rehearsal or review earlier mistakes.</p>:a.recommendations.map(t=><div className="analytics-row" key={t.id}><div><strong>{t.title}</strong><p>{reason(t)}{t.seen>0&&t.seen<3?' · Small sample':''}</p><div className="button-row"><Link className="button secondary small" to={'/learn/module/'+t.id}>Study topic</Link><Link className="button secondary small" to={'/practice?module='+t.id}>Practise topic</Link></div></div></div>)}</Panel>
 <Panel><h2>Topic performance</h2><p>Latest independent accuracy by module; at least three distinct questions are needed before assigning a performance band (below 60%, 60–79%, or 80% and above). Reading a lesson does not demonstrate mastery.</p>
  <label className="analytics-select">Show topics<select value={topicFilter} onChange={e=>{setTopicFilter(e.target.value);setShowAllTopics(false)}}><option value="all">All topics</option><option value="missed">With latest misses</option><option value="unassessed">Not assessed</option></select></label>
  {visibleTopics.length===0?<p>No topics match this filter.</p>:displayedTopics.map(t=><details className="study-detail analytics-topic" key={t.id}><summary><span>{t.title}</span><span>{pct(t.latestAccuracy)} · {t.state}</span></summary><div className="coverage-row"><div><span>Distinct coverage</span><span>{t.seen} / {t.available}</span></div><progress max={Math.max(1,t.available)} value={t.seen} aria-label={t.title+' question coverage'}/><p>First: {pct(t.firstAccuracy)} · Latest: {pct(t.latestAccuracy)} · {t.wrong} latest misses</p></div><div className="button-row"><TextLink to={'/learn/module/'+t.id}>Study topic</TextLink><TextLink to={'/practice?module='+t.id}>Practice</TextLink></div></details>)}
  {visibleTopics.length>8&&<button type="button" className="button secondary" aria-expanded={showAllTopics} onClick={()=>setShowAllTopics(v=>!v)}>{showAllTopics?'Show fewer topics':'Show all '+visibleTopics.length+' topics'}</button>}
 </Panel>
 <Panel><h2>Seven-day first-attempt activity</h2><p>New distinct current questions answered each day, with correct first attempts. Repeats do not inflate the trend. Dates use Yangon study time.</p><div className="analytics-days">{a.daily.map(d=><div className="coverage-row" key={d.day}><div><strong>{d.day.slice(5)}</strong><span>{d.correct}/{d.seen} correct · {pct(d.seen?100*d.correct/d.seen:null)}</span></div><progress max={Math.max(1,d.seen)} value={d.correct} aria-label={d.day+' first-attempt accuracy'}/></div>)}</div></Panel>
 <Panel><h2>Timed performance and pacing</h2><p>Most recent completed timed sessions; compare results within the same format. Elapsed time includes background time. No per-question timings were recorded.</p><label className="analytics-select">Timed format<select value={format} onChange={e=>setFormat(e.target.value)}><option value="all">All formats</option>{timedPlans.filter(p=>subject==='all'||p.subject===subject).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
  {change!==null&&<p>Latest comparable result: {change>0?'+':''}{change} percentage points vs {latestComparison!.day}. Item exposure can differ.</p>}{exams.length===0?<p>No completed timed tests for this selection.</p>:exams.map(e=><TimedRow key={e.id} e={e}/>)}<TextLink to="/exams">Open exam history</TextLink>
 </Panel>
 </>
}
