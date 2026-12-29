import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowLeft,Cloud,CheckCircle2,Download,RefreshCw,LogOut} from 'lucide-react'
import {PageHeading,Panel,Notice} from '../components/UI'
import {backupCounts} from '../storage/fullBackup'
import {useSync} from '../sync/SyncContext'
import {recoveryCopies,type Preview} from '../sync/repository'
import {empty,type Side} from '../sync/model'
import {useProfile} from '../storage/ProfileContext'

function Compare({p}:{p:Preview}){
 const sync=useSync()
 const [choice,setChoice]=useState<Side>(),[error,setError]=useState('')
 const here=backupCounts(p.local.state),there=backupCounts(p.cloud??empty())
 const rows=[['lessons','Lessons'],['practice','Practice'],['review','Reviews'],['exams','Exams'],['answers','Answers'],['bookmarks','Bookmarks'],['lab','Lab records'],['unfinished','Paused']] as const
 async function download(i:number){
  try{
   const data=(await recoveryCopies(p))[i]
   const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
   const a=document.createElement('a');a.href=url;a.download='AndCode-'+(i?'cloud':'device')+'-before-merge.json'
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
  }catch{setError('Could not prepare a recovery copy. Cancel and export a full backup from each device.')}
 }
 const conflict=p.merged.problems.length>0
 return <Panel className="settings-panel sync-card">
  <h2>{conflict?'Resolve changes':'Review before syncing'}</h2>
  <p>{p.cloud?'Matching session IDs are counted once. Separate study attempts from both devices are kept.':'No cloud records yet. Enabling sync will upload the study data shown below.'}</p>
  <table className="backup-counts"><caption className="sr-only">Saved records before syncing</caption><thead><tr><th scope="col">Records</th><th scope="col">Device</th><th scope="col">Cloud</th></tr></thead>
   <tbody>{rows.map(([key,label])=><tr key={key}><th scope="row">{label}</th><td>{here[key]}</td><td>{there[key]}</td></tr>)}</tbody></table>
  {conflict&&<>
   <Notice>Choose which version to keep for the conflicts below. This choice applies to both devices. Save copies first if you need both versions.</Notice>
   {p.merged.problems.map((x,i)=><div className="sync-conflict" key={i}><h3>{x.label}</h3><p>Device · {x.device}</p><p>Cloud · {x.cloud}</p></div>)}
   <p>If two different sessions need one resume slot, the other is closed and its submitted answers remain in history. For two edits to the same session, only the chosen version survives the merge.</p>
   <div className="button-row">{['device','cloud'].map((label,i)=><button className="button secondary small" key={label} disabled={sync.busy} onClick={()=>void download(i)}><Download size={16}/>Save {label} copy</button>)}</div>
   {error&&<p role="alert">{error}</p>}
   <fieldset className="sync-options"><legend>For conflicting changes</legend>{(['device','cloud'] as const).map(v=><label key={v}><input type="radio" name="resolve" checked={choice===v} onChange={()=>setChoice(v)}/>Prefer {v} version</label>)}</fieldset>
  </>}
  <div className="button-row"><button className="button primary" disabled={sync.busy||!sync.online||conflict&&!choice} onClick={()=>void sync.confirm(choice)}>{conflict?'Apply choices and sync':'Enable sync and merge'}</button><button className="button secondary" disabled={sync.busy} onClick={sync.cancel}>Cancel and sign out</button></div>
 </Panel>
}
export function SyncPage(){
 const s=useSync(),{profile}=useProfile()
 const [email,setEmail]=useState(''),[password,setPassword]=useState('')
 const linked=s.enabled||!!s.preview
 const last=s.link?.lastSync
 return <>
 <Link className="text-link" to="/settings"><ArrowLeft size={16}/>Settings</Link>
 <PageHeading title="Device sync" description="Continue studying on your computer or phone."/>
 <Panel className="settings-panel sync-card">
  <div className="settings-title"><span className="feature-icon">{s.enabled?<CheckCircle2 size={22}/>:<Cloud size={22}/>}</span><div><h2 aria-live="polite">{s.status}</h2>
  {s.account&&<p>{s.account}</p>}{s.lastChecked&&<p>Cloud checked · {new Date(s.lastChecked).toLocaleTimeString('en-GB',{timeZone:'Asia/Yangon'})} Yangon</p>}{last&&<p>Last successful sync · {new Date(last).toLocaleString('en-GB',{timeZone:'Asia/Yangon'})} Yangon</p>}</div></div>
  {s.issue&&<div className="error-banner" role="alert">{s.issue}</div>}
  {!s.online&&<Notice>Offline. Keep studying here and reconnect before switching devices.</Notice>}
  {s.timed?<Notice>Finish the timed test on this device. Its result will sync after submission.</Notice>:s.active&&<><Notice>Your place and draft answers are saved automatically. Leaving AndCode pauses untimed study; you can also pause manually.</Notice><div><button className="button secondary" disabled={s.busy} onClick={()=>void s.pause()}>{s.enabled?'Pause all and sync':'Pause active study'}</button></div></>}
  {!linked&&!s.account&&<>
   <p>Sign in with the same AndCode Firebase account on both devices. You can review both copies before enabling automatic sync.</p>
   <form className="sync-form settings-form" onSubmit={e=>{e.preventDefault();const secret=password;setPassword('');void s.signIn(email,secret)}}>
    <label>Email<input type="email" required autoComplete="username" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>Password<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
    <button className="button primary" type="submit" disabled={!profile||s.busy||!s.online||s.active}>Sign in and preview</button>
   </form>
   <p className="helper-text">Use your personal device. Your study data stays here after signing out. The account is created in Firebase Authentication.</p>
  </>}
  {s.enabled&&!s.preview&&<p>Untimed study checkpoints upload automatically as you study. Visible devices check for incoming progress every few seconds. Switching away pauses your session. Wait for Synced or Checkpoint synced before switching, when possible. Open AndCode on your other device to resume the latest synced checkpoint. Sync now is available as a fallback.</p>}
  {(linked||s.account)&&!s.preview&&<div className="button-row">
   {(s.enabled||s.account&&s.account!=='Sign-out incomplete')&&<button className="button primary" disabled={s.busy||!s.online||s.active} onClick={()=>void s.syncNow()}><RefreshCw size={17}/>{s.enabled?'Sync now':'Retry preview'}</button>}
   <button className="button secondary" disabled={s.busy} onClick={()=>void s.signOut()}><LogOut size={17}/>Turn off and sign out</button>
  </div>}
 </Panel>
 {s.preview&&<Compare key={s.preview.local.key.length+'-'+s.preview.remote?.stamp} p={s.preview}/>}
 <Panel className="settings-panel sync-card">
  <h2>What follows you</h2>
  <p>Lessons, practice and review checkpoints, answer history, mistakes, bookmarks, submitted exams, recorded Lab exercises, your daily goal and exam date.</p>
  <p>Appearance and motion settings stay on each device. Unsaved Lab inputs and running exam drafts stay here.</p>
  <p className="helper-text">Use one device at a time. Full backup files remain available in Settings. Importing a backup turns sync off until you reconnect.</p>
 </Panel></>
}
