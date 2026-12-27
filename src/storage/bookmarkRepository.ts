import {db,validateProfile,type AndCodeDB} from './database'
import {bookmarkSchema,bookmarkId,availableQuestions,type BookmarkTarget} from '../domain/review'
import {pilotById} from '../content/repository'
export async function listBookmarks(database=db){
 const p=validateProfile(await database.profiles.get('personal'))
 return (await database.bookmarks.where('profileId').equals(p.profileId).toArray()).map(b=>bookmarkSchema.parse(b)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id))
}
export async function setBookmark(target:BookmarkTarget,saved:boolean,database:AndCodeDB=db){
 return database.transaction('rw',database.profiles,database.bookmarks,async()=>{
  const p=validateProfile(await database.profiles.get('personal')),id=bookmarkId(p.profileId,target.type,target.targetId,target.version)
  if(!saved){await database.bookmarks.delete(id);return}
  const valid=target.type==='lesson'?pilotById(target.targetId)?.version===target.version:availableQuestions().some(q=>q.id===target.targetId&&q.version===target.version)
  if(!valid)throw Error('This content version is not currently available to bookmark.')
  if(!await database.bookmarks.get(id))await database.bookmarks.add(bookmarkSchema.parse({...target,id,profileId:p.profileId,createdAt:new Date().toISOString()}))
 })
}
