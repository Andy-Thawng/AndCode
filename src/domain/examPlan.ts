// Timed mini practice presets, not official exam blueprints.
export const miniPlans=[
 {id:'a5',subject:'A',count:5,seconds:8*60,title:'Subject A · Mini practice'},
 {id:'b5',subject:'B',count:5,seconds:25*60,title:'Subject B · Mini practice'},
 {id:'b10',subject:'B',count:10,seconds:50*60,title:'Subject B · Extended practice'}
] as const
export type MiniPlanId=typeof miniPlans[number]['id']
export const miniPlan=(id:string)=>miniPlans.find(p=>p.id===id)
