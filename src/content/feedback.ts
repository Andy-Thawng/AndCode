import type {Question} from './schema'
import {hasQuestionRevision,questionById} from './repository'

// Version 0.2 snapshots are deliberately unchanged for backup and attempt compatibility.
// Their author rationales used original option letters. Use letter-free rendering so
// shuffling never points learners at a different choice; all distractor text still
// comes from the frozen question's own option explanations.
const legacy:Record<string,string>={
 'A01.01-Q01':'The positional weights are 16 + 4 + 2 = 22. Check each set bit and sum only its weight.',
 'A01.01-Q02':'19 = 16 + 2 + 1, so the set bits are at weights 16, 2 and 1: 10011₂.',
 'A01.01-Q03':'Pad the binary digits on the left into groups of four: 0111 0101. These have values 7 and 5, so the hexadecimal result is 75₁₆.',
 'A01.01-Q04':'The integer part is 5; the fractional part is 0×1/2 + 1×1/4 + 1×1/8 = 0.375. Total = 5.375.',
 'A01.01-Q05':'3B₁₆ = 0011 1011₂; regroup as 000 111 011₂ to obtain 73₈. Decimal check: 3×16+11=59=7×8+3.',
 'B02.01-Q01':'Read n=6, then evaluate n+4 using that value. Assign 10 to n and output 10.',
 'B02.01-Q02':'q copies the value 12 before p changes. Changing p to 7 does not alter q, so the output is 12.',
 'B02.01-Q03':'u becomes 5+2=7, then v becomes 7+2=9. Output 7, 9 in that order.',
 'B02.01-Q04':'temp retains 14; red and blue both equal 3 before the last assignment. Copy temp into blue to restore 14, giving 3, 14.',
 'B02.01-Q05':'old=6 initially; x=10; y=6−4=2; old=10+2=12. Output old, which is 12.',
 'B05.04-Q01':'Authorization checks whether an identified user has permission to perform the requested action. Authentication alone establishes identity, not permission.',
 'B05.04-Q02':'The payment clerk may view approved requests and record payment without modifying a request. Grant those actions and no unnecessary access.',
 'B05.04-Q03':'A separate approver must check a submitted request before approval, enforcing both separation of duties and required workflow state.',
 'B05.04-Q04':'When duties change, remove old privileges and add only permissions required for the new role.',
 'B05.04-Q05':'Separate assignments enforce role conflicts, submitted state gates approval, approved state gates payment, and independent read-only audit remains intact.'
}
export function displayRationale(q:Question){return q.version==='0.2.0'&&Object.hasOwn(legacy,q.id)?legacy[q.id]:q.rationale}

export function revisionNotice(q:Question){return hasQuestionRevision(q)?'Earlier question version. Your saved answer and result are unchanged; new practice uses the revised version '+questionById(q.id)?.version+'.':null}
