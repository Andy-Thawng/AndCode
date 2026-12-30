// Reproducible content-risk inventory, not semantic certification.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const read=name=>JSON.parse(readFileSync(resolve(root,name),'utf8'))
const c=read('src/content/catalog.json'),r=read('src/content/revisions.json')
const qr=new Map(r.questionRevisions.map(x=>[x.question.id,x.question])),lr=new Map(r.lessonRevisions.map(x=>[x.lesson.id,x.lesson]))
const lessons=c.pilots.map(p=>lr.get(p.id)??p),questions=[...c.pilots.flatMap(p=>p.questions),...c.supplementalQuestions].map(q=>qr.get(q.id)??q)
const normalize=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')
const plain=blocks=>blocks.map(b=>b.text??b.items?.join(' ')??[...b.headers,...b.rows.flat()].join(' ')).join(' ')
const objectiveRows=lessons.flatMap(p=>p.objectives.map(o=>{
 const items=questions.filter(q=>q.lessonId===p.id&&q.objectiveIds.includes(o.id))
 return {lessonId:p.id,objectiveId:o.id,topic:p.title,items:items.length,questionIds:items.map(q=>q.id)}
}))
const distribution=(rows,key)=>Object.fromEntries([...new Set(rows.map(key))].sort().map(k=>[String(k),rows.filter(x=>key(x)===k).length]))
const verbatim=questions.filter(q=>{
 const correct=normalize(q.options.find(o=>o.id===q.correctOptionId).text),stem=normalize(plain(q.stem))
 return correct.length>=20&&correct.split(' ').length>=3&&stem.includes(correct)&&q.options.filter(o=>stem.includes(normalize(o.text))).length===1
})
const length=questions.filter(q=>{
 const correct=q.options.find(o=>o.id===q.correctOptionId).text.length
 const maxWrong=Math.max(...q.options.filter(o=>o.id!==q.correctOptionId).map(o=>o.text.length))
 return correct>=55&&correct>=1.75*maxWrong
})
const short=questions.filter(q=>q.rationale.trim().length<40)
const results={
 formatVersion:1,release:'1.27.0',scope:'Automated author-side risk inventory only: short explanations and lexical cues are review leads, not verified errors. No independent or learner review performed.',
 questions:questions.length,lessons:lessons.length,objectives:objectiveRows.length,
 objectivesByMappedQuestionCount:distribution(objectiveRows,o=>o.items),
 unmappedObjectives:objectiveRows.filter(o=>!o.items),
 singleItemObjectives:objectiveRows.filter(o=>o.items===1),
 difficultyBySubject:Object.fromEntries(['A','B'].map(s=>[s,distribution(questions.filter(q=>q.id[0]===s),q=>q.difficulty)])),
 difficultyOverall:distribution(questions,q=>q.difficulty),
 verbatimCorrectAnswerPhraseCandidates:verbatim.map(q=>q.id),
 pronouncedLengthCueIds:length.map(q=>q.id).sort(),
 shortRationaleReviewIds:short.map(q=>q.id).sort(),
 learningOutcomesObserved:false
}
if(questions.length!==1000||lessons.length!==181||objectiveRows.length!==543||results.unmappedObjectives.length)throw Error('Unexpected inventory or missing objective mapping.')
const text=JSON.stringify(results,null,2)+'\n',path=resolve(root,'docs/LEARNING-CONTENT-RISK-INVENTORY.json')
if(process.argv.includes('--check')){if(readFileSync(path,'utf8')!==text)throw Error('Learning content risk inventory is stale.')}
else writeFileSync(path,text)
console.log(JSON.stringify({questions:results.questions,lessons:results.lessons,objectives:results.objectives,singleItemObjectives:results.singleItemObjectives.length,difficultyOverall:results.difficultyOverall,verbatimCandidates:verbatim.length,lengthCue:length.length,shortRationale:short.length,unmapped:results.unmappedObjectives.length},null,2))
