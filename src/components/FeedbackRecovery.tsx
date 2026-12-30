import {useRef,useState} from 'react'
import {Download,Upload} from 'lucide-react'
import {createFeedbackBackup,previewFeedbackImport,mergeFeedbackImport,MAX_FEEDBACK_IMPORT_BYTES,type FeedbackImportPreview} from '../storage/evaluationRepository'
import {useStudy} from '../storage/StudyContext'

export function FeedbackRecovery({unavailable=false}:{unavailable?:boolean}){
 const {sessions,loading,error}=useStudy()
 const [busy,setBusy]=useState(false),[preview,setPreview]=useState<FeedbackImportPreview|null>(null)
 const [notice,setNotice]=useState(''),[problem,setProblem]=useState('')
 const fileRef=useRef<HTMLInputElement>(null),lock=useRef(false)
 const blocked=loading||!!error||sessions.some(s=>s.kind==='exam'&&s.status==='active')
 function begin(){if(lock.current||blocked||unavailable)return false;lock.current=true;setBusy(true);setNotice('');setProblem('');return true}
 function end(){lock.current=false;setBusy(false)}
 async function save(){
  if(!begin())return
  try{
   const data=await createFeedbackBackup(),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a')
   a.href=url;a.download='AndCode-feedback-'+data.exportedAt.slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
   setNotice('Feedback backup download requested. Keep the JSON file private.')
  }catch{setProblem('Could not export your feedback backup. Study records were not changed.')}finally{end()}
 }
 async function read(file:File){
  if(!begin())return
  setPreview(null)
  try{if(file.size>MAX_FEEDBACK_IMPORT_BYTES)throw Error('Feedback file is too large (12 MiB limit).');setPreview(await previewFeedbackImport(await file.text()))}
  catch(e){setProblem(e instanceof Error?e.message:'Could not read the feedback file. No entries were changed.')}
  finally{if(fileRef.current)fileRef.current.value='';end()}
 }
 async function merge(){
  if(!preview||!begin())return
  try{const result=await mergeFeedbackImport(preview);setNotice('Imported '+result.added+' new feedback '+(result.added===1?'entry':'entries')+'; '+result.duplicates+' already saved.');setPreview(null)}
  catch(e){setPreview(null);setProblem(e instanceof Error?e.message:'Import stopped. No entries were changed.')}
  finally{end()}
 }
 if(blocked)return null
 return <section aria-label="Feedback recovery"><h3>Feedback backup and recovery</h3>
 <p className="helper-text">Keep a separate copy of your journal. Import a feedback backup or an evaluation report from any device. Only notes are merged; saved study records, scores and cloud sync are never imported or changed. JSON is not encrypted.</p>
 <div className="button-row"><button type="button" className="button secondary" disabled={busy||unavailable} onClick={()=>void save()}><Download size={18}/> Export feedback backup</button>
 <button type="button" className="button secondary" disabled={busy||unavailable} onClick={()=>fileRef.current?.click()}><Upload size={18}/> Import feedback</button></div>
 <input ref={fileRef} className="sr-only" type="file" tabIndex={-1} aria-label="Choose feedback backup file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void read(file)}}/>
 {preview&&<section className="backup-preview" aria-label="Feedback import preview"><h4>Feedback import preview</h4>
 <dl className="status-list"><div><dt>New entries</dt><dd>{preview.added}</dd></div><div><dt>Already saved</dt><dd>{preview.duplicates}</dd></div></dl><p>Keep all existing notes. Identical entry IDs are skipped; conflicting IDs or a changed journal stop the import. Only import files you trust.</p>
 <div className="button-row"><button className="button secondary" disabled={busy} onClick={()=>setPreview(null)}>Cancel feedback import</button><button className="button primary" disabled={busy||unavailable} onClick={()=>void merge()}>Merge feedback entries</button></div></section>}
 {problem&&<p role="alert">{problem}</p>}{notice&&<p role="status">{notice}</p>}
 </section>
}
