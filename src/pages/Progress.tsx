import {BookOpen,ListChecks,ChartNoAxesCombined} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo,useState } from 'react'
import {PerformanceAnalytics} from '../components/PerformanceAnalytics'
import {useProfile} from '../storage/ProfileContext'
import {useLab} from '../storage/LabContext'
import {useStudy} from '../storage/StudyContext'
import {metrics} from '../domain/study'
import {reviewStats} from '../domain/review'
import { catalog, previewCounts, questionCandidates } from '../content/repository'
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
 {loading?<Panel><p role="status">Opening study history…</p></Panel>:error?<Panel><p role="alert">{error}</p></Panel>:<>
 <div className="metric-grid"><Panel className="metric"><BookOpen size={22}/><span>Lessons completed</span><strong>{m.completed} / {previewCounts.lessons}</strong></Panel><Panel className="metric"><ListChecks size={22}/><span>Answers submitted</span><strong>{m.answered}</strong><p>{m.distinct} distinct question versions</p></Panel><Panel className="metric"><ChartNoAxesCombined size={22}/><span>First-attempt accuracy</span><strong>{pct(m.firstAccuracy)}</strong><p>Latest: {pct(m.latestAccuracy)}</p></Panel></div>
 <Panel><h2>Timed practice</h2><p>{timed} completed timed tests.</p><Link className="text-link" to="/exams">Open timed practice</Link></Panel><Panel><h2>Review progress</h2><p>{review.reviewAnswers} review answers · {review.corrected} previously missed question versions now answered correctly · {review.mistakes} unresolved current mistakes · {review.due} due for repetition.</p><Link className="text-link" to="/review">Open review</Link></Panel><Panel><h2>Study activity</h2><p>{m.today} unique questions answered today · {m.days} active practice days</p><p className="helper-text">Daily totals count each question once.</p></Panel>
 <Panel><h2>Guided lab activity</h2><p>{lab.loading?'Opening lab history…':lab.error?'Lab activity unavailable.':lab.activities.length+' recorded guided exercises.'}</p><Link className="text-link" to="/lab">Open Interactive Lab</Link></Panel><Panel><h2>Lesson progress</h2><details className="study-detail" onToggle={e=>setCoverageOpen(e.currentTarget.open)}><summary>Show individual lesson coverage</summary>{coverageOpen&&catalog?.pilots.map(p=>{const attempts=attemptsByLesson.get(p.id)??[],current=questionCandidates('all','all',p.id),currentKeys=new Set(current.map(q=>q.id+'@'+q.version)),distinct=new Set(attempts.map(a=>a.key)).size,covered=new Set(attempts.filter(a=>currentKeys.has(a.key)).map(a=>a.key)).size;return <div className="coverage-row" key={p.id}><div><Link to={'/learn/lesson/'+p.id} className="text-link">{p.title}</Link><span>{m.completedIds.includes(p.id)?'Read':'Not completed'}</span></div><progress aria-label={p.title+' question coverage'} value={covered} max={current.length}/><p>{distinct} question versions answered · {attempts.length} attempts</p></div>})}</details></Panel>
 </>}</>
}
