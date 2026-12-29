// Stable timed-practice identifiers and deadlines. Do not change a published plan:
// historical sessions and backup validation rely on these exact durations/counts.
export const miniPlans=[
 {id:'a5',subject:'A',count:5,seconds:8*60,title:'Subject A · Mini practice'},
 {id:'b5',subject:'B',count:5,seconds:25*60,title:'Subject B · Mini practice'},
 {id:'b10',subject:'B',count:10,seconds:50*60,title:'Subject B · Extended practice'}
] as const
export const rehearsalPlans=[
 {id:'a20',subject:'A',count:20,seconds:30*60,title:'Subject A · Standard practice'},
 {id:'a60',subject:'A',count:60,seconds:90*60,title:'Subject A · Full-length rehearsal'},
 {id:'b20',subject:'B',count:20,seconds:100*60,title:'Subject B · Full-length rehearsal'}
] as const
export const timedPlans=[...miniPlans,...rehearsalPlans] as const
export type MiniPlanId=typeof miniPlans[number]['id']
export type ExamPlanId=typeof timedPlans[number]['id']
export type ExamPlan=typeof timedPlans[number]
export const miniPlan=(id:string)=>timedPlans.find(p=>p.id===id)
export const isLegacyPlan=(id:string):boolean=>miniPlans.some(p=>p.id===id)
export const planIds=['a5','b5','b10','a20','a60','b20'] as const satisfies readonly ExamPlanId[]
