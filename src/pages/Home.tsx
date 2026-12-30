import { BookOpen, BrainCircuit, RotateCcw, ChartNoAxesCombined, ArrowRight, Target, CalendarDays, CodeXml, ShieldCheck, Layers3, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'
import {useMemo,type CSSProperties} from 'react'
import { useStudy } from '../storage/StudyContext'
import { reviewStats } from '../domain/review'
import { metrics } from '../domain/study'
import { SessionList } from '../components/StudyControls'
import { useProfile } from '../storage/ProfileContext'
import { daysUntil, DEFAULT_PREFERENCES } from '../domain/preferences'
import { planned } from '../domain/planning'
import { previewCounts } from '../content/repository'
import { Panel, SectionHeading, TextLink } from '../components/UI'

const actions=[
 {to:'/learn',title:'Learn',description:'Explore the curriculum',icon:BookOpen},
 {to:'/practice',title:'Practice',description:'Build problem-solving skills',icon:BrainCircuit},
 {to:'/exams',title:'Exams',description:'Prepare for timed assessments',icon:GraduationCap}
]
export function Home(){
 const {profile}=useProfile()
 const {sessions,loading,error,today}=useStudy()
 const pilot=useMemo(()=>metrics(sessions,today),[sessions,today]),review=useMemo(()=>reviewStats(sessions,today),[sessions,today])
 const goal=profile?.preferences.dailyGoal??DEFAULT_PREFERENCES.dailyGoal
 const known=!loading&&!error
 const progress=known?Math.min(100,Math.round(pilot.today/goal*100)):0
 const days=profile?.preferences.examDate?daysUntil(profile.preferences.examDate):null
 return <>
  <div className="home-welcome"><div><p className="date-line">{new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Yangon'}).format(new Date())}</p><h1>Hello, Andy<span className="period">.</span></h1><p className="subtitle">Plan your next step toward the FE exam.</p></div><Link to="/progress" className="button secondary"><ChartNoAxesCombined size={18}/> <span>View progress</span></Link></div>
  <div className="home-grid">
    <section className="goal-card">
      <div className="goal-content"><div className="goal-label"><Target size={19} aria-hidden="true"/> Daily study goal</div><div className="goal-numbers"><strong>{known?pilot.today:'—'}</strong><span> / {goal}</span></div><p>{known?'Distinct pilot questions answered today':error?'Study history unavailable':'Opening study history…'}</p><Link to="/practice" className="hero-button">Go to practice <ArrowRight size={17}/></Link></div>
      <div className="goal-ring" style={{'--goal-completion':progress+'%'} as CSSProperties} role="img" aria-label={known?pilot.today+' of '+goal+' pilot questions answered today':'Daily goal unavailable'}><div><strong>{known?progress+'%':'—'}</strong><span>{known&&pilot.today>=goal?'Goal met':'Completed'}</span></div></div>
    </section>
    <Panel className="review-card"><div className="panel-top"><span className="feature-icon"><RotateCcw size={22}/></span><span className="quiet-label">Pilot review</span></div><div className="stat-big">{loading||error?'—':review.due} <span>due</span></div><p>{error?'Study storage unavailable.':loading?'Opening study history…':review.due?review.overdue+' overdue · draft pilot questions':'No pilot questions are due for review.'}</p><TextLink to="/review">View review</TextLink></Panel>
  </div>
  {error?<Panel><p role="alert">{error}</p></Panel>:!loading&&<><SessionList sessions={sessions}/><Panel className="home-study-summary"><div><h2>Learning progress</h2><p>{pilot.completed} / {previewCounts.lessons} pilot lessons completed. Pilot activity is separate from independently reviewed exam metrics.</p></div><TextLink to="/progress">Find your next study priority</TextLink></Panel></>}
  <SectionHeading title="Study paths" action={<TextLink to="/learn">All topics</TextLink>}/>
  <div className="subject-grid">
    <Link to="/learn?subject=A" className="path-card"><span className="feature-icon"><Layers3 size={22}/></span><div><span className="subject-label">Subject A</span><h3>Fundamental knowledge</h3><p>Technology, management and strategy</p><span className="path-detail">138 lessons planned</span></div><ArrowRight className="path-arrow" size={20}/></Link>
    <Link to="/learn?subject=B" className="path-card"><span className="feature-icon alternative"><CodeXml size={22}/></span><div><span className="subject-label">Subject B</span><h3>Applied skills</h3><p>Algorithms, pseudocode and security</p><span className="path-detail">43 lessons planned</span></div><ArrowRight className="path-arrow" size={20}/></Link>
  </div>
  <SectionHeading title="Quick access"/>
  <div className="quick-grid">{actions.map(a=><Link className="quick-card" key={a.to} to={a.to}><a.icon size={21}/><div><strong>{a.title}</strong><span>{a.description}</span></div><ArrowRight size={17} className="quick-arrow"/></Link>)}</div>
  <Panel className="foundation-panel"><div className="feature-icon"><ShieldCheck size={22}/></div><div><h2>Curriculum and pilot previews</h2><p>{planned.lessons} lessons are planned. {previewCounts.lessons} pilot lessons and {previewCounts.questions} original questions are available. Released learning content is pending independent review.</p></div><Link className="text-link" to="/learn">Browse lessons <ArrowRight size={16}/></Link></Panel>
  {days!==null&&<Panel className="foundation-panel"><CalendarDays size={24}/><div><h2>Exam date</h2><p>{days>0?days+' days remaining':days===0?'Exam day':'Exam date has passed'}</p></div><TextLink to="/settings">Edit date</TextLink></Panel>}
 </>
}
