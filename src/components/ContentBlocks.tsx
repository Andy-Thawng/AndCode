import {Link} from 'react-router-dom'
import {BookOpen} from 'lucide-react'
import {Panel,EmptyState} from './UI'
import type {ContentBlock} from '../content/schema'
export function ContentError(){return <Panel><EmptyState icon={BookOpen} title="Content unavailable" description="The content pack did not pass validation or the requested item does not exist." action={<Link className="button secondary" to="/learn">Back to Learn</Link>}/></Panel>}
export function Blocks({items}:{items:ContentBlock[]}){return <div className="content-blocks">{items.map((b,i)=>b.type==='text'?<p key={i}>{b.text}</p>:b.type==='code'?<pre key={i} className="lesson-code" tabIndex={0} aria-label="Pseudocode example"><code>{b.text}</code></pre>:b.type==='list'?<ul key={i} className="lesson-bullets">{b.items.map((t,j)=><li key={j}>{t}</li>)}</ul>:<div key={i} className="lesson-table-scroll" role="region" aria-label="Worked example table" tabIndex={0}><table className="lesson-table"><thead><tr>{b.headers.map((h,j)=><th key={j} scope="col">{h}</th>)}</tr></thead><tbody>{b.rows.map((r,j)=><tr key={j}>{r.map((c,k)=>k===0?<th scope="row" key={k}>{c}</th>:<td key={k}>{c}</td>)}</tr>)}</tbody></table></div>)}</div>}
