# AndCode v1.11.0 — Phase 4.5
Curriculum expansion · Original authored previews

## Release scope

Base: the exact saved AndCode v1.10.0 — Phase 4.4 ZIP (SHA-256 af3dcd3f899405ef370183e3f229f5b6aa266ca58b204fc989c097c311fccd11). This cumulative release adds 20 lessons and 100 original questions. All previous 56 lesson objects and 280 original question objects, all 181 planned topic records and all existing source entries are unchanged. UI, themes, PWA configuration, Firebase hosting, local database schema, backup format, practice/review/exam/lab controllers and dependencies remain unchanged apart from version labels. There is no live deployment, new service, paid dependency or local installation requirement for the user.

| Track | Planned | Phase 4.4 | Phase 4.5 | Remaining |
|---|---:|---:|---:|---:|
| Technology | 91 | 28 | 37 | 54 |
| Management | 15 | 3 | 5 | 10 |
| Strategy | 32 | 4 | 6 | 26 |
| Applied | 43 | 21 | 28 | 15 |
| Total | 181 | 56 | 76 | 105 |

Subject A **48 lessons / 240 questions**; Subject B **28 lessons / 140 questions**. Coverage of the planned topic inventory = 76/181 = 41.99%. Bank target progress = 380/1,000 = 38%. 620 questions remain toward that target. These percentages are authoring progress, not official exam score coverage, independent reviewer approval, or learner mastery. Every lesson currently holds five items; 181×5=905, so at least 95 supplementary questions will be needed beyond the per-lesson question sets to meet the 1,000-item bank target.

## New lessons

| ID | Topic | Items |
|---|---|---:|
| A01.03 | Floating-point precision | 5 |
| A03.04 | Cache and memory performance | 5 |
| A04.02 | Virtualization and cloud | 5 |
| A05.03 | Concurrency and deadlocks | 5 |
| A09.03 | ER diagrams and constraints | 5 |
| A09.09 | Transactions and concurrency | 5 |
| A10.07 | Routing and switching | 5 |
| A11.06 | Hashes and signatures | 5 |
| A12.01 | Requirements engineering | 5 |
| A14.02 | Scope and WBS | 5 |
| A15.01 | Service management and SLA | 5 |
| A19.02 | Portfolio and growth choices | 5 |
| A22.02 | Operations research | 5 |
| B01.02 | Trace tables | 5 |
| B01.05 | Debugging logic | 5 |
| B03.05 | Efficient sorting and merging | 5 |
| B03.08 | Linked lists | 5 |
| B03.10 | Graphs and graph traversal | 5 |
| B04.02 | Integer algorithms | 5 |
| B05.05 | Logging, supervision and separation of duties | 5 |

## Authoring standards and validation
- Each lesson has three measurable objectives, core concepts, two worked examples, common mistakes, a guided exercise with two hints and a solution, a summary, and five questions. New questions: 20 foundation, 60 intermediate and 20 intermediate/stretch, original examples rather than reproductions of textbook/past-paper questions.
- All 100 new answer keys directly checked. Computational and trace cases recalculated in automated tests; concept choices reviewed against the stated scenario. Distractors have specific explanatory feedback, and objective coverage, key uniqueness, IDs, references, block shapes, duplicate stems and prior snapshot preservation tested. Correct option positions in stored data: exactly 25 each of A/B/C/D; runtime shuffling remains unchanged.
- Explicit conventions: binary32 normal representation and rounding ties-to-even for the toy format, hit lookup vs extra miss penalty, cache replacement, model-level shared responsibility, synchronization and resource assumptions, referential constraints, permissible transaction schedules, longest prefix, trust and certificate assumptions, SLA counting windows, product/market thresholds, optimization constraints, EOQ and Little's law assumptions, 1-based arrays, inclusive for bounds, link/reference and graph discovery conventions, integer quotient/remainder domains and security review controls.
- Supplementary sources recorded in the catalog as reference-only: NIST SP 800-145, PostgreSQL transaction documentation, RFC 3222, NIST digital signature/HMAC definitions, Oracle numerical computation guide, PMI WBS reference, OpenStax marketing strategy, MIT Little's law and an operations management text for EOQ. Mapped to existing official ITPEC outline/IPA syllabus records; no new claim of direct official exam-weight alignment.
- Content is **author-checked preview**, not independently validated or released. Independent review, learner trials, official exam authenticity and question bank sufficiency remain gating milestones. The applied questions use the project's stated pedagogical pseudocode conventions, not a claim that every example exactly reproduces official notation or difficulty.

## Content engine and PWA

The Phase 4.4 static partitioning remains intact: ten curriculum packs of at most eight lessons, plus metadata; build hooks generate these from the single canonical catalog. All seven previous curriculum pack JavaScript assets are byte-identical and retain the same filenames. Main JS is 162.15 kB minified / 44.56 kB gzip (previous 161.89 / 44.49 kB), even after adding 100 questions. Largest asset is the framework chunk (233.97 kB); no >500 kB chunk warning. Workbox precache includes all eleven curriculum assets, 28 entries total (1262.49 KiB). The first online load still assembles the complete bank; caching reuses unchanged assets on later updates where available. No physical-device performance benchmark.

## QA
- Final automated logic run: 121/121 tests across ten test files. This includes 14 additional checks (13 Phase 4.5 test cases and one prior-version backup test), plus all previous suites, updated availability/count assertions, unchanged prior data, option consistency and recalculated traces.
- Production build succeeded, including TypeScript compilation and service worker generation.
- Verified all seven prior production curriculum packs match the base archive bytes; all eleven current assets are present in the service worker precache manifest.
- Full v1.10.0 backup regression with old lesson, answer, and bookmark passed; older format and version compatibility tests remain. No storage schema or sync change.

## Deployment
Keep the existing GitHub Actions workflow and Firebase project. Upload the latest cumulative source preserving folder paths, including scripts, updated src/content/catalog.json, package files, tests and docs. Do not upload node_modules, generated packs, dist or credentials; CI regenerates packs and builds production. Export a full backup first and apply the PWA update normally, without clearing browser storage. Skip intermediate release deployments if desired. Check Settings → About AndCode for v1.11.0 after update. No live deployment was performed.

## Browser QA results
- Chromium/Playwright: all 24 distinct browser checks passed across the full suite plus targeted retest. The first complete run passed 23/24 in 3.7 minutes; the one failure was a stale test assertion expecting the earlier Subject A count (175 rather than 240). After updating that expectation, the full affected practice workflow passed on a targeted run against the identical production build. No application change was required.
- Original three lesson flows and all 73 expansion lessons completed offline at 320 px, including guided hints/solution, mobile overflow checks and axe checks on tested views. Theme, timed practice, labs, review, backup and keyboard-accessibility regression passed. This is automated desktop Chromium emulation, not a complete physical iPhone/Android test or comprehensive accessibility certification.
