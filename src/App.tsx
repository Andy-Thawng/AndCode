import {SyncProvider} from './sync/SyncContext'
import {SyncPage} from './pages/Sync'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { Exams,ExamSessionPage } from './pages/Exams'
import { LabProvider } from './storage/LabContext'
import { Lab } from './pages/Lab'
import { BookmarkProvider } from './storage/BookmarkContext'
import { Review } from './pages/Review'
import { StudyProvider } from './storage/StudyContext'
import { ProfileProvider } from './storage/ProfileContext'
import { PwaProvider } from './pwa/PwaContext'
import { Shell } from './components/Shell'
import { Home } from './pages/Home'
import { Learn,Progress } from './pages/Learning'
import { Practice, PracticeSessionPage } from './pages/Practice'
import { ModulePage, LessonPage } from './pages/Content'
import { Settings } from './pages/Settings'
import { Panel, EmptyState } from './components/UI'
import { Compass } from 'lucide-react'
export default function App(){
 return <ProfileProvider><StudyProvider><BookmarkProvider><LabProvider><PwaProvider><BrowserRouter><SyncProvider><Shell><Routes>
  <Route path="/" element={<Home/>}/><Route path="/learn" element={<Learn/>}/><Route path="/learn/module/:moduleId" element={<ModulePage/>}/><Route path="/learn/lesson/:lessonId" element={<LessonPage/>}/><Route path="/practice" element={<Practice/>}/><Route path="/practice/session/:sessionId" element={<PracticeSessionPage/>}/><Route path="/review" element={<Review/>}/><Route path="/review/session/:sessionId" element={<PracticeSessionPage/>}/><Route path="/exams" element={<Exams/>}/><Route path="/exams/session/:sessionId" element={<ExamSessionPage/>}/><Route path="/lab" element={<Lab/>}/><Route path="/progress" element={<Progress/>}/><Route path="/settings" element={<Settings/>}/>
  <Route path="/sync" element={<SyncPage/>}/>
  <Route path="*" element={<Panel><EmptyState icon={Compass} title="Page not found" description="This page is unavailable." action={<Link className="button primary" to="/">Return home</Link>}/></Panel>}/>
 </Routes></Shell></SyncProvider></BrowserRouter></PwaProvider></LabProvider></BookmarkProvider></StudyProvider></ProfileProvider>
}
