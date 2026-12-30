import {deferredPage} from './components/DeferredPage'
import {RouteBoundary} from './components/RouteBoundary'
import {SyncProvider} from './sync/SyncContext'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { LabProvider } from './storage/LabContext'
import { BookmarkProvider } from './storage/BookmarkContext'
import { StudyProvider } from './storage/StudyContext'
import { ProfileProvider } from './storage/ProfileContext'
import { PwaProvider } from './pwa/PwaContext'
import { Shell } from './components/Shell'
import { Home } from './pages/Home'
import { Panel, EmptyState } from './components/UI'
import { Compass } from 'lucide-react'
// Only Home is eager. The production service worker precaches every route chunk.
const SyncPage=deferredPage(()=>import('./pages/Sync').then(m=>m.SyncPage))
const Exams=deferredPage(()=>import('./pages/Exams').then(m=>m.Exams))
const ExamSessionPage=deferredPage(()=>import('./pages/Exams').then(m=>m.ExamSessionPage))
const Lab=deferredPage(()=>import('./pages/Lab').then(m=>m.Lab))
const Review=deferredPage(()=>import('./pages/Review').then(m=>m.Review))
const Learn=deferredPage(()=>import('./pages/Learning').then(m=>m.Learn))
const Evaluation=deferredPage(()=>import('./pages/Evaluation').then(m=>m.Evaluation))
const Progress=deferredPage(()=>import('./pages/Progress').then(m=>m.Progress))
const Practice=deferredPage(()=>import('./pages/Practice').then(m=>m.Practice))
const PracticeSessionPage=deferredPage(()=>import('./pages/Practice').then(m=>m.PracticeSessionPage))
const ModulePage=deferredPage(()=>import('./pages/Content').then(m=>m.ModulePage))
const LessonPage=deferredPage(()=>import('./pages/Content').then(m=>m.LessonPage))
const Settings=deferredPage(()=>import('./pages/Settings').then(m=>m.Settings))
export default function App(){
 return <ProfileProvider><StudyProvider><BookmarkProvider><LabProvider><PwaProvider><BrowserRouter><SyncProvider><Shell><RouteBoundary><Routes>
  <Route path="/" element={<Home/>}/><Route path="/learn" element={<Learn/>}/><Route path="/learn/module/:moduleId" element={<ModulePage/>}/><Route path="/learn/lesson/:lessonId" element={<LessonPage/>}/><Route path="/practice" element={<Practice/>}/><Route path="/practice/session/:sessionId" element={<PracticeSessionPage/>}/><Route path="/review" element={<Review/>}/><Route path="/review/session/:sessionId" element={<PracticeSessionPage/>}/><Route path="/exams" element={<Exams/>}/><Route path="/exams/session/:sessionId" element={<ExamSessionPage/>}/><Route path="/lab" element={<Lab/>}/><Route path="/progress" element={<Progress/>}/><Route path="/evaluation" element={<Evaluation/>}/><Route path="/settings" element={<Settings/>}/>
  <Route path="/sync" element={<SyncPage/>}/>
  <Route path="*" element={<Panel><EmptyState icon={Compass} title="Page not found" description="This page is unavailable." action={<Link className="button primary" to="/">Return home</Link>}/></Panel>}/>
 </Routes></RouteBoundary></Shell></SyncProvider></BrowserRouter></PwaProvider></LabProvider></BookmarkProvider></StudyProvider></ProfileProvider>
}
