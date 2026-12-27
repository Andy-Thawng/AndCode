import {db,validateProfile,type AndCodeDB} from './database'
import {labActivitySchema,type LabDescriptor} from '../domain/lab'
export async function listLabActivities(database=db){
 const p=validateProfile(await database.profiles.get('personal'))
 return (await database.labActivities.where('profileId').equals(p.profileId).toArray()).map(r=>labActivitySchema.parse(r)).sort((a,b)=>b.completedAt.localeCompare(a.completedAt)||a.id.localeCompare(b.id))
}
export async function completeLab(id:string,descriptor:LabDescriptor,database:AndCodeDB=db,expectedProfileId?:string){
 return database.transaction('rw',database.profiles,database.labActivities,async()=>{
  const p=validateProfile(await database.profiles.get('personal'))
  if(expectedProfileId!==undefined&&p.profileId!==expectedProfileId)throw Error("Study data was replaced.")
  const row=labActivitySchema.parse({id,profileId:p.profileId,descriptor,completedAt:new Date().toISOString(),classification:'guided-lab'})
  const existing=await database.labActivities.get(id)
  if(existing){
   const r=labActivitySchema.parse(existing)
   if(r.profileId!==p.profileId||JSON.stringify(r.descriptor)!==JSON.stringify(row.descriptor))throw Error('Lab activity ID already used.')
   return r
  }
  await database.labActivities.add(row);return row
 })
}
