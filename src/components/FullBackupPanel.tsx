import {useRef,useState} from 'react'
import {Download,Upload} from 'lucide-react'
import {palettes} from '../domain/preferences'
import {markExported} from '../storage/database'
import {backupCounts,createFullBackup,MAX_FULL_BACKUP_BYTES,missingVersions,previewFullRestore,restoreFullBackup,runningTimed,type FullRestorePreview} from '../storage/fullBackup'

const rows=[
 ['lessons','Lesson sessions'],['practice','Practice sessions'],['review','Review sessions'],['exams','Timed tests'],
 ['answers','Submitted answers'],['bookmarks','Bookmarks'],['lab','Recorded Lab exercises'],['unfinished','Unfinished sessions']
] as const
const date=(s:string)=>new Date(s).toLocaleString('en-GB',{timeZone:'Asia/Yangon'})
export function FullBackupPanel(){
 const [busy,setBusy]=useState(false),[preview,setPreview]=useState<FullRestorePreview|null>(null),[confirmed,setConfirmed]=useState(false)
 const [message,setMessage]=useState<{type:'success'|'error';text:string}|null>(null)
 const fileRef=useRef<HTMLInputElement>(null),lock=useRef(false)
 function clearPreview(){setPreview(null);setConfirmed(false)}
 function begin(){if(lock.current)return false;lock.current=true;setBusy(true);setMessage(null);return true}
 function end(){lock.current=false;setBusy(false)}
 async function exportAll(){
  if(!begin())return
  const hadPreview=!!preview
  clearPreview()
  try{
   const b=await createFullBackup()
   const url=URL.createObjectURL(new Blob([JSON.stringify(b)],{type:'application/json'}))
   const a=document.createElement('a');a.href=url;a.download='AndCode-study-'+b.exportedAt.replace(/[:.]/g,'-')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
   // Export request metadata is not evidence that the user retained the file.
   try{await markExported()}catch{setMessage({type:'error',text:'Backup download requested, but the export date could not be saved. Check that you have the JSON file.'});return}
   setMessage({type:'success',text:'Full backup download requested. Keep the JSON file somewhere safe.'+(hadPreview?' Open the import file again before restoring.':'')})
  }catch{setMessage({type:'error',text:'Full backup could not be exported. Check local storage and available space. Your study data was not replaced.'})}
  finally{end()}
 }
 async function read(file:File){
  if(!begin())return
  clearPreview()
  try{
   if(file.size>MAX_FULL_BACKUP_BYTES)throw Error('File exceeds 32 MiB.')
   const p=await previewFullRestore(await file.text());setPreview(p)
  }catch{setMessage({type:'error',text:'Invalid, damaged, oversized or incompatible full study backup. No study data was changed. Use the settings-only import below for older settings files.'})}
  finally{if(fileRef.current)fileRef.current.value='';end()}
 }
 async function restore(){
  if(!preview||!confirmed||!begin())return
  try{
   await restoreFullBackup(preview.backup,preview.currentKey)
   clearPreview();setMessage({type:'success',text:'Full study backup restored. Your settings, study history, saved sessions, bookmarks and Lab records have been replaced. Device sync is off.'})
  }catch(e){clearPreview();setMessage({type:'error',text:'Restore stopped. '+(e instanceof Error&&/Local data changed|Finish your current timed test/.test(e.message)?e.message:'The backup or local storage could not be validated or written. No partial restore was performed.')})}
  finally{end()}
 }
 const incoming=preview?backupCounts(preview.backup):null,current=preview?backupCounts(preview.current):null,missing=preview?missingVersions(preview.backup):[]
 const blocked=preview?runningTimed(preview.current):false
 const importedTimer=preview?.backup.sessions.find(s=>s.kind==='exam'&&s.status==='active')
 return <section aria-label="Full study backup">
  <h3>Full study backup</h3>
  <p className="helper-text">Export settings, lesson checkpoints, practice and review, timed tests, bookmarks and recorded Lab exercises. Restore on this device or another by importing the file. This is not automatic sync.</p>
  <p className="helper-text">JSON files contain personal study data and are not encrypted. Store them privately. A backup captures saved records, not unsaved Lab inputs, and does not include the app itself.</p>
  {message&&<div className={message.type==='error'?'error-banner':'save-banner'} role={message.type==='error'?'alert':'status'}>{message.text}</div>}
  <div className="button-row"><button className="button primary" disabled={busy} onClick={()=>void exportAll()}><Download size={18}/> Export full backup</button>
  <button className="button secondary" disabled={busy} onClick={()=>fileRef.current?.click()}><Upload size={18}/> Import full backup</button>
  <input className="sr-only" type="file" ref={fileRef} tabIndex={-1} aria-label="Choose full study backup file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void read(file)}}/></div>
  {preview&&incoming&&current&&<section className="backup-preview" aria-label="Full study restore preview">
   <h3>Full restore preview</h3>
   <dl><div><dt>Exported</dt><dd>{date(preview.backup.exportedAt)} (Yangon)</dd></div>
   <div><dt>App version</dt><dd>{preview.backup.appVersion}</dd></div>
   <div><dt>Compatibility</dt><dd>Validated format {preview.backup.formatVersion} · schema {preview.backup.schemaVersion}</dd></div>
   <div><dt>Daily goal</dt><dd>{preview.current.profile.preferences.dailyGoal} → {preview.backup.profile.preferences.dailyGoal}</dd></div><div><dt>Backup palette</dt><dd>{palettes.find(p=>p.id===preview.backup.profile.preferences.palette)?.name}</dd></div><div><dt>Backup exam date</dt><dd>{preview.backup.profile.preferences.examDate??"Not set"}</dd></div></dl>
   <div className="backup-table-wrap"><table className="backup-counts"><caption className="sr-only">Current and incoming study record counts</caption><thead><tr><th scope="col">Records</th><th scope="col">Current</th><th scope="col">Backup</th></tr></thead><tbody>{rows.map(([k,label])=><tr key={k}><th scope="row">{label}</th><td>{current[k]}</td><td>{incoming[k]}</td></tr>)}</tbody></table></div>
   {missing.length>0&&<div className="lesson-feedback"><strong>{missing.length} content version{missing.length===1?' is':'s are'} not current</strong><p>Saved snapshots and results remain in history. Known QA revisions use the updated content for new sessions; earlier snapshots are retained for existing sessions.</p><details><summary>Show earlier or unavailable versions</summary><ul className="lesson-bullets">{missing.map(m=><li key={m}>{m}</li>)}</ul></details></div>}
   {importedTimer?.kind==='exam'&&<p className="helper-text">The incoming timed test keeps its original deadline ({date(importedTimer.deadline)} Yangon). It will be submitted automatically if already expired.</p>}
   <p><strong>Replacement, not a merge.</strong> This will remove all current local study records and replace them and your settings with this file. Anything recorded since the backup will be lost. A full restore turns device sync off. Export the current backup first if needed, then reopen this file.</p>
   {blocked&&<p className="error-banner" role="alert">Finish your current timed test before restoring. Reopen this file after submission.</p>}
   <label className="toggle-label backup-confirm"><input type="checkbox" checked={confirmed} disabled={busy||blocked} onChange={e=>setConfirmed(e.target.checked)}/> I understand this replaces my current settings and study records.</label>
   <div className="button-row"><button className="button secondary" disabled={busy} onClick={()=>clearPreview()}>Cancel full restore</button><button className="button secondary" disabled={busy} onClick={()=>void exportAll()}>Export current backup first</button><button className="button primary" disabled={busy||blocked||!confirmed} onClick={()=>void restore()}>Replace all local study data</button></div>
  </section>}
 </section>
}
