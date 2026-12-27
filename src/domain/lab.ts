import {z} from 'zod'
export const bases=[2,8,10,16] as const
export type Base=typeof bases[number]
export const baseNames:Record<Base,string>={2:'Binary',8:'Octal',10:'Decimal',16:'Hexadecimal'}
const baseSchema=z.union([z.literal(2),z.literal(8),z.literal(10),z.literal(16)])
const digits='0123456789ABCDEF'
export type Position={digit:string,value:number,exponent:number,weight:number,contribution:number}
export type Division={dividend:number,quotient:number,remainder:number,digit:string}
export type Conversion={input:string,from:Base,to:Base,decimal:number,result:string,positions:Position[],divisions:Division[],representations:Record<Base,string>}
export function convertBase(raw:string,from:Base,to:Base):Conversion{
 if(!bases.includes(from)||!bases.includes(to))throw Error('Choose a supported number base.')
 const input=raw.trim().toUpperCase()
 if(!input)throw Error('Enter an integer to convert.')
 if(input.length>32)throw Error('Enter at most 32 digits.')
 if(!input.split('').every(d=>digits.indexOf(d)>=0&&digits.indexOf(d)<from))throw Error('Invalid digit for '+baseNames[from]+' (base '+from+'). Use '+digits.slice(0,from)+'.')
 let decimal=0
 for(const d of input){decimal=decimal*from+digits.indexOf(d);if(decimal>255)throw Error('The value must be between 0 and 255 in decimal.')}
 const significant=input.replace(/^0+(?=.)/,'')
 const positions=significant.split('').map((digit,i)=>{
  const exponent=significant.length-1-i,value=digits.indexOf(digit),weight=from**exponent
  return {digit,value,exponent,weight,contribution:value*weight}
 })
 const divisions:Division[]=[]
 let n=decimal
 do{const quotient=Math.floor(n/to),remainder=n%to;divisions.push({dividend:n,quotient,remainder,digit:digits[remainder]});n=quotient}while(n>0)
 return {input,from,to,decimal,result:divisions.map(d=>d.digit).reverse().join(''),positions,divisions,representations:{2:decimal.toString(2),8:decimal.toString(8),10:String(decimal),16:decimal.toString(16).toUpperCase()}}
}
type Expr={type:'literal',value:number}|{type:'variable',name:string}|{type:'add'|'subtract',left:Expr,right:Expr}
type Instruction={type:'declare'|'assign',name:string,value:Expr}|{type:'output',names:string[]}
export type Fixture={id:string,title:string,description:string,inputs:{name:string,initial:number}[],program:(values:number[])=>Instruction[]}
const lit=(value:number):Expr=>({type:'literal',value})
const v=(name:string):Expr=>({type:'variable',name})
const plus=(left:Expr,right:Expr):Expr=>({type:'add',left,right})
const minus=(left:Expr,right:Expr):Expr=>({type:'subtract',left,right})
const declare=(name:string,value:Expr):Instruction=>({type:'declare',name,value})
const assign=(name:string,value:Expr):Instruction=>({type:'assign',name,value})
const output=(...names:string[]):Instruction=>({type:'output',names})
export const fixtures:Fixture[]=[
 {id:'overwrite',title:'Overwriting a value',description:'Use the current bonus to update score, then overwrite bonus.',inputs:[{name:'score',initial:8},{name:'bonus',initial:3}],program:([a,b])=>[declare('score',lit(a)),declare('bonus',lit(b)),assign('score',plus(v('score'),v('bonus'))),assign('bonus',plus(v('score'),lit(2))),output('score','bonus')]},
 {id:'swap',title:'Swap with temporary storage',description:'Keep the original left value before overwriting it.',inputs:[{name:'left',initial:9},{name:'right',initial:2}],program:([a,b])=>[declare('left',lit(a)),declare('right',lit(b)),declare('saved',v('left')),assign('left',v('right')),assign('right',v('saved')),output('left','right')]},
 {id:'copy',title:'Copy and update',description:'A copied integer does not automatically change when its source changes.',inputs:[{name:'count',initial:6},{name:'delta',initial:2}],program:([a,b])=>[declare('count',lit(a)),declare('delta',lit(b)),declare('previous',v('count')),assign('count',minus(v('count'),v('delta'))),output('previous','count')]}
]
export type TraceFrame={line:number,values:Record<string,number>,output:number[]|null,changed:string|null,explanation:string}
export type Trace={fixtureId:string,inputs:number[],lines:string[],variables:string[],frames:TraceFrame[]}
export function parseTraceInput(raw:string):number{
 if(!/^\d{1,2}$/.test(raw.trim()))throw Error('Enter a whole number from 0 to 99.')
 const n=Number(raw);if(n<0||n>99)throw Error('Enter a whole number from 0 to 99.');return n
}
function formatted(e:Expr):string{
 if(e.type==='literal')return String(e.value)
 if(e.type==='variable')return e.name
 return formatted(e.left)+(e.type==='add'?' + ':' − ')+formatted(e.right)
}
function evaluate(e:Expr,state:Record<string,number>):{value:number,working:string}{
 if(e.type==='literal')return {value:e.value,working:String(e.value)}
 if(e.type==='variable'){if(!Object.hasOwn(state,e.name))throw Error('Variable read before initialization.');return {value:state[e.name],working:String(state[e.name])}}
 const a=evaluate(e.left,state),b=evaluate(e.right,state),value=e.type==='add'?a.value+b.value:a.value-b.value
 if(!Number.isSafeInteger(value)||Math.abs(value)>999)throw Error('Trace value out of range.')
 return {value,working:a.working+(e.type==='add'?' + ':' − ')+b.working}
}
export function makeTrace(fixtureId:string,inputs:number[]):Trace{
 const f=fixtures.find(x=>x.id===fixtureId)
 if(!f||inputs.length!==f.inputs.length||inputs.some(n=>!Number.isInteger(n)||n<0||n>99))throw Error('Choose a fixture and enter whole numbers from 0 to 99.')
 const program=f.program(inputs)
 const lines=program.map(i=>i.type==='output'?'output '+i.names.join(', '):(i.type==='declare'?'integer: ':'')+i.name+' ← '+formatted(i.value))
 const variables=program.flatMap(i=>i.type==='declare'?[i.name]:[])
 const state:Record<string,number>={}
 const frames:TraceFrame[]=[{line:0,values:{},output:null,changed:null,explanation:'No instructions have executed. Variables are not initialized.'}]
 for(const [index,i] of program.entries()){
  if(i.type==='output'){
   const values=i.names.map(name=>evaluate(v(name),state).value)
   frames.push({line:index+1,values:{...state},output:values,changed:null,explanation:'Display the current values of '+i.names.join(', ')+': '+values.join(', ')+'.'})
  }else{
   const existed=Object.hasOwn(state,i.name)
   if(i.type==='declare'&&existed||i.type==='assign'&&!existed)throw Error('Invalid declaration or assignment.')
   const before=state[i.name],r=evaluate(i.value,state)
   state[i.name]=r.value
   frames.push({line:index+1,values:{...state},output:null,changed:i.name,explanation:(existed?'Update '+i.name+' from '+before:'Initialize '+i.name)+' to '+r.value+' (evaluate '+r.working+' before storing). Other variables are unchanged.'})
  }
 }
 return {fixtureId,inputs:[...inputs],lines,variables,frames}
}
export const labDescriptorSchema=z.discriminatedUnion('type',[
 z.object({type:z.literal('conversion'),input:z.string().min(1).max(32),from:baseSchema,to:baseSchema}).strict(),
 z.object({type:z.literal('trace'),fixtureId:z.string(),inputs:z.array(z.number().int().min(0).max(99)).length(2)}).strict()
]).superRefine((d,ctx)=>{try{if(d.type==='conversion')convertBase(d.input,d.from,d.to);else makeTrace(d.fixtureId,d.inputs)}catch{ctx.addIssue({code:'custom',message:'Invalid lab input descriptor'})}})
export type LabDescriptor=z.infer<typeof labDescriptorSchema>
export const labActivitySchema=z.object({id:z.uuid(),profileId:z.uuid(),descriptor:labDescriptorSchema,completedAt:z.iso.datetime(),classification:z.literal('guided-lab')}).strict()
export type LabActivity=z.infer<typeof labActivitySchema>
