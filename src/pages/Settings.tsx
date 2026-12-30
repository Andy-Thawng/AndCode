import {useSync} from '../sync/SyncContext'
import { useEffect,useRef,useState } from 'react'
import { Link } from 'react-router-dom'
import { Cloud, Palette, Target, Download, Upload, HardDrive, Smartphone, Info, Check, RefreshCw } from 'lucide-react'
import { useProfile } from '../storage/ProfileContext'
import { usePwa } from '../pwa/PwaContext'
import { createBackup, parseBackup, restoreBackup, markExported, openProfile, type FoundationBackup } from '../storage/database'
import { palettes, preferenceSchema, type Preferences } from '../domain/preferences'
import { FullBackupPanel } from '../components/FullBackupPanel'
import { PageHeading, Panel, Notice, ExternalLink } from '../components/UI'
function SettingsRow({icon:Icon,title,description}:{icon:typeof Target,title:string,description?:string}){
 return <div className="settings-title"><span className="feature-icon"><Icon size={21}/></span><div><h2>{title}</h2>{description&&<p>{description}</p>}</div></div>
}
export function Settings(){
 const {profile,save,loading}=useProfile()
 const pwa=usePwa(),sync=useSync()
 const [goal,setGoal]=useState('')
 const [date,setDate]=useState('')
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState<{type:'success'|'error';text:string}|null>(null)
 const [backup,setBackup]=useState<{data:FoundationBackup;revision:number}|null>(null)
 const [storageInfo,setStorageInfo]=useState<string>('Checking local storage…')
 const fileRef=useRef<HTMLInputElement>(null)
 const prefs=profile?.preferences
 useEffect(()=>{if(prefs){setGoal(String(prefs.dailyGoal));setDate(prefs.examDate??'')}},[prefs?.dailyGoal,prefs?.examDate])
 async function inspectStorage(){
   try{if(!navigator.storage?.estimate){setStorageInfo('Storage estimate is unavailable in this browser.');return}
   const {usage}=await navigator.storage.estimate();const persistent=await navigator.storage.persisted?.()
   setStorageInfo((usage===undefined?'Storage usage unavailable':(usage/1024/1024).toFixed(2)+' MB used by this origin')+' · '+(persistent?'Persistent storage granted':'Browser-managed storage'))
   }catch{setStorageInfo('Storage estimate unavailable.')}
 }
 useEffect(()=>{void inspectStorage()},[])
 async function change(patch:Partial<Preferences>,notice='Settings saved.'){
   if(!profile)return
   setBusy(true);setMessage(null)
   try{await save(patch);setMessage({type:'success',text:notice})}
   catch{setMessage({type:'error',text:'Settings could not be saved. Check local storage and try again.'})}
   finally{setBusy(false)}
 }
 async function exportSettings(){
   setBusy(true);setMessage(null)
   try{
     const current=await openProfile()
     const payload=await createBackup(current)
     const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
     const a=document.createElement('a');a.href=url;a.download='AndCode-foundation-'+payload.exportedAt.slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
     await markExported();setMessage({type:'success',text:'Backup download requested. Keep the exported JSON file in a safe location.'})
   }catch{setMessage({type:'error',text:'Backup export could not be completed.'})}
   finally{setBusy(false)}
 }
 async function readFile(file:File){
   setBackup(null);setMessage(null);setBusy(true)
   try{if(file.size>128_000)throw new Error('File too large')
     const parsed=await parseBackup(await file.text());const current=await openProfile()
     setBackup({data:parsed,revision:current.revision})
   }catch{setMessage({type:'error',text:'Invalid, damaged or incompatible AndCode foundation backup. No settings were changed.'})}
   finally{setBusy(false);if(fileRef.current)fileRef.current.value=''}
 }
 async function confirmRestore(){
   if(!backup)return
   setBusy(true);setMessage(null)
   try{await restoreBackup(backup.data,backup.revision);setBackup(null);setMessage({type:'success',text:'Backup settings restored.'})}
   catch{setBackup(null);setMessage({type:'error',text:'Restore stopped. The file or local settings changed after preview, or storage is unavailable. No partial restore was performed.'})}
   finally{setBusy(false)}
 }
 async function requestPersistence(){
   try{if(!navigator.storage?.persist){setMessage({type:'error',text:'Persistent storage is not supported by this browser.'});return}
     const granted=await navigator.storage.persist()
     setMessage({type:granted?'success':'error',text:granted?'Persistent storage granted. Keep regular backups anyway.':'Persistent storage was not granted. Export backups regularly.'});await inspectStorage()
   }catch{setMessage({type:'error',text:'Persistent storage request was unsuccessful.'})}
 }
 const fixed=prefs?.palette!=='blue'
 const lastExport=profile?.lastExportAt
 return <><PageHeading title="Settings" description="Make AndCode yours and manage your local data."/>
 {message&&<div className={message.type==='error'?'error-banner':'save-banner'} role={message.type==='error'?'alert':'status'}>{message.text}</div>}
 {!profile?<Notice>{loading?'Opening settings…':'Local settings are unavailable. Retry local storage from the warning above.'}</Notice>:<>
 <Panel className="settings-panel">
  <SettingsRow icon={Target} title="Study preferences" description="Set a daily question goal and optional exam date."/>
  <form onSubmit={e=>{e.preventDefault();const patch={dailyGoal:Number(goal),examDate:date||null};if(!preferenceSchema.safeParse({...prefs,...patch}).success){setMessage({type:'error',text:'Enter a daily goal between 1 and 200 and a valid exam date.'});return}void change(patch)}} className="settings-form">
  <label>Daily question goal<input type="number" min={1} max={200} required value={goal} onChange={e=>setGoal(e.target.value)}/></label>
  <label>Exam date (optional)<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
  <button type="submit" className="button primary" disabled={busy}>Save preferences</button>
  </form><p className="helper-text">Study day: Asia/Yangon.</p>
 </Panel>
 <Panel className="settings-panel">
  <SettingsRow icon={Palette} title="Appearance" description="Choose your palette."/>
  <div className="palette-grid" role="group" aria-label="Colour palette">
  {palettes.map(p=><button type="button" className={'palette-option '+(prefs?.palette===p.id?'selected':'')} key={p.id} aria-label={p.name} aria-pressed={prefs?.palette===p.id} disabled={busy} onClick={()=>void change({palette:p.id},p.name+' selected.')}>
   <div className="swatches">{p.colors.map(c=><span key={c} style={{backgroundColor:c}}/>)}</div><div className="palette-label"><strong>{p.name}</strong>{prefs?.palette===p.id&&<Check size={17} aria-hidden="true"/>}</div>
  </button>)}
  </div>
  <div className="appearance-row"><label>Appearance<select aria-label="Appearance" value={fixed?'light':prefs?.appearance} disabled={fixed||busy} onChange={e=>void change({appearance:e.target.value as Preferences['appearance']})}><option value="system">Follow device</option><option value="light">{fixed?'Preset (light)':'Light'}</option><option value="dark">Dark</option></select></label>
  <label className="toggle-label"><input type="checkbox" checked={prefs?.reducedMotion??false} disabled={busy} onChange={e=>void change({reducedMotion:e.target.checked})}/> Reduce motion</label></div>
  {fixed&&<p className="helper-text">This palette preserves Andō's original fixed appearance.</p>}
 </Panel>
 <Panel className="settings-panel">
  <SettingsRow icon={Cloud} title="Cloud account" description={sync.status}/>
  <p>Untimed study checkpoints sync automatically. Leaving AndCode pauses study. Timed tests stay here until submitted.</p>
  <Link className="text-link" to="/sync">Manage cloud account</Link>
 </Panel>
 <Panel className="settings-panel">
  <SettingsRow icon={HardDrive} title="Local data" description="Study records are saved on this device. Cloud sync is optional."/>
  <p className="storage-info">{storageInfo}</p><p className="helper-text">Clearing site data or browser eviction can remove local records. Back up your study data regularly.</p>
  <div className="button-row"><button className="button secondary" onClick={()=>void requestPersistence()}>Request persistent storage</button><button aria-label="Refresh storage status" className="icon-button" onClick={()=>void inspectStorage()}><RefreshCw size={18}/></button></div>
  <div className="divider"/>
  <FullBackupPanel/>
  <div className="divider"/>
  <h3>Settings-only backup</h3><p className="helper-text">For compatibility with older versions: settings only, not study records. Use full study backup for recovery.</p>
  <p className="helper-text">Last backup export requested (either scope): {lastExport?new Date(lastExport).toLocaleString('en-GB',{timeZone:'Asia/Yangon'}):'Never'}</p>
  <div className="button-row"><button className="button primary" disabled={busy} onClick={()=>void exportSettings()}><Download size={18}/> Export JSON</button>
  <button className="button secondary" disabled={busy} onClick={()=>fileRef.current?.click()}><Upload size={18}/> Import JSON</button>
  <input className="sr-only" type="file" ref={fileRef} tabIndex={-1} aria-label="Choose backup file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void readFile(file)}}/></div>
  {backup&&<section className="backup-preview" aria-label="Backup preview"><h3>Restore preview</h3><dl><div><dt>Exported</dt><dd>{new Date(backup.data.exportedAt).toLocaleString('en-GB',{timeZone:'Asia/Yangon'})}</dd></div><div><dt>Daily goal</dt><dd>{backup.data.preferences.dailyGoal}</dd></div><div><dt>Palette</dt><dd>{palettes.find(p=>p.id===backup.data.preferences.palette)?.name}</dd></div><div><dt>Exam date</dt><dd>{backup.data.preferences.examDate??'Not set'}</dd></div></dl><p>This will replace your current settings only. Export your current settings first if you want to preserve them.</p><div className="button-row"><button className="button primary" disabled={busy} onClick={()=>void confirmRestore()}>Replace settings</button><button className="button secondary" disabled={busy} onClick={()=>setBackup(null)}>Cancel</button></div></section>}
 </Panel>
 </>}
 <Panel className="settings-panel"><SettingsRow icon={Smartphone} title="Install and offline access"/>
  <dl className="status-list"><div><dt>Connection</dt><dd>{pwa.online?'Online':'Offline'}</dd></div><div><dt>Offline shell</dt><dd>{pwa.ready?'Ready':'Not ready'}</dd></div><div><dt>Installed mode</dt><dd>{pwa.standalone?'Standalone':'Browser'}</dd></div></dl>
  {pwa.error&&<p role="alert" className="helper-text">{pwa.error}</p>}
  {pwa.installSupported&&!pwa.standalone?<button className="button primary" onClick={()=>void pwa.install()}>Install AndCode</button>:!pwa.standalone&&<p className="helper-text">On iPhone, open in Safari, tap Share, then Add to Home Screen. On desktop, use the browser install option if offered.</p>}
  <p className="helper-text">First load needs internet. Offline readiness means the foundation shell is cached; the included curriculum is precached with the release.</p>
 </Panel>
 <Panel className="settings-panel"><SettingsRow icon={Info} title="About AndCode"/><p>Version 1.27.1 · Production UI Cleanup and Terminology Refinement</p><p className="helper-text">Designed and developed by Andy. A personal ITPEC FE study companion.</p><ExternalLink href="https://itpec.org/about/itpec-common-exam.html">ITPEC examination information</ExternalLink><details className="study-detail"><summary>Content and methodology</summary><p>AndCode contains 181 original lessons and 1,000 practice questions, checked by the author. Independent subject-matter review and learner calibration remain pending. Content retains its original pilot classification; no independently reviewed bank or held-out mock exam has been released.</p><p>Lesson completion records reading, not mastery. Daily goals count unique question IDs with submitted answers, including review and completed timed tests. Study activity counts all submitted attempts; accuracy uses distinct question versions. Performance analytics uses current-version independent practice and timed answers, excluding review. Guided lab activity is tracked separately.</p><p>Difficulty and duration estimates are author-assigned. Practice-bank timed rehearsals are not official exam papers or pass predictions.</p></details><Link className="text-link" to="/practice?revised=1">Practice revised questions</Link><p className="helper-text">Full study backups are manual and local. Back up the separate feedback journal from Learning evaluation. Sync does not replace a backup.</p></Panel>
 </>
}
