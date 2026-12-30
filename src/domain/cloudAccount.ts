// Display only. The sync engine remains the sole source of synchronization state.
export type CloudAccountState={online:boolean;enabled:boolean;status:string;issue:string;preview?:unknown;account:string;checking:boolean;timed:boolean}
export function cloudAccountPresentation(s:CloudAccountState):{label:string;tone:'success'|'warning'|'danger'|'neutral'}{
 if(s.issue)return {label:'Check sync',tone:'danger'}
 if(s.preview)return {label:'Review sync',tone:'warning'}
 if(!s.online)return {label:s.enabled||s.account?'Offline account':'Offline',tone:'warning'}
 if(s.status==='Checking cloud…'||s.checking&&s.enabled&&!s.timed)return {label:'Checking cloud',tone:'neutral'}
 if(['Syncing…','Receiving progress…','Uploading checkpoint…'].includes(s.status))return {label:'Syncing',tone:'neutral'}
 if(!s.enabled)return {label:s.account?'Review sync':'Sign in to sync',tone:'neutral'}
 if(s.status==='Waiting for exam'||s.timed)return {label:'Exam in progress',tone:'warning'}
 if(s.status==='Synced'||s.status==='Checkpoint synced')return {label:'Cloud account',tone:'success'}
 return {label:'Sync pending',tone:'warning'}
}
