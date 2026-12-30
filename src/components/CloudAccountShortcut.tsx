import {Check,Clock3,Cloud,CloudAlert,CloudCog,CloudDownload,CloudOff,CloudUpload} from 'lucide-react'
import {Link} from 'react-router-dom'
import {cloudAccountPresentation,type CloudAccountState,type CloudIndicator} from '../domain/cloudAccount'

// Keep the same 44px button and outline style as Settings, even while status changes.
const icons:Record<CloudIndicator,typeof Cloud>={
 synced:Cloud,uploading:CloudUpload,receiving:CloudDownload,checking:CloudCog,
 pending:CloudUpload,offline:CloudOff,attention:CloudAlert,exam:Cloud,'signed-out':Cloud,
}
export function CloudAccountShortcut({sync}:{sync:CloudAccountState}){
 const cloud=cloudAccountPresentation(sync)
 const Icon=icons[cloud.indicator]
 const accessibleName='Cloud account · '+sync.status+(cloud.label==='Cloud account'?'':' · '+cloud.label)
 return <Link to="/sync" className="icon-button cloud-account-shortcut" data-tone={cloud.tone} data-indicator={cloud.indicator}
  aria-label={accessibleName} title={accessibleName}>
  <span className="cloud-account-glyph" aria-hidden="true">
   <Icon size={21}/>
   {cloud.indicator==='synced'&&<span className="cloud-account-mark"><Check size={9} strokeWidth={3}/></span>}
   {cloud.indicator==='exam'&&<span className="cloud-account-mark"><Clock3 size={10} strokeWidth={2.5}/></span>}
  </span>
 </Link>
}
