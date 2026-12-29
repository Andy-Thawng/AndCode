import {digest,MAX_FULL_BACKUP_BYTES} from '../storage/fullBackup'
import {changed,SyncProblem} from './model'

export type Remote={stamp:string,parts:number,text:string}
export interface Channel {
 owner:string
 peek?:()=>Promise<string|undefined>
 read:(cached?:Pick<Remote,'text'|'stamp'>)=>Promise<Remote|undefined>
 write:(text:string,expected?:Remote)=>Promise<string>
}
const chunkSize=600_000,partLimit=8
const encoder=new TextEncoder()
const bad=()=>new SyncProblem('The cloud copy failed validation. Your local data was kept. Check the app version and retry.')
export async function compress(text:string){
 if(!globalThis.CompressionStream)throw new SyncProblem('This browser needs an update for compressed sync.')
 const bytes=new Uint8Array(await new Response(new Blob([encoder.encode(text)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
 if(bytes.length>chunkSize*partLimit)throw new SyncProblem('The cloud copy exceeds the compressed sync limit. Export a full local backup.')
 const parts:string[]=[]
 for(let n=0;n<bytes.length;n+=chunkSize){
  const section=bytes.subarray(n,n+chunkSize)
  let binary=''
  for(let i=0;i<section.length;i+=16384)binary+=String.fromCharCode(...section.subarray(i,i+16384))
  parts.push(btoa(binary))
 }
 return parts
}
export async function unpack(parts:string[],hash:string){
 try{
  if(parts.length<1||parts.length>partLimit)throw bad()
  const blobs=parts.map(part=>{
   if(!part||part.length>800000)throw bad()
   const data=atob(part)
   return Uint8Array.from(data,c=>c.charCodeAt(0))
  })
  const reader=new Blob(blobs).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  let size=0,text=''
  const decoder=new TextDecoder('utf-8',{fatal:true})
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.length
   if(size>MAX_FULL_BACKUP_BYTES){await reader.cancel();throw bad()}
   text+=decoder.decode(value,{stream:true})
  }
  text+=decoder.decode()
  if(await digest(text)!==hash)throw bad()
  return text
 }catch{throw bad()}
}
export async function fetchLimited(url:string,init:RequestInit={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000)
 try{
  const result=await fetch(url,{...init,credentials:'omit',redirect:'error',cache:'no-store',signal:controller.signal})
  return {status:result.status,ok:result.ok,body:await result.json().catch(()=>null)}
 }finally{clearTimeout(timer)}
}
export function firestore(projectId:string,uid:string,token:()=>Promise<string>):Channel{
 if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId)||! /^[A-Za-z0-9_-]{1,128}$/.test(uid))throw bad()
 const root='projects/'+projectId+'/databases/(default)/documents'
 const name=(i:number)=>root+'/andcodeUsers/'+uid+'/sync/'+(i?'part'+i:'head')
 const endpoint='https://firestore.googleapis.com/v1/'
 const problem=(status:number,code?:string)=>{
  if(status===401||status===403)return new SyncProblem('Sync access denied. Check the signed-in account and the owner UID in Firestore rules.')
  if(status===409||code==='ABORTED'||code==='FAILED_PRECONDITION'||code==='ALREADY_EXISTS')return changed()
  if(status===429)return new SyncProblem('Firebase is rate-limiting sync. Your work is saved locally. Try again later.')
  return new SyncProblem('Cloud sync is unavailable. Check the Firestore database and network, then retry.')
 }
 async function get(i:number,metadata=false){
  const res=await fetchLimited(endpoint+name(i)+(metadata?'?mask.fieldPaths=format&mask.fieldPaths=parts&mask.fieldPaths=hash&mask.fieldPaths=run':''),{headers:{Authorization:'Bearer '+await token()}})
  if(!res.ok){
   if(res.status===404&&res.body?.error?.status==='NOT_FOUND'&&i===0)return undefined
   throw problem(res.status,res.body?.error?.status)
  }
  const doc=res.body
  if(doc?.name!==name(i)||typeof doc.updateTime!=='string'||!Number.isFinite(Date.parse(doc.updateTime))||!doc.fields)throw bad()
  return doc
 }
 function metadata(head:any){
   const f=head.fields,parts=Number(f.parts?.integerValue),stamp=head.updateTime
   const hash=f.hash?.stringValue,run=f.run?.stringValue
   if(f.format?.integerValue!=='1'||!Number.isInteger(parts)||parts<1||parts>partLimit||typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash)||typeof run!=='string'||!run)throw bad()
   return {f,parts,stamp,hash,run}
 }
 return {
  owner:projectId+'/'+uid,
  async peek(){const head=await get(0,true);return head?metadata(head).stamp:undefined},
  async read(cached){
   const head=await get(0)
   if(!head)return undefined
   const {f,parts,stamp,hash,run}=metadata(head)
   if(stamp===cached?.stamp&&cached&&await digest(cached.text)===hash)return {stamp,parts,text:cached.text}
   const chunks=[f.payload?.bytesValue]
   for(let i=1;i<parts;i++){
    const part=await get(i)
    if(part?.fields.run?.stringValue!==run)throw changed()
    chunks.push(part.fields.payload?.bytesValue)
   }
   if(chunks.some(c=>typeof c!=='string'))throw bad()
   return {stamp,parts,text:await unpack(chunks,hash)}
  },
  async write(text,expected){
   const parts=await compress(text),hash=await digest(text),run=crypto.randomUUID()
   const writes:unknown[]=parts.map((part,i)=>({
    update:{name:name(i),fields:{run:{stringValue:run},payload:{bytesValue:part},...(i===0?{
     format:{integerValue:'1'},parts:{integerValue:String(parts.length)},hash:{stringValue:hash}
    }:{})}},
    ...(i===0?{currentDocument:expected?{updateTime:expected.stamp}:{exists:false}}:{})
   }))
   for(let i=parts.length;i<(expected?.parts??0);i++)writes.push({delete:name(i)})
   // Firestore evaluates the head precondition and all chunk writes in one commit.
   const result=await fetchLimited(endpoint+root+':commit',{method:'POST',headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({writes})})
   if(!result.ok)throw problem(result.status,result.body?.error?.status)
   const stamp=result.body?.writeResults?.[0]?.updateTime
   if(typeof stamp!=='string'||!Number.isFinite(Date.parse(stamp)))throw bad()
   return stamp
  }
 }
}
