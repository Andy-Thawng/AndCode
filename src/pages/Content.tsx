import {useState} from 'react'
import {Link,useParams} from 'react-router-dom'
import {ArrowLeft,BookOpen,CheckCircle2,ChevronRight,ClipboardList,LockKeyhole} from 'lucide-react'
import {Panel,PageHeading,Notice,Status,EmptyState,ExternalLink} from '../components/UI'
import {catalog,moduleById,pilotById,plannedLessonById} from '../content/repository'
import type {ContentBlock,Question,Pilot} from '../content/schema'
const difficultyLabels={F:'Foundation',I:'Intermediate',A:'Advanced'}
export function ContentError(){return <Panel><EmptyState icon={BookOpen} title="Content unavailable" description="The content pack did not pass validation or the requested item does not exist." action={<Link className="button secondary" to="/learn">Back to Learn</Link>}/></Panel>}
export function ModulePage(){
 const {moduleId=''}=useParams();const m=moduleById(moduleId)
 if(!m)return <ContentError/>
 return <><Link className="text-link" to={'/learn?subject='+m.subject}><ArrowLeft size={18}/> Learn</Link><PageHeading title={m.title} description={'Subject '+m.subject+' · '+m.lessons.length+' planned lessons'}/>
  <Panel><h2>Module overview</h2><p>Recommended prerequisites: {m.prerequisites}</p><p>Syllabus scope: {m.scope}</p></Panel>
  <Panel><h2>Lessons</h2><div className="lesson-list">{m.lessons.map(l=><Link key={l.id} className="lesson-row" to={'/learn/lesson/'+l.id}><div><span className="quiet-label">{l.id} · {difficultyLabels[l.difficulty]}</span><strong>{l.title}</strong><p>{l.objective}</p></div><span className="lesson-row-end"><Status>{pilotById(l.id)?'Pilot preview':'Planned'}</Status><ChevronRight size={18}/></span></Link>)}</div></Panel>
 </>
}
export function Blocks({items}:{items:ContentBlock[]}){return <div className="content-blocks">{items.map((b,i)=>b.type==='text'?<p key={i}>{b.text}</p>:b.type==='code'?<pre key={i} className="lesson-code" tabIndex={0} aria-label="Pseudocode example"><code>{b.text}</code></pre>:b.type==='list'?<ul key={i} className="lesson-bullets">{b.items.map((t,j)=><li key={j}>{t}</li>)}</ul>:<div key={i} className="lesson-table-scroll" role="region" aria-label="Worked example table" tabIndex={0}><table className="lesson-table"><thead><tr>{b.headers.map((h,j)=><th key={j} scope="col">{h}</th>)}</tr></thead><tbody>{b.rows.map((r,j)=><tr key={j}>{r.map((c,k)=>k===0?<th scope="row" key={k}>{c}</th>:<td key={k}>{c}</td>)}</tr>)}</tbody></table></div>)}</div>}
function Guided({pilot}:{pilot:Pilot}){
 const [hint,setHint]=useState(0),[solution,setSolution]=useState(false)
 return <Panel className="reader-panel"><h2>Guided exercise</h2><Blocks items={pilot.guided.prompt}/>{pilot.guided.hints.slice(0,hint).map((v,i)=><div key={i} className="lesson-feedback"><strong>Hint {i+1}</strong><p>{v}</p></div>)}<div className="button-row">{hint<pilot.guided.hints.length&&<button className="button secondary" onClick={()=>setHint(hint+1)}>Show hint {hint+1}</button>}<button className="button primary" onClick={()=>setSolution(s=>!s)} aria-expanded={solution}>{solution?'Hide solution':'Show solution'}</button></div>{solution&&<div className="lesson-feedback"><strong>Solution</strong><p>{pilot.guided.solution}</p></div>}</Panel>
}
function PreviewQuestion({q,index}:{q:Question,index:number}){
 const [selected,setSelected]=useState(''),[submitted,setSubmitted]=useState(false)
 const correct=selected===q.correctOptionId
 return <section className="preview-question"><fieldset><legend>Question {index+1} · {q.duration}</legend><Blocks items={q.stem}/><div className="choice-list">{q.options.map((o,i)=><label key={o.id} className={'choice-row '+(selected===o.id?'chosen':'')}><input type="radio" name={q.id} checked={selected===o.id} disabled={submitted} onChange={()=>setSelected(o.id)}/><span>{String.fromCharCode(65+i)}. {o.text}</span></label>)}</div></fieldset>
 {!submitted?<button className="button primary" disabled={!selected} onClick={()=>setSubmitted(true)}>Check answer</button>:<div className="lesson-feedback" role="status"><strong>{correct?'Correct':'Not quite — review the explanation'}</strong><p>{q.rationale}</p><ul className="lesson-bullets">{q.options.map((o,i)=><li key={o.id}><strong>{String.fromCharCode(65+i)}{o.id===q.correctOptionId?' (correct)':''}:</strong> {o.explanation}</li>)}</ul><button className="button secondary" onClick={()=>{setSelected('');setSubmitted(false)}}>Try again</button></div>}</section>
}
function Reader({pilot}:{pilot:Pilot}){
 const [started,setStarted]=useState(false)
 if(!started)return <Panel><h2>Learning objectives</h2><ul className="lesson-bullets">{pilot.objectives.map(o=><li key={o.id}>{o.text}</li>)}</ul><p>Recommended prerequisites: {pilot.prerequisites}</p><p>{pilot.minutes.join('–')} minutes · {pilot.scope}</p><button className="button primary" onClick={()=>setStarted(true)}><BookOpen size={19}/> Start pilot preview</button></Panel>
 return <><Panel className="reader-panel"><h2>Learning objectives</h2><ul className="lesson-bullets">{pilot.objectives.map(o=><li key={o.id}>{o.text}</li>)}</ul></Panel>{pilot.sections.map((s,i)=><Panel key={i} className="reader-panel"><h2>{s.title}</h2><Blocks items={s.blocks}/></Panel>)}<Guided pilot={pilot}/><Panel className="reader-panel"><h2>Independent question preview</h2><p>These draft checks are not Practice sessions. Answers and scores are not stored or counted toward goals.</p>{pilot.questions.map((q,i)=><PreviewQuestion key={q.id} q={q} index={i}/>)}</Panel><Panel className="reader-panel"><h2>Summary</h2><p>{pilot.summary}</p><h3>References</h3>{pilot.sourceIds.map(id=>{const s=catalog?.sources.find(x=>x.id===id);return s?<ExternalLink key={id} href={s.url}>{id}: {s.title}</ExternalLink>:null})}<p>{pilot.authorReview}. Original content · version {pilot.version}.</p></Panel></>
}
export function LessonPage(){
 const {lessonId=''}=useParams();const entry=plannedLessonById(lessonId);const p=pilotById(lessonId)
 if(!entry)return <ContentError/>
 return <><Link className="text-link" to={'/learn/module/'+entry.module.id}><ArrowLeft size={18}/> {entry.module.title}</Link><PageHeading title={entry.lesson.title} description={entry.lesson.id+' · '+difficultyLabels[entry.lesson.difficulty]}/>
 {p?<><Notice>Pilot preview · Author-checked draft, awaiting independent review. Not released exam preparation content.</Notice><Reader key={p.id} pilot={p}/></>:<Panel><EmptyState icon={LockKeyhole} title="Lesson planned" description={entry.lesson.objective}/><p>Learning material is not yet available for this lesson.</p></Panel>}</>
}
