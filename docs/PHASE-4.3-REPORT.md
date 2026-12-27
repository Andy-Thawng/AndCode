# AndCode v1.9.0 — Phase 4.3 Curriculum Expansion
28 December 2026 · Original study previews · Independent review pending

## Inventory and scope
Base package: saved AndCode v1.8.0 Phase 4.2; exact previous 24 lessons, 120 item snapshots, source identities, planned topics and dependency versions retained.

| ID | Newly authored lesson | Skills | Items |
|---|---|---|---:|
| A01.06 | Combinatorics and probability | Arrangements, selection, dependent draws, conditional probability, expectation | 5 |
| A04.05 | Reliability and availability | Uptime/repair metrics, independent series/parallel availability | 5 |
| A09.06 | SQL selection and grouping | WHERE, grouping, HAVING, ordering and NULL | 5 |
| A10.06 | Subnetting and CIDR | IPv4 masks, aligned ranges, usable host capacity | 5 |
| A11.04 | Authentication and authorization | Identity, factor categories, certificates, access models and least privilege | 5 |
| A12.06 | Test design techniques | Equivalence, boundaries, decisions and coverage | 5 |
| A15.03 | Incident and problem management | Service restoration, priority, recurrence and controlled changes | 5 |
| A22.06 | Costs, margins and break-even | Unit contribution, break-even, target profit and rounding | 5 |
| B02.07 | Two-dimensional and nested arrays | Index bounds, jagged rows, nested traversals | 5 |
| B03.04 | Simple sorting | Selection, bubble and insertion traces | 5 |
| B03.06 | Stacks | LIFO, bounded operations, postfix processing, brackets | 5 |
| B05.06 | Backup and disaster recovery | RPO, RTO, restore chains and verification | 5 |

| Track | Planned | Phase 4.2 | Phase 4.3 | Pending authoring |
|---|---:|---:|---:|---:|
| Technology | 91 | 11 | 17 | 74 |
| Management | 15 | 1 | 2 | 13 |
| Strategy | 32 | 2 | 3 | 29 |
| Applied (Subject B) | 43 | 10 | 14 | 29 |
| Total | 181 | 24 | 36 | 145 |

Subject A: 22 lessons / 110 questions; Subject B: 14 lessons / 70 questions. Authoring progress: 36/181 = 19.89% of planned lessons; 180/1000 = 18% of target question bank. Remaining bank target: 820. Independently released lessons/items: 0/0. No claim of exam readiness or official equivalence.

## Standards and references

Each new preview uses three measurable objectives, four sections (core concepts, two worked examples and common mistakes), a guided exercise with two hints and solution, and a concise summary. Five original questions per lesson progress foundation → three intermediate → intermediate/stretch. Choices and individual explanations use stable IDs and reasoning independent of displayed option order. No official exam questions or textbook material reproduced.

The official ITPEC common exam outline effective April 2024 (R02) identifies programming, arrays, stacks, sorting and information security including backup; the historical English IPA syllabus (R03), Japanese IPA alignment reference (R04) and sample (R05) remain scope references. Teaching notation is defined in each lesson and is not represented as exact exam syntax. Technical reference additions S18–S26: PostgreSQL aggregate functions, RFC 4632, ISTQB CTFL syllabus, OpenStax managerial accounting, NIST RPO/RTO and identity/access glossary, and Atlassian service-management overview. Availability cross-check: IBM Redbooks https://www.redbooks.ibm.com/redbooks/pdfs/sg247839.pdf and NIST series reliability https://itl.nist.gov/div898/handbook/apr/section1/apr182.htm. Content is original and these sources are linked as references only.

Explicit assumptions: conventional IPv4 subnets exclude /31 and /32 special use, independent component availability models do not account for shared failures, SQL results order only where specified, NULL aggregation is defined, boundary and branch metrics have stated denominators, sorting passes and indexing are defined, backup chain and measured objectives are explicitly stated, and accounting uses fictional constant-cost examples.

## Compatibility and release
- No changed database schema, PWA layout, existing theme definitions, backup format, dependencies or Firebase configuration.
- App version 1.9.0; content release andcode-1.9.0-curriculum-preview. All existing 181 topic plans, 24 lesson snapshots and source records unchanged exactly.
- Existing practice/review session ceiling 100 remains. Subject A has 110 items, so use module/difficulty filters or multiple sessions for larger banks; review all uses the first 100 matches when needed.
- Existing GitHub Actions deployment workflow remains intact; export full backup before updating and preserve origin/profile. No npm installation needed on the user's device.
- Next expansion should separate large curriculum payloads into bounded offline-cacheable chunks before approaching service-worker precache file size limits. No sync or full official mocks included.

## Validation
- Unit/integration: 90/90 across eight suites passed. Validated all 180 questions and 36 lessons, checked all 60 new answer keys and recomputed numeric, SQL and pseudocode examples. Preserved exact older content and verified full v1.7.0 and v1.8.0 backup recovery, old preferences, identifiers, answers and bookmarks, and the 100-item practice/review ceiling.
- TypeScript and Vite production build succeeded. Workbox precaches 14 entries, 966.93 KiB. The main JS bundle is 933.94 kB minified and 266.71 kB gzip. Vite warns about exceeding 500 kB; this is nonblocking but larger future content packs need staged offline-friendly loading rather than unlimited monolithic growth.
- Chromium Playwright: 23/23 passed. Completed all 36 lesson readers offline at 320px (3 original + 33 expansion lessons); tested guided hints/solutions, completion, progress, no horizontal page overflow, targeted axe WCAG checks and prior feature regressions, including all palettes, lab, practice, review, timed mini-tests and full backup.
- This is author QA, not independent content review or a complete accessibility audit. Actual Firebase deployment and physical iPhone tests not performed. No paid services were introduced.
