import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {liveQuery} from 'dexie'
import {useProfile} from './ProfileContext'
import {listBookmarks} from './bookmarkRepository'
import type {Bookmark} from '../domain/review'
type State={bookmarks:Bookmark[],loading:boolean,error:string|null}
const initial:State={bookmarks:[],loading:true,error:null}
const Context=createContext<State>(initial)
export function BookmarkProvider({children}:{children:ReactNode}){
 const {profile}=useProfile(),[state,setState]=useState(initial)
 useEffect(()=>{
  setState(initial);if(!profile)return
  const sub=liveQuery(()=>listBookmarks()).subscribe({next:bookmarks=>setState({bookmarks,loading:false,error:null}),error:()=>setState({bookmarks:[],loading:false,error:'Bookmarks could not be read. No records were reset.'})})
  return()=>sub.unsubscribe()
 },[profile?.profileId])
 return <Context.Provider value={state}>{children}</Context.Provider>
}
export const useBookmarks=()=>useContext(Context)
