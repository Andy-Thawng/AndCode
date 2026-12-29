import {db,validateProfile,type AndCodeDB} from './database'
import {bookmarkSchema,bookmarkId,availableQuestions,bookmarkMatches,type BookmarkTarget} from '../domain/review'
import {pilotById} from '../content/repository'
export async function listBookmarks(database=db){
 const p=validateProfile(await database.profiles.get('personal'))
 return (await database.bookmarks.where('profileId').equals(p.profileId).toArray()).map(b=>bookmarkSchema.parse(b)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id))
}
export async function setBookmark(target:BookmarkTarget,saved:boolean,database:AndCodeDB=db,expectedProfileId?:string){
 return database.transaction('rw',database.profiles,database.bookmarks,async()=>{
  const p=validateProfile(await database.profiles.get('personal')),id=bookmarkId(p.profileId,target.type,target.targetId,target.version)
  if(expectedProfileId!==undefined&&p.profileId!==expectedProfileId)throw Error("Study data was replaced.")
  const matching=(await database.bookmarks.where('profileId').equals(p.profileId).toArray()).filter(b=>bookmarkMatches(bookmarkSchema.parse(b),target))
  if(!saved){await database.bookmarks.bulkDelete(matching.map(b=>b.id));return}
  const valid=target.type==='lesson'?pilotById(target.targetId)?.version===target.version:availableQuestions().some(q=>q.id===target.targetId&&q.version===target.version)
  if(!valid)throw Error('This content version is not currently available to bookmark.')
  if(!matching.length)await database.bookmarks.add(bookmarkSchema.parse({...target,id,profileId:p.profileId,createdAt:new Date().toISOString()}))
 })
}
