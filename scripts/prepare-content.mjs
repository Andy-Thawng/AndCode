// Build-time partitioning. catalog.json stays the single authoring source.
import {readFile,writeFile,mkdir,readdir,unlink} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const dir=resolve(root,'src/content/generated')
const original=JSON.parse(await readFile(resolve(root,'src/content/catalog.json'),'utf8'))
const {pilots,supplementalQuestions=[],...metadata}=original
if(!Array.isArray(pilots)||pilots.length===0)throw new Error('No curriculum lessons')
await mkdir(dir,{recursive:true})
const expected=new Set()
const write=async(name,data)=>{
 expected.add(name)
 const path=resolve(dir,name),value=JSON.stringify(data)+'\n'
 if(Buffer.byteLength(value)>350_000)throw new Error('Content shard too large: '+name)
 let previous
 try{previous=await readFile(path,'utf8')}catch(e){if(e.code!=='ENOENT')throw e}
 if(previous!==value)await writeFile(path,value)
}
if(!Array.isArray(supplementalQuestions))throw new Error('Invalid supplemental bank')
await write('metadata.json',metadata)
// Stable append-only grouping of eight lessons. Full curriculum orders are preserved.
// Old full packs remain byte-identical when new lessons are appended.
for(let i=0;i<pilots.length;i+=8)await write('pack-'+String(Math.floor(i/8)+1).padStart(3,'0')+'.json',pilots.slice(i,i+8))
for(let i=0;i<supplementalQuestions.length;i+=25)await write('supplement-'+String(Math.floor(i/25)+1).padStart(3,'0')+'.json',supplementalQuestions.slice(i,i+25))
for(const name of await readdir(dir)){
 if(/^(?:pack|supplement)-\d{3}\.json$/.test(name)&&!expected.has(name))await unlink(resolve(dir,name))
}
console.log('Prepared '+pilots.length+' curriculum lessons and '+supplementalQuestions.length+' supplemental questions in '+(expected.size-1)+' static packs')
