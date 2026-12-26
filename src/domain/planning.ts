// Planning metadata, not released lessons or question content. Phase 0.1.
export const tracks = [
 { id:'technology',subject:'A',name:'Technology',modules:13,lessons:91,focus:'Mathematics, systems, networks and security' },
 { id:'management',subject:'A',name:'Management',modules:3,lessons:15,focus:'Projects, services and audit' },
 { id:'strategy',subject:'A',name:'Strategy',modules:7,lessons:32,focus:'Business, IT strategy and organization' },
 { id:'applied',subject:'B',name:'Applied skills',modules:5,lessons:43,focus:'Pseudocode, algorithms and applied security' },
] as const
export const planned = { modules:28, lessons:181, questions:1000, mvpLessons:12,mvpQuestions:60 } as const
// An explicitly empty release until Phase 3.2 / independent content review.
export const available = { lessons:0, questions:0 } as const
export const examPlans = [
 { subject:'A', title:'Subject A', questions:60, minutes:90, description:'Technology, management and strategy' },
 { subject:'B', title:'Subject B', questions:20, minutes:100, description:'16 programming / algorithm and 4 security questions' }
] as const
