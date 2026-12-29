import {db,validateProfile,type AndCodeDB} from './database'
import {sessionSchema,eligible,shuffle,unfinished,filtersSchema,type Filters,type StudySession,type LearningSession,type PracticeSession} from '../domain/study'
import {pilotById} from '../content/repository'
import {queue,type ReviewSelection} from '../domain/review'
import {listBookmarks} from './bookmarkRepository'
import {dayKey} from '../domain/preferences'
const iso=()=>new Date().toISOString()
const base=(profileId:string)=>({id:crypto.randomUUID(),profileId,status:'active' as const,classification:'pilot' as const,revision:0,startedAt:iso(),updatedAt:iso(),endedAt:null})
export async function listSessions(database=db){
 const p=validateProfile(await database.profiles.get('personal'))
 return (await database.sessions.where('profileId').equals(p.profileId).toArray()).map(s=>sessionSchema.parse(s)).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||a.id.localeCompare(b.id))
}
export async function startLearning(id:string,database=db,expectedProfileId?:string):Promise<LearningSession>{
 const pilot=pilotById(id);if(!pilot)throw Error('Pilot unavailable')
 return database.transaction('rw',database.profiles,database.sessions,async()=>{
  const p=validateProfile(await database.profiles.get('personal'))
  if(expectedProfileId!==undefined&&p.profileId!==expectedProfileId)throw Error('Study data was replaced. Reopen the latest state.')
  const existing=(await listSessions(database)).find(s=>s.kind==='learn'&&s.pilot.id===id&&unfinished(s)) as LearningSession|undefined
  if(existing)return existing
  const row=sessionSchema.parse({...base(p.profileId),kind:'learn',pilot,position:0,furthest:0,hints:0,solution:false}) as LearningSession
  await database.sessions.add(row);return row
 })
}
export async function startPractice(filters:Filters,count:number,database=db,expectedProfileId?:string,revisedOnly=false):Promise<PracticeSession>{
 const f=filtersSchema.parse(filters),q=eligible(f,revisedOnly)
 if(!Number.isInteger(count)||count<1||count>q.length||count>100)throw Error('Not enough unique questions for this session.')
 return database.transaction('rw',database.profiles,database.sessions,async()=>{
  const p=validateProfile(await database.profiles.get('personal'))
  if(expectedProfileId!==undefined&&p.profileId!==expectedProfileId)throw Error('Study data was replaced. Reopen the latest state.')
  const existing=(await listSessions(database)).find(s=>s.kind!=='learn'&&unfinished(s))
  if(existing)throw Error('Finish or resume your unfinished practice, review or timed session first.')
  const row=sessionSchema.parse({...base(p.profileId),kind:'practice',filters:f,position:0,slots:shuffle(q).slice(0,count).map(question=>({question,optionOrder:shuffle(question.options.map(o=>o.id)),selected:null,answer:null,skipped:false}))}) as PracticeSession
  await database.sessions.add(row);return row
 })
}
export async function startReview(selection:ReviewSelection,count:number,database=db,expectedProfileId?:string):Promise<PracticeSession>{
 const filters=filtersSchema.parse(selection.filters)
 return database.transaction('rw',database.profiles,database.sessions,database.bookmarks,async()=>{
  const p=validateProfile(await database.profiles.get('personal')),sessions=await listSessions(database),bookmarks=await listBookmarks(database)
  if(expectedProfileId!==undefined&&p.profileId!==expectedProfileId)throw Error('Study data was replaced. Reopen the latest state.')
  if(sessions.some(s=>s.kind!=='learn'&&unfinished(s)))throw Error('Finish or resume your unfinished practice, review or timed session first.')
  const q=queue(sessions,bookmarks,{...selection,filters})
  if(!Number.isInteger(count)||count<1||count>q.length||count>100)throw Error('Not enough matching review questions.')
  const row=sessionSchema.parse({...base(p.profileId),kind:'practice',mode:'review',reviewType:selection.type,filters,position:0,slots:q.slice(0,count).map(question=>({question,optionOrder:shuffle(question.options.map(o=>o.id)),selected:null,answer:null,skipped:false}))}) as PracticeSession
  await database.sessions.add(row);return row
 })
}
export type Action={type:'resume'|'pause'|'abandon'|'next'|'back'|'hint'|'reveal'|'complete'|'submit'|'skip'}|{type:'select',optionId:string}
export async function act(id:string,revision:number,action:Action,database:AndCodeDB=db,expectedProfileId?:string):Promise<StudySession>{
 return database.transaction('rw',database.profiles,database.sessions,async()=>{
  const profile=validateProfile(await database.profiles.get('personal'))
  const s=sessionSchema.parse(await database.sessions.get(id))
  if(s.kind==='exam')throw Error('Use timed test controls.')
  if(s.profileId!==profile.profileId||expectedProfileId!==undefined&&profile.profileId!==expectedProfileId||!unfinished(s)||s.revision!==revision)throw Error('Session changed or finished. Reopen the latest saved state.')
  const now=iso(),type=action.type
  if(type==='abandon'){s.status='abandoned';s.endedAt=now}
  else if(type==='pause')s.status='paused'
  else if(type==='resume')s.status='active'
  else{
   if(s.status!=='active')throw Error('Resume the session first.')
   if(s.kind==='learn'){
    const last=s.pilot.sections.length+2,guided=last-1
    if(type==='next'&&s.position<last){s.position++;s.furthest=Math.max(s.furthest,s.position)}
    else if(type==='back'&&s.position>0)s.position--
    else if(type==='hint'&&s.position===guided&&s.hints<s.pilot.guided.hints.length)s.hints++
    else if(type==='reveal'&&s.position===guided)s.solution=true
    else if(type==='complete'&&s.position===last){s.status='completed';s.endedAt=now}
    else throw Error('Invalid lesson action.')
   }else{
    const slot=s.slots[s.position]
    if(action.type==='select'&&!slot.answer&&!slot.skipped&&slot.optionOrder.includes(action.optionId))slot.selected=action.optionId
    else if(type==='submit'&&!slot.answer&&!slot.skipped&&slot.selected){slot.answer={optionId:slot.selected,correct:slot.selected===slot.question.correctOptionId,submittedAt:now,day:dayKey(new Date(now))}}
    else if(type==='skip'&&!slot.answer&&!slot.skipped){slot.skipped=true;slot.selected=null}
    else if(type==='next'&&(slot.answer||slot.skipped)){
     if(s.position===s.slots.length-1){s.status='completed';s.endedAt=now}else s.position++
    }else throw Error('Invalid practice action.')
   }
  }
  s.revision++;s.updatedAt=now
  const row=sessionSchema.parse(s);await database.sessions.put(row);return row
 })
}
