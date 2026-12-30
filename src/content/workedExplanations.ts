import type {Question} from './schema'

// Author-reviewed supplemental teaching explanations. The scored question,
// answer key, distractors and stored snapshot remain immutable. Match the exact
// version and correct option before using the supplement.
export const workedExplanations:Readonly<Record<string,{answer:string,working:string}>>={
 'A01.06-Q01@1.0.0':{answer:'12',working:'Choose the first role in 4 ways. The two roles are distinct, so after choosing the first student, only 3 students remain for the other role. Multiply the choices: 4 × 3 = 12. Dividing by 2 would count unordered pairs rather than distinct roles.'},
 'A01.08-Q02@1.0.0':{answer:'4',working:'Self-information is −log₂(p). Since 1/16 = 2⁻⁴, log₂(1/16) = −4. Negate it to obtain 4 bits.'},
 'A01.09-Q02@1.0.0':{answer:'0.5 ms',working:'Convert 2 kHz to 2,000 cycles per second. Period = 1/frequency = 1/2,000 s = 0.0005 s. Multiply seconds by 1,000 to express the period in milliseconds: 0.5 ms.'},
 'A02.04-Q03@1.0.0':{answer:'78',working:'When i=1, the inner loop executes once; when i=2, twice; and so on. Add 1 + 2 + … + 12. The sum of the first n positive integers is n(n+1)/2, so 12×13/2 = 78 executions.'},
 'A03.04-Q03@1.0.0':{answer:'12 ns',working:'Every access incurs the 4 ns lookup. Only misses pay the additional 80 ns. The miss rate is 1−0.90 = 0.10, so the average extra time is 0.10×80 = 8 ns. Add the lookup time: 4+8 = 12 ns.'},
 'A05.04-Q02@1.0.0':{answer:'3,132',working:'Divide the byte address by the page size. The quotient is the zero-based page number and the remainder is the offset. Since 900 = 3×256 + 132, the page is 3 and the offset is 132 bytes, which is less than 256.'},
 'A05.04-Q03@1.0.0':{answer:'9232',working:'The page table maps virtual page 4 to physical frame 9. The beginning of that frame is 9×1,024 = 9,216 bytes. The displacement within the page is unchanged by translation; add 16 bytes to obtain physical address 9,232.'},
 'A06.02-Q05@1.0.0':{answer:'3',working:'Modulo 8 means the counter cycles through 0–7. Starting at 6, the five active edges advance it to 7, 0, 1, 2, then 3. Equivalently (6+5) mod 8 = 3.'},
 'A15.01-Q03@1.0.0':{answer:'1 hour',working:'A target of 99.5% availability permits 0.5% counted downtime. Convert the percentage to a fraction: 0.5/100 = 0.005. Multiply by the 200-hour measurement window: 0.005×200 = 1 hour.'},
 'A19.04-Q04@1.0.0':{answer:'25%',working:'The absolute decrease is 8%−6% = 2 percentage points. Relative reduction divides that decrease by the original 8%: 2/8 = 0.25 = 25%. A two-percentage-point reduction is not the same as a 2% relative reduction.'},
 'B04.07-Q04@1.0.0':{answer:'(75%,60%)',working:'Precision asks how many predicted positives are true: TP/(TP+FP) = 9/(9+3) = 75%. Recall asks how many actual positives were detected: TP/(TP+FN) = 9/(9+6) = 60%. True negatives are not in either denominator.'},
 'B04.07-Q05@1.0.0':{answer:'B, distance squared 4',working:'Use squared Euclidean distance (x₁−x₂)²+(y₁−y₂)². From (3,2), A gives (3−1)²+(2−4)²=8; B gives (3−5)²+(2−2)²=4; C gives 0²+(2−5)²=9. The smallest squared distance is 4. Taking square roots does not change the order.'},
 'B02.10-Q05@1.1.0':{answer:'7',working:'Start v=A[1]=4. At i=2, pick(4,1)=4−1=3. At i=3, pick(3,6)=3+6=9 because 3<6. At i=4, pick(9,2)=9−2=7. The final value is 7.'},
 'B03.06-Q06@1.0.0':{answer:'14',working:'Push 8 and 3. Subtraction pops the right operand 3 and the left operand 8, leaving 5. Push 2; multiplication replaces 5 and 2 with 10. Push 4; addition leaves 14 on the stack.'},
 'B03.01-Q06@1.0.0':{answer:'10',working:'g(5) calls g(3), which calls g(1). The base case returns 2 for n≤1. Unwind: g(3)=3+2=5, then g(5)=5+5=10. The recursive argument falls by 2 each time.'},
 'B04.06-Q02@1.0.0':{answer:'6',working:'UTF-8 uses one byte for U+0042, two for U+00A9, and three for U+6C34. Add the encoded lengths, 1+2+3=6 bytes. The question excludes a byte-order mark, so no extra bytes are counted.'}
}
export function workedExplanation(q:Question){
 const supplement=workedExplanations[q.id+'@'+q.version]
 return supplement&&q.options.find(o=>o.id===q.correctOptionId)?.text===supplement.answer?supplement.working:null
}
