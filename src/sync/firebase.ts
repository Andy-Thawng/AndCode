import {initializeApp} from '@firebase/app'
import {indexedDBLocalPersistence,initializeAuth,signInWithEmailAndPassword,signOut,type Auth,type User} from '@firebase/auth'
import {fetchLimited,firestore} from './transport'
import {SyncProblem} from './model'

const projectId='andcode-39537'
let ready:Promise<Auth>|undefined
// Cache only the public web configuration so sign-out can clear SDK persistence
// even after a cold offline start. Sign-in and sync always use Hosting config.
const publicKey='andcode-sync-web-v1'
async function initialize(forLogout=false){
 let c
 if(forLogout){
  try{c=JSON.parse(localStorage.getItem(publicKey)??'null')}catch{/* try Hosting */}
 }
 if(!c){
  const config=await fetchLimited('/__/firebase/init.json')
  if(config.ok)c=config.body
 }
 if(c?.projectId!==projectId||typeof c.apiKey!=='string'||!c.apiKey||typeof c.appId!=='string'||!c.appId)
  throw new SyncProblem('Open the deployed AndCode Firebase Hosting site and ensure a Web app is registered for andcode-39537.')
 const options={projectId,appId:c.appId,apiKey:c.apiKey,authDomain:projectId+'.firebaseapp.com'}
 try{localStorage.setItem(publicKey,JSON.stringify(options))}catch{/* storage is optional */}
 const app=initializeApp(options,'andcode-sync')
 const auth=initializeAuth(app,{persistence:indexedDBLocalPersistence})
 await auth.authStateReady()
 return auth
}
export function getAuthClient(){
 if(!ready)ready=initialize().catch(e=>{ready=undefined;throw e})
 return ready
}
export async function login(email:string,password:string){
 const auth=await getAuthClient()
 return (await signInWithEmailAndPassword(auth,email.trim(),password)).user
}
export async function logout(){
 try{
  const auth=await (ready??initialize(true))
  await signOut(auth)
 }catch{throw new SyncProblem('Automatic sync stopped. Reconnect and try signing out again to clear the saved login.')}
}
export function channel(user:User){
 return firestore(projectId,user.uid,async()=>{
  const auth=await getAuthClient()
  if(auth.currentUser?.uid!==user.uid)throw new SyncProblem('The signed-in account changed. Reconnect to continue.')
  const token=await user.getIdToken()
  if(auth.currentUser?.uid!==user.uid)throw new SyncProblem('The signed-in account changed. Reconnect to continue.')
  return token
 })
}
