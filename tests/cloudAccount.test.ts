import {describe,it,expect} from 'vitest'
import {cloudAccountPresentation,type CloudAccountState} from '../src/domain/cloudAccount'
const base:CloudAccountState={online:true,enabled:true,status:'Synced',issue:'',account:'user',checking:false,timed:false}
describe('Cloud account presentation',()=>{
 const cases:[Partial<CloudAccountState>,string,string][]=[
  [{},'Cloud account','success'],[{status:'Checkpoint synced'},'Cloud account','success'],
  [{enabled:false,account:'',status:'Sync off'},'Sign in to sync','neutral'],
  [{online:false},'Offline account','warning'],[{online:false,enabled:false,account:''},'Offline','warning'],
  [{issue:'conflict'},'Check sync','danger'],[{preview:{}},'Review sync','warning'],
  [{checking:true,status:'Checking cloud…'},'Checking cloud','neutral'],
  [{status:'Uploading checkpoint…'},'Syncing','neutral'],[{status:'Receiving progress…'},'Syncing','neutral'],
  [{status:'Changes pending'},'Sync pending','warning'],[{status:'Checkpoint pending'},'Sync pending','warning'],
  [{timed:true,status:'Waiting for exam'},'Exam in progress','warning'],
  [{enabled:false,account:'user',status:'Sync off'},'Review sync','neutral'],
  [{status:'unknown'},'Sync pending','warning']
 ]
 for(const [state,label,tone] of cases)it(label+' / '+JSON.stringify(state),()=>expect(cloudAccountPresentation({...base,...state})).toEqual({label,tone}))
})
