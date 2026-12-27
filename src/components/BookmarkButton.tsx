import {useProfile} from '../storage/ProfileContext'
import {useState} from 'react'
import {Bookmark as Icon} from 'lucide-react'
import {useBookmarks} from '../storage/BookmarkContext'
import {setBookmark} from '../storage/bookmarkRepository'
import type {BookmarkTarget} from '../domain/review'
export function BookmarkButton({target,available=true}:{target:BookmarkTarget,available?:boolean}){
 const {profile}=useProfile(),{bookmarks,loading,error}=useBookmarks(),[busy,setBusy]=useState(false),[failure,setFailure]=useState('')
 const saved=bookmarks.some(b=>b.type===target.type&&b.targetId===target.targetId&&b.version===target.version)
 return <div className="bookmark-control"><button type="button" className="button secondary small" aria-pressed={saved} disabled={busy||loading||!!error||!available&&!saved} onClick={async()=>{setBusy(true);setFailure('');try{await setBookmark(target,!saved,undefined,profile?.profileId)}catch{setFailure('Bookmark could not be saved.')}finally{setBusy(false)}}}><Icon size={17} fill={saved?'currentColor':'none'} aria-hidden="true"/>{saved?'Remove bookmark':'Bookmark '+target.type}</button>{(failure||error)&&<p role="alert">{failure||error}</p>}</div>
}
