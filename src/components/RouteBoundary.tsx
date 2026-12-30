import {Component,type ReactNode} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {Panel} from './UI'

// Recover a failed route (including a stale/missing lazy chunk) without resetting
// storage, signing the user out, or unmounting the live exam/sync providers.
class PageErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){
  if(!this.state.failed)return this.props.children
  return <Panel><h1>Page could not open</h1><p role="alert">Saved records have not been reset. If a connection or app update interrupted loading, return home or reload the app. A running timed exam continues counting down.</p><div className="button-row"><Link to="/" className="button secondary">Return home</Link><button className="button primary" onClick={()=>window.location.reload()}>Reload app</button></div></Panel>
 }
}
export function RouteBoundary({children}:{children:ReactNode}){
 const {pathname}=useLocation()
 return <PageErrorBoundary key={pathname}>{children}</PageErrorBoundary>
}
