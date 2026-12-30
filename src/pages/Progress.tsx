import {BookOpen,ListChecks,ChartNoAxesCombined} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo,useState } from 'react'
import {PerformanceAnalytics} from '../components/PerformanceAnalytics'
import {useProfile} from '../storage/ProfileContext'
import {useLab} from '../storage/LabContext'
import {useStudy} from '../storage/StudyContext'
import {metrics} from '../domain/study'
import {reviewStats} from '../domain/review'
import {StudyWarning} from '../components/StudyControls'
import { catalog, previewCounts, questionCandidates } from '../content/repository'
import { tracks } from '../domain/planning'
import { PageHeading, Panel, Notice } from '../components/UI'

export function Progress(){
 const {sessions,loading,error,today}=useStudy()
 const m=useMemo(()=>metrics(sessions,today),[sessions,today]),review=useMemo(()=>reviewStats(sessions,today),[sessions,today])
 const [coverageOpen,setCoverageOpen]=useState(false)
 const attemptsByLesson=useMemo(()=>{
  const grouped=new Map<string,typeof m.attempts>()
  if(coverageOpen)for(const attempt of m.attempts){const list=grouped.get(attempt.lessonId);if(list)list.push(attempt);else grouped.set(attempt.lessonId,[attempt])}
  return grouped
 },[coverageOpen,m.attempts])
 const lab=useLab(),{profile}=useProfile()
 const timed=sessions.filter(s=>s.kind==='exam'&&s.status==='completed').length
 const pct=(n:number|null)=>n===null?'—':n+'%'
 return <><PageHeading title="Progress" description="Understand your study evidence and choose what to practise next."/>
 {!loading&&!error&&!sessions.some(s=>s.kind==='exam'&&s.status==='active')&&<Panel><h2>Learning evaluation</h2><p>Compare study periods and record feedback on your learning experience.</p><Link className="text-link" to="/evaluation">Open learning evaluation</Link></Panel>}
 {sessions.some(s=>s.kind==='exam'&&s.status==='active')?<Notice>Performance analytics is available after your timed test ends.</Notice>:!loading&&!error&&<PerformanceAnalytics sessions={sessions} today={today} examDate={profile?.preferences.examDate}/>}
 <Panel><h2>Released curriculum</h2><p>No independently reviewed lessons or questions have been released yet.</p><div className="metric-grid"><div><p>Lessons completed</p><strong>0 / 181 planned</strong></div><div><p>Independent answers</p><strong>0</strong></div><div><p>Accuracy</p><strong>—</strong></div></div>{tracks.map(t=><div key={t.id} className="coverage-row"><div><strong>{t.name}</strong><span>0 / {t.lessons} planned</span></div><progress value={0} max={t.lessons} aria-label={t.name+' planned coverage'}/></div>)}</Panel>
 <StudyWarning/>{loading?<Panel><p role="status">Opening study history…</p></Panel>:error?<Panel><p role="alert">{error}</p></Panel>:<>
 <div className="metric-grid"><Panel className="metric"><BookOpen size={22}/><span>Pilot lessons completed</span><strong>{m.completed} / {previewCounts.lessons}</strong></Panel><Panel className="metric"><ListChecks size={22}/><span>Pilot answers</span><strong>{m.answered}</strong><p>{m.distinct} distinct question versions</p></Panel><Panel className="metric"><ChartNoAxesCombined size={22}/><span>First-attempt pilot accuracy</span><strong>{pct(m.firstAccuracy)}</strong><p>Latest: {pct(m.latestAccuracy)}</p></Panel></div>
 <Panel><h2>Timed practice</h2><p>{timed} completed pilot timed tests · submitted answers included in pilot activity only.</p><Link className="text-link" to="/exams">Open timed practice</Link></Panel><Panel><h2>Pilot review progress</h2><p>{review.reviewAnswers} review answers · {review.corrected} previously missed question versions now answered correctly · {review.mistakes} unresolved current mistakes · {review.due} due for repetition.</p><Link className="text-link" to="/review">Open review</Link></Panel><Panel><h2>Pilot activity</h2><p>{m.today} unique questions answered today · {m.days} active practice days</p><p className="helper-text">Repeats count as additional attempts, but only once per question ID per study day. First and latest accuracy use distinct question versions. Reading completion is not mastery.</p></Panel>
 <Panel><h2>Guided lab activity</h2><p>{lab.loading?'Opening lab history…':lab.error?'Lab activity unavailable.':lab.activities.length+' recorded guided exercises · not included in independent question counts.'}</p><Link className="text-link" to="/lab">Open Interactive Lab</Link></Panel><Panel><h2>Pilot lesson progress</h2><details className="study-detail" onToggle={e=>setCoverageOpen(e.currentTarget.open)}><summary>Show individual lesson coverage</summary>{coverageOpen&&catalog?.pilots.map(p=>{const attempts=attemptsByLesson.get(p.id)??[],current=questionCandidates('all','all',p.id),currentKeys=new Set(current.map(q=>q.id+'@'+q.version)),distinct=new Set(attempts.map(a=>a.key)).size,covered=new Set(attempts.filter(a=>currentKeys.has(a.key)).map(a=>a.key)).size;return <div className="coverage-row" key={p.id}><div><Link to={'/learn/lesson/'+p.id} className="text-link">{p.title}</Link><span>{m.completedIds.includes(p.id)?'Read':'Not completed'}</span></div><progress aria-label={p.title+' question coverage'} value={covered} max={current.length}/><p>{distinct} question versions answered · {attempts.length} attempts</p></div>})}</details></Panel>
 </>}</>
}
