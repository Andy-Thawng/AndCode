# Phase 4.2 — Curriculum expansion, AndCode v1.8.0
Date: 28 December 2026 · Original study previews · Independent review pending

## Scope and content inventory

Phase 4.2 adds 12 original lessons, five original questions per lesson. All previous 12 lesson snapshots (60 question and option identities, versions and explanations) are preserved exactly. The 28-module, 181-topic plan is unchanged. Lesson content is explicitly author-checked, not independently reviewed or released.

| ID | New lesson | Skill focus | Questions |
|---|---|---|---:|
| A01.02 | Signed and fixed-point numbers | Width, two’s complement, signed range and scale | 5 |
| A03.01 | CPU and instruction cycle | Registers, ALU, instruction fetch, branches | 5 |
| A03.03 | Memory hierarchy | Volatility, locality and weighted access time | 5 |
| A05.01 | Operating system roles | Kernel, processes, files and scheduling | 5 |
| A10.04 | Transmission calculations | Bit/byte units, efficiency, serialization and propagation | 5 |
| A19.01 | Competitive strategy | SWOT, PEST and generic positioning | 5 |
| A22.05 | Accounting basics | Accounting equation, accrual profit and statements | 5 |
| B01.04 | Boundary and edge-case reasoning | Counterexamples, inclusive endpoints and empty input | 5 |
| B02.05 | Counters, accumulators and nested loops | Trace sums, nested bounds and initialization | 5 |
| B02.06 | Arrays and indexing | Valid indices, dependent writes and counts | 5 |
| B03.03 | Binary search | Sorted input, bounds, midpoint and termination | 5 |
| B05.03 | Endpoint and malware protection | Scenario-specific prevention, detection, containment and recovery | 5 |

| Track | Planned lessons | Phase 4.1 previews | Phase 4.2 previews | Still planned |
|---|---:|---:|---:|---:|
| Technology | 91 | 6 | 11 | 80 |
| Management | 15 | 1 | 1 | 14 |
| Strategy | 32 | 0 | 2 | 30 |
| Applied (Subject B) | 43 | 5 | 10 | 33 |
| Total | 181 | 12 | 24 | 157 |

Subject A: 14 lessons / 70 questions. Subject B: 10 lessons / 50 questions. Preview progress: 24/181 (13.26%) planned lessons and 120/1,000 (12%) target bank items. Independently released: 0 lessons, 0 items. Remaining bank target is 880 items; no official exam score readiness claim.

## Content standards
- Every new lesson has three measurable learning objectives, four instructional sections (core concepts, two worked examples, common pitfalls), one guided exercise with two staged hints and a solution, and a summary.
- Every new lesson has five unique original items (foundation, three intermediate, one intermediate/stretch). Subject A has four choices; Subject B uses four or five choices for short original scenarios. Correct answer and option-specific explanations, timing estimates and objective/source identifiers are required. Each new item has letter-independent reasoning for shuffled option order.
- Examples define assumptions: specified width/signed encoding and scale, cache miss latency convention, decimal networking units, simplified CPU stages, integer boundaries and array indexing, floor midpoint and not-found sentinel, accrual accounting and incident-response policy.
- Checked source scope against official ITPEC outline (R02) and existing IPA mapping (R03, R04) and ITPEC sample reference (R05). Official materials remain references, not reproduced. Subject B pseudocode uses a simplified explicitly defined teaching notation; it is not a claim of exact exam notation or difficulty equivalence.
- Additional reference IDs: S14 OpenStax strategic positioning; S15 OpenStax financial accounting; S16 CISA ransomware guide; S17 OpenDSA binary search. No protected textbook pages, official questions or answer keys have been copied. No official endorsement.

## Integration and data safety
- Existing validated catalog and lesson renderer; no new dependencies, database schema, backup format or Firebase services.
- All 181 planned topic entries, all Phase 4.1 lesson and item snapshots, deployment configuration and dependency versions unchanged. Version metadata updated to 1.8.0; content release andcode-1.8.0-curriculum-preview.
- 120 eligible items can now exceed the existing safe session capacity of 100. Practice validates both availability and capacity; review's "all" option becomes "First 100 matching questions" when needed and prompts users to apply subject/module filters. Repository limits remain intact.
- PWA caches the replacement content and app shell after first successful online loading. Manual full backup before updating is recommended; do not clear site storage. Local study data stays on the same origin/profile.

## QA and release limitations
- Unit and integration checks: 78/78 passed (8 suites); all 120 question schemas, prior snapshot equivalence, 60 new answer keys and independently recomputed numeric/pseudocode results; 100-question practice/review capacity and old backup restoration.
- Production TypeScript/Vite build passed; Workbox generated 14 precache entries (871.71 KiB). Vite warns that the main JS chunk exceeds 500 kB (836.69 kB minified, 242.73 kB gzip). This is a nonblocking warning; future larger packs should use content splitting or staged cache loading to avoid bundle growth.
- Playwright Chromium: 23/23 passed. All 24 lesson flows exercised offline at 320 px (3 original + 21 expansion lessons), hints, solution, completion, progress, no horizontal page overflow and targeted WCAG axe checks; existing settings, themes, local persistence, practice/review, timed mini-tests, lab and backup regression tests pass.
- Actual Firebase deployment, physical iPhone installation and cross-device synchronization were not tested. Browser tests are not an independent accessibility audit. Content is author-checked only, not independently validated; all official exam/full-mock readiness gates remain in place.
- No paid services or local installation needed for the user's existing GitHub Actions deployment workflow. Free hosting usage remains subject to existing quotas.
