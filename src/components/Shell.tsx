import {useSync} from '../sync/SyncContext'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { Cloud, CloudAlert, CheckCircle2, House, BookOpen, BrainCircuit, RotateCcw, ClipboardList, FlaskConical, ChartNoAxesCombined, Settings, CodeXml, Wifi, WifiOff, ChevronRight, DownloadCloud, Ellipsis, X } from 'lucide-react'
import {useStudy} from '../storage/StudyContext'
import { useProfile } from '../storage/ProfileContext'
import { usePwa } from '../pwa/PwaContext'
import { DEFAULT_PREFERENCES, resolveAppearance } from '../domain/preferences'

export const nav=[
 {to:'/',name:'Home',icon:House},{to:'/learn',name:'Learn',icon:BookOpen},{to:'/practice',name:'Practice',icon:BrainCircuit},
 {to:'/review',name:'Review',icon:RotateCcw},{to:'/exams',name:'Exams',icon:ClipboardList},
 {to:'/lab',name:'Lab',icon:FlaskConical},{to:'/progress',name:'Progress',icon:ChartNoAxesCombined},{to:'/settings',name:'Settings',icon:Settings}
]
function Brand(){return <Link to="/" className="brand"><span className="brand-icon"><CodeXml size={24} strokeWidth={2.5}/></span><div><strong>And<span>Code</span></strong><small>ITPEC FE Preparation</small></div></Link>}
export function Shell({children}:{children:ReactNode}){
  const {profile,loading,error,retry}=useProfile()
  const pwa=usePwa(),sync=useSync()
  const study=useStudy(),activeStudy=study.sessions.some(s=>s.status==='active'),runningExam=study.sessions.find(s=>s.kind==='exam'&&s.status==='active')
  const path=useLocation()
  const main=useRef<HTMLElement>(null)
  const menu=useRef<HTMLDialogElement>(null),[moreOpen,setMoreOpen]=useState(false)
  const moreActive=['/lab','/progress','/settings','/sync','/evaluation'].includes(path.pathname)
  function closeMore(){if(menu.current?.open)menu.current.close()}
  useEffect(()=>{const mq=matchMedia('(min-width:1024px)');const change=()=>{if(mq.matches)closeMore()};mq.addEventListener('change',change);return()=>mq.removeEventListener('change',change)},[])
  const previous=useRef(path.pathname)
  const prefs=profile?.preferences??DEFAULT_PREFERENCES
  useEffect(()=>{
    const query=matchMedia('(prefers-color-scheme: dark)')
    const apply=()=>{
      const root=document.documentElement
      root.dataset.palette=prefs.palette
      root.dataset.appearance=resolveAppearance(prefs,query.matches)
      root.dataset.reduceMotion=prefs.reducedMotion?'true':'false'
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',getComputedStyle(root).getPropertyValue('--bg').trim())
    }
    apply();query.addEventListener('change',apply);return()=>query.removeEventListener('change',apply)
  },[prefs.palette,prefs.appearance,prefs.reducedMotion])
  useEffect(()=>{
    const item=nav.find(n=>n.to===path.pathname||(n.to==='/learn'||n.to==='/practice'||n.to==='/review'||n.to==='/exams')&&path.pathname.startsWith(n.to+'/'))
    document.title=(path.pathname==='/sync'?'Device sync':path.pathname==='/evaluation'?'Learning evaluation':item?.name??'Page not found')+' · AndCode'
    if(previous.current!==path.pathname){closeMore();window.scrollTo(0,0);main.current?.focus({preventScroll:true});previous.current=path.pathname}
  },[path.pathname])
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <aside className="sidebar">
      <Brand/>
      <nav aria-label="Main navigation" className="sidebar-nav">
        {nav.map(n=><NavLink key={n.to} to={n.to} end={n.to==='/'} className={({isActive})=>'nav-item'+(isActive?' active':'')}><n.icon size={20} aria-hidden="true"/><span>{n.name}</span><ChevronRight className="nav-chevron" size={15} aria-hidden="true"/></NavLink>)}
      </nav>
      <div className="sidebar-footer"><span className="connection"><span className={'connection-dot '+(pwa.online?'online':'')}/>{pwa.online?'Online':'Offline'}</span><small>AndCode v1.27.0</small></div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="mobile-brand"><Brand/></div>
        <span className="desktop-context">ITPEC FE Preparation</span>
        <div className="topbar-actions">
          <span className="connection-label" title={pwa.online?'Network available':'Offline'}>{pwa.online?<Wifi size={18}/>:<WifiOff size={18}/>}<span>{pwa.online?'Online':'Offline'}</span></span>
          <Link to="/sync" className="icon-button sync-shortcut" aria-label={'Device sync · '+sync.status} title={sync.status}>{sync.issue||sync.preview?<CloudAlert size={20}/>:(sync.status==='Synced'||sync.status==='Checkpoint synced')?<CheckCircle2 size={20}/>:<Cloud size={20}/>}</Link>
          <Link to="/settings" className="icon-button" aria-label="Settings"><Settings size={21}/></Link>
        </div>
      </header>
      <main id="main-content" className="main" ref={main} tabIndex={-1}>
        {path.pathname!=='/sync'&&(sync.preview||sync.issue)&&<div className="notice"><div>{sync.preview?'Device sync needs your review.':'Device sync needs attention. Your progress is saved here.'} <Link className="text-link" to="/sync">Check sync</Link></div></div>}
        {runningExam&&!path.pathname.startsWith('/exams/session/')&&<div className="notice"><div><strong>Timed pilot test in progress.</strong> The clock continues when you leave. <Link className="text-link" to={'/exams/session/'+runningExam.id}>Return to test</Link></div></div>}
        {pwa.update&&<div className="update-banner" role="status"><DownloadCloud size={21}/><span>Application update available.{activeStudy?' Finish timed tests or pause untimed sessions before applying.':''}</span><button className="button secondary small" disabled={activeStudy||study.loading||pwa.applying} onClick={()=>void pwa.applyUpdate()}>{pwa.applying?'Applying update…':'Apply update'}</button>{pwa.error&&<span role="alert">{pwa.error}</span>}</div>}
        {error&&<div className="error-banner" role="alert">{error} <button className="button secondary small" onClick={retry}>Retry</button></div>}
        {loading&&<div className="sr-only" role="status">Opening local storage.</div>}
        {sync.checking&&path.pathname!=='/sync'&&<div className="notice" role="status">Checking for study updates…</div>}
        <div className="route-content" aria-busy={pwa.applying||sync.checking&&path.pathname!=='/sync'} inert={pwa.applying||sync.checking&&path.pathname!=='/sync'}>{children}</div>
      </main>
      <footer className="main-footer">AndCode <span>·</span> Designed and developed by Andy</footer>
    </div>
    <nav aria-label="Mobile navigation" className="tabbar">
      {nav.slice(0,5).map(n=><NavLink key={n.to} to={n.to} end={n.to==='/'} className={({isActive})=>'tab-item'+(isActive?' active':'')}><n.icon size={21} aria-hidden="true"/><span>{n.name}</span></NavLink>)}
      <button type="button" className={'tab-item'+(moreActive?' active':'')} aria-haspopup="dialog" aria-expanded={moreOpen} aria-controls="mobile-more" onClick={()=>{menu.current?.showModal();setMoreOpen(true)}}><Ellipsis size={23} aria-hidden="true"/><span>More</span></button>
    </nav>
    <dialog ref={menu} id="mobile-more" className="more-dialog" aria-labelledby="mobile-more-title" onClose={()=>setMoreOpen(false)} onClick={e=>{if(e.target===e.currentTarget)closeMore()}}>
      <div className="more-dialog-inner">
        <div className="panel-top"><h2 id="mobile-more-title">More</h2><button autoFocus type="button" className="icon-button" aria-label="Close more" onClick={closeMore}><X size={22} aria-hidden="true"/></button></div>
        <nav aria-label="Additional navigation" className="more-links">
          {nav.slice(5).map(n=><NavLink key={n.to} to={n.to} onClick={closeMore} className={({isActive})=>'more-link'+(isActive?' active':'')}><span className="feature-icon"><n.icon size={21} aria-hidden="true"/></span><strong>{n.name}</strong><ChevronRight size={18} aria-hidden="true"/></NavLink>)}
          <NavLink to="/sync" onClick={closeMore} className={({isActive})=>'more-link'+(isActive?' active':'')}><span className="feature-icon"><Cloud size={21} aria-hidden="true"/></span><div><strong>Device sync</strong><p>{sync.status}</p></div><ChevronRight size={18} aria-hidden="true"/></NavLink>
        </nav>
      </div>
    </dialog>
  </>
}
