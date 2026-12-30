// Display only. The sync engine remains the sole source of synchronization state.
export type CloudAccountState={online:boolean;enabled:boolean;status:string;issue:string;preview?:unknown;account:string;checking:boolean;timed:boolean}
export type CloudIndicator='synced'|'uploading'|'receiving'|'checking'|'pending'|'offline'|'attention'|'exam'|'signed-out'
export function cloudAccountPresentation(s:CloudAccountState):{label:string;tone:'success'|'warning'|'danger'|'neutral';indicator:CloudIndicator}{
 if(s.issue)return {label:'Check sync',tone:'danger',indicator:'attention'}
 if(s.preview)return {label:'Review sync',tone:'warning',indicator:'attention'}
 if(!s.online)return {label:s.enabled||s.account?'Offline account':'Offline',tone:'warning',indicator:'offline'}
 if(s.status==='Checking cloud…'||s.checking&&s.enabled&&!s.timed)return {label:'Checking cloud',tone:'neutral',indicator:'checking'}
 if(s.status==='Receiving progress…')return {label:'Syncing',tone:'neutral',indicator:'receiving'}
 if(['Syncing…','Uploading checkpoint…'].includes(s.status))return {label:'Syncing',tone:'neutral',indicator:'uploading'}
 if(!s.enabled)return s.account?{label:'Review sync',tone:'neutral',indicator:'attention'}:{label:'Sign in to sync',tone:'neutral',indicator:'signed-out'}
 if(s.status==='Waiting for exam'||s.timed)return {label:'Exam in progress',tone:'warning',indicator:'exam'}
 if(s.status==='Synced'||s.status==='Checkpoint synced')return {label:'Cloud account',tone:'success',indicator:'synced'}
 return {label:'Sync pending',tone:'warning',indicator:'pending'}
}
