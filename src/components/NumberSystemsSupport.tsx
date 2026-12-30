import {Link} from 'react-router-dom'

// A companion teaching clarification, not a change to frozen lesson snapshots
// or the existing question bank. These worked examples are not scored items.
export function NumberSystemsSupport(){
 return <details className="study-detail number-support">
 <summary>Step-by-step number systems guide</summary>
 <h3>1. A digit has a value and a position</h3>
 <p>Think of decimal 352: 3 hundreds + 5 tens + 2 ones = 352. The place values are 10², 10¹ and 10⁰. Start counting positions from zero at the right. Any nonzero base raised to zero is 1.</p>
 <div className="table-wrap" tabIndex={0} role="region" aria-label="Positional weights by base"><table><thead><tr><th scope="col">Base</th><th scope="col">Position 2</th><th scope="col">Position 1</th><th scope="col">Position 0</th></tr></thead><tbody><tr><th scope="row">10</th><td>100</td><td>10</td><td>1</td></tr><tr><th scope="row">2</th><td>4</td><td>2</td><td>1</td></tr><tr><th scope="row">8</th><td>64</td><td>8</td><td>1</td></tr><tr><th scope="row">16</th><td>256</td><td>16</td><td>1</td></tr></tbody></table></div>
 <p>Example: 1011₂ = 1×8 + 0×4 + 1×2 + 1×1 = 11₁₀. The subscript tells you the base, not another digit.</p>
 <h3>2. Convert using the target base</h3>
 <p>To convert decimal 30 to octal, divide by 8: 30 ÷ 8 = 3 remainder 6; 3 ÷ 8 = 0 remainder 3. Read the remainders from bottom to top: 36₈. Verify: 3×8 + 6×1 = 30.</p>
 <p>For hexadecimal, A = 10, B = 11, C = 12, D = 13, E = 14, F = 15. Example: 2D₁₆ = 2×16 + 13 = 45₁₀. Each hexadecimal digit represents four binary bits; each octal digit represents three.</p>
 <h3>3. Group binary digits from the point</h3>
 <p>Convert 110101₂ to octal by grouping three bits from the right: 110 | 101 → 6 | 5 = 65₈. For hexadecimal, group four bits: 0011 | 0101 → 3 | 5 = 35₁₆. Pad only the left side of the integer with zeros; do not change the value. Both equal 53₁₀.</p>
 <p>For fractional binary, group bits to the right of the point from left to right. Pad the final group on the right if needed. For example, 0.1011₂ = 0.101 | 100 → 0.54₈ = 0.6875₁₀.</p>
 <h3>4. Values after the point get smaller</h3>
 <p>In binary, the places after the point are 2⁻¹ = 1/2, 2⁻² = 1/4 and 2⁻³ = 1/8. Example: 11.011₂ = 2 + 1 + 0 + 0.25 + 0.125 = 3.375₁₀.</p>
 <Link className="text-link" to="/lab?tool=number">Practise conversions in the interactive lab</Link>
 </details>
}
