// Deterministic author-side QA inventory; no external services or packages.
// Does not assert semantic truth, official syllabus completeness or human review.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const read=(name)=>JSON.parse(readFileSync(resolve(root,name),'utf8'))
const base=read('src/content/catalog.json'),updates=read('src/content/revisions.json')
const qrev=new Map(updates.questionRevisions.map(x=>[x.question.id,x]))
const lrev=new Map(updates.lessonRevisions.map(x=>[x.lesson.id,x]))
const old=[...base.pilots.flatMap(p=>p.questions),...base.supplementalQuestions]
const lessons=base.pilots.map(p=>lrev.get(p.id)?.lesson??p)
const current=old.map(q=>qrev.get(q.id)?.question??q)
const plain=(blocks)=>blocks.map(b=>b.type==='text'||b.type==='code'?b.text:b.type==='list'?b.items.join('\n'):[...b.headers,...b.rows.flat()].join(' | ')).join('\n')
const norm=s=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')
const duplicates=(values)=>[...new Set(values.filter((x,i)=>values.indexOf(x)!==i))]
const key=(q)=>q.options.find(o=>o.id===q.correctOptionId)
const maxWrong=(q)=>Math.max(...q.options.filter(o=>o.id!==q.correctOptionId).map(o=>o.text.length))
const longest=q=>key(q).text.length>maxWrong(q)
const extreme=q=>key(q).text.length>=55&&key(q).text.length>=1.75*maxWrong(q)
const shortExplain=q=>q.options.some(o=>o.explanation.trim().length<=10)
const tally=(arr,f)=>Object.fromEntries([...new Set(arr.map(f))].sort().map(k=>[k,arr.filter(v=>f(v)===k).length]))
function stats(qs){
 return {
  questions:qs.length,subject:tally(qs,q=>q.id[0]),subjectB:{programming:qs.filter(q=>q.id.startsWith('B')&&!q.id.startsWith('B05.')).length,security:qs.filter(q=>q.id.startsWith('B05.')).length},
  options:tally(qs,q=>String(q.options.length)),difficulty:tally(qs,q=>q.difficulty),correctPositions:tally(qs,q=>String(q.options.findIndex(o=>o.id===q.correctOptionId)+1)),
  normalizedDuplicateStems:duplicates(qs.map(q=>norm(plain(q.stem)))).length,
  correctOptionUniquelyLongest:qs.filter(longest).length,
  pronouncedLengthCue:qs.filter(extreme).length,
  shortExplanationItems:qs.filter(shortExplain).length,
  codeStemItems:qs.filter(q=>q.stem.some(b=>b.type==='code')).length
 }
}
const ids=new Set(current.map(q=>q.id)),sourceIds=new Set(base.sources.map(s=>s.id))
const modules=base.modules.map(m=>{
 const records=lessons.filter(p=>p.id.startsWith(m.id+'.')),items=current.filter(q=>q.lessonId.startsWith(m.id+'.'))
 const missing=records.flatMap(p=>p.objectives.filter(o=>!items.some(q=>q.lessonId===p.id&&q.objectiveIds.includes(o.id))).map(o=>p.id+':'+o.id))
 return {id:m.id,title:m.title,track:m.track,plannedLessons:m.lessons.length,authoredLessons:records.length,questions:items.length,objectives:records.reduce((n,p)=>n+p.objectives.length,0),unmappedObjectives:missing,flaggedLengthCue:items.filter(extreme).length,questionRevisions:items.filter(q=>qrev.has(q.id)).length,lessonRevisions:records.filter(p=>lrev.has(p.id)).length}
})
const problems=[]
if(ids.size!==1000||old.length!==1000)problems.push('Expected 1000 distinct effective question IDs')
if(lessons.length!==181||new Set(lessons.map(p=>p.id)).size!==181)problems.push('Expected 181 distinct lessons')
if(base.modules.length!==28)problems.push('Expected 28 modules')
if(modules.some(m=>m.plannedLessons!==m.authoredLessons||m.unmappedObjectives.length))problems.push('Plan or objective coverage incomplete')
for(const q of current){
 if(q.options.filter(o=>o.id===q.correctOptionId).length!==1||new Set(q.options.map(o=>norm(o.text))).size!==q.options.length)problems.push(q.id+': answer or option uniqueness')
 if(q.id[0]==='A'&&q.options.length!==4)problems.push(q.id+': Subject A option count')
 if(q.options.some(o=>!o.explanation.trim())||!q.rationale.trim())problems.push(q.id+': explanation missing')
 const l=lessons.find(p=>p.id===q.lessonId)
 if(!l||q.objectiveIds.some(o=>!l.objectives.some(v=>v.id===o))||q.sourceIds.some(id=>!sourceIds.has(id)))problems.push(q.id+': unresolved reference')
}
for(const p of lessons){
 if(p.sections.length<2||p.guided.hints.length<1||!p.guided.solution.trim()||!p.summary.trim()||p.sourceIds.some(id=>!sourceIds.has(id)))problems.push(p.id+': learning content incomplete')
}
for(const r of updates.questionRevisions){const before=old.find(q=>q.id===r.question.id);if(!before||before.version!==r.previousVersion||r.question.version===before.version||!r.reasons.length)problems.push(r.question.id+': invalid correction provenance')}
if(qrev.size!==updates.questionRevisions.length||lrev.size!==updates.lessonRevisions.length)problems.push('Duplicate revision record')
if(stats(current).normalizedDuplicateStems)problems.push('Duplicate effective normalized stems')
const report={
 release:updates.release,scope:'Deterministic structural and author-QA heuristics only; all independent reviews pending.',
 structuralProblems:problems,
 lessonCount:lessons.length,moduleCount:modules.length,objectiveCount:modules.reduce((n,m)=>n+m.objectives,0),
 sourceRecords:base.sources.length,questionRevisions:qrev.size,lessonRevisions:lrev.size,
 revisionCategories:tally(updates.questionRevisions.flatMap(r=>[...new Set(r.categories)]),x=>x),
 before:stats(old),after:stats(current),modules,
 remainingPronouncedLengthCueIDs:current.filter(extreme).map(q=>q.id).sort(),
 independentlyApproved:{lessons:0,questions:0},learnerTrialCompleted:false
}
if(problems.length)throw Error(problems.join('\n'))
const rows=[['Type','Module','ID','Current version','Topic','Source refs','Objectives','Author QA status','Revision tags','Review notes / heuristic flags','Independent review','Reviewer','Review date','Evidence','Decision']]
for(const p of lessons){
 const r=lrev.get(p.id)
 rows.push(['Lesson',p.id.split('.')[0],p.id,p.version,p.title,p.sourceIds.join('; '),p.objectives.map(x=>x.id).join('; '),'Author checked',r?'clarification':'',r?.reasons.join(' | ')??'','Pending','','','',''])
}
for(const q of current){
 const r=qrev.get(q.id),flags=[...(r?.reasons??[]),...(extreme(q)?['Pronounced correct-option length cue; human check requested']:[]),...(shortExplain(q)?['Short explanation; human check requested']:[])]
 rows.push(['Question',q.lessonId.split('.')[0],q.id,q.version,lessons.find(p=>p.id===q.lessonId).title,q.sourceIds.join('; '),q.objectiveIds.join('; '),'Author checked',r?.categories.join('; ')??'',flags.join(' | '),'Pending','','','',''])
}
const csv=rows.map(row=>row.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n'
const files=[['docs/QA-METRICS.json',JSON.stringify(report,null,2)+'\n'],['docs/QA-REVIEW-REGISTER.csv',csv]]
if(process.argv.includes('--check')){
 for(const [file,data] of files)if(readFileSync(resolve(root,file),'utf8')!==data)throw Error(file+' is stale; regenerate using npm run audit:curriculum')
}else for(const [file,data] of files)writeFileSync(resolve(root,file),data)
console.log(JSON.stringify({lessons:report.lessonCount,questions:report.after.questions,objectives:report.objectiveCount,modules:report.moduleCount,revisions:[report.lessonRevisions,report.questionRevisions],lengthCue:[report.before.pronouncedLengthCue,report.after.pronouncedLengthCue],longest:[report.before.correctOptionUniquelyLongest,report.after.correctOptionUniquelyLongest],subjectB:report.after.subjectB,structuralProblems:problems.length},null,2))
