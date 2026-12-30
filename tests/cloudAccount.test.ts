import {describe,it,expect} from 'vitest'
import {cloudAccountPresentation,type CloudAccountState,type CloudIndicator} from '../src/domain/cloudAccount'
const base:CloudAccountState={online:true,enabled:true,status:'Synced',issue:'',account:'user',checking:false,timed:false}
describe('Cloud account presentation',()=>{
 const cases:[Partial<CloudAccountState>,string,string,CloudIndicator][]=[
  [{},'Cloud account','success','synced'],[{status:'Checkpoint synced'},'Cloud account','success','synced'],
  [{enabled:false,account:'',status:'Sync off'},'Sign in to sync','neutral','signed-out'],
  [{online:false},'Offline account','warning','offline'],[{online:false,enabled:false,account:''},'Offline','warning','offline'],
  [{issue:'conflict'},'Check sync','danger','attention'],[{preview:{}},'Review sync','warning','attention'],
  [{checking:true,status:'Checking cloud…'},'Checking cloud','neutral','checking'],
  [{status:'Uploading checkpoint…'},'Syncing','neutral','uploading'],[{status:'Receiving progress…'},'Syncing','neutral','receiving'],
  [{status:'Syncing…'},'Syncing','neutral','uploading'],
  [{status:'Changes pending'},'Sync pending','warning','pending'],[{status:'Checkpoint pending'},'Sync pending','warning','pending'],
  [{timed:true,status:'Waiting for exam'},'Exam in progress','warning','exam'],
  [{enabled:false,account:'user',status:'Sync off'},'Review sync','neutral','attention'],
  [{status:'unknown'},'Sync pending','warning','pending'],
  [{online:false,status:'Checkpoint synced'},'Offline account','warning','offline'],
  [{checking:true},'Checking cloud','neutral','checking'],
  [{timed:true},'Exam in progress','warning','exam'],
  [{issue:'conflict',preview:{}},'Check sync','danger','attention'],
 ]
 for(const [state,label,tone,indicator] of cases)it(label+' / '+JSON.stringify(state),()=>expect(cloudAccountPresentation({...base,...state})).toEqual({label,tone,indicator}))
})
