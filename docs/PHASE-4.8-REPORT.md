# AndCode v1.14.0 — Phase 4.8
Curriculum expansion · Author-checked previews

## Release scope

Exact saved base: AndCode-v1.13.0-Phase-4.7.zip (SHA-256 d5bfac5afabb83892bf8b9ba25e4614478ba04ae8e1fc92cc276efe47711ebab). This cumulative release appends 20 original lessons and 100 original questions to Subject A. All 116 prior lesson objects, 580 question objects, all 181 planned topic entries, all existing source records and the complete Subject B bank are unchanged. Existing UI, theme palettes, PWA navigation, database schema, backup format, study/practice/review/exam/lab controllers, dependency versions and Firebase hosting configuration are unchanged except display/export release labels. No live deployment, new paid services or local installation requirement.

| Track | Planned | Phase 4.7 | Phase 4.8 | Remaining |
|---|---:|---:|---:|---:|
| Technology | 91 | 53 | 65 | 26 |
| Management | 15 | 9 | 12 | 3 |
| Strategy | 32 | 11 | 16 | 16 |
| Applied | 43 | 43 | 43 | 0 |
| Total | 181 | 116 | 136 | 45 |

Subject A: 93 lessons / 465 questions (93/138 authored). Subject B: 43 lessons / 215 questions, unchanged. All 28 modules contain authored material. Topic inventory completion: 136/181 = 75.14%; target question-bank completion: 680/1000 = 68%. There are 45 unfilled A topics and 320 target questions left (225 per-topic questions plus at least 95 distinct supplementary items beyond 181×5). This reports authoring progress against the internal plan, not official exam-weight coverage, independently approved content or mastery. Released content remains zero under the existing independent-review gate.

## New content

| ID | Topic | Questions |
|---|---|---:|
| A01.09 | Signal and communication theory | 5 |
| A01.10 | Measurement and control | 5 |
| A02.01 | Algorithm representations | 5 |
| A02.05 | Programming paradigms | 5 |
| A03.05 | Buses and interfaces | 5 |
| A04.01 | System configurations | 5 |
| A05.05 | File and storage systems | 5 |
| A06.02 | Sequential circuits | 5 |
| A08.02 | Audio and video data | 5 |
| A09.08 | SQL modification and views | 5 |
| A10.01 | Network types and topologies | 5 |
| A11.08 | Secure applications | 5 |
| A14.01 | Project organization and integration | 5 |
| A15.02 | Service design and transition | 5 |
| A16.02 | Audit evidence and procedures | 5 |
| A17.02 | Business process modeling | 5 |
| A18.02 | Business requirements definition | 5 |
| A19.04 | Business goals and evaluation | 5 |
| A22.01 | Organization and management | 5 |
| A23.04 | Ethics and professional conduct | 5 |

Selected a cross-section of fundamental technical topics with gaps in management and strategy (12 technology, 3 management, 5 strategy). All planned mathematics/information-theory, computer architecture and audit/internal control topics now have author-checked material. Lessons each contain three objectives, concept blocks, two worked examples, common pitfalls, guided task with two hints and solution, summary, and five original four-option items with explanation of each choice. New items: 20 foundation, 60 intermediate and 20 intermediate/stretch; 25 stored correct positions for each A/B/C/D. Existing runtime shuffling is unchanged.

## Author QA and source use

- All 100 added answer keys checked. Independent recalculations include frequency periods, sampling threshold, symbol rate, control-state trace, flowchart loops, bus capacity, file block slack, sequential-register state and counter wrap, audio/video bit rates, SQL row updates, mesh cardinality, workflow duration, audit sample exceptions and scorecard changes. Verified representative SQL updates/deletions and ordinary view query behavior in a local in-memory SQLite database (illustrative portable query semantics, not testing PostgreSQL deployment).
- New references: Analog Devices sampling-rate glossary (S59), All About Circuits shift registers (S60), PostgreSQL data manipulation (S61), OWASP SQL injection, XSS and CSRF prevention references (S62–S64), OpenStax balanced scorecard (S65), ACM Code of Ethics publication (S66). Prior source mappings retained. All explanations and practice scenarios are original; sources are reference-only. No copyrighted textbook or past-paper reproduction.
- Explicit model assumptions: ideal band-limited baseband sampling with rate strictly above twice maximum frequency; decimal storage units and overhead exclusions; stated hysteresis thresholds and retained state; traditional abstract bus roles; rising-edge sampling and simultaneous register transition; ordinary non-materialized views; one undirected link per mesh pair. Application-security items focus on defense and authorized verification; professional-ethics scenarios are jurisdiction-neutral.
- All 20 new lessons are author-checked previews, not independently reviewed or validated against actual exam scoring. Independent educational review, learner trials, authentic full-length mock validation, current official-syllabus alignment review and real iPhone/Android hardware tests remain outstanding.

## Performance and compatibility

Seventeen generated curriculum packs (exactly eight lessons each) plus one metadata asset. All 14 complete previous production packs retain byte-identical content and filenames; the prior partial fifteenth pack is extended. Main application script 162.75 kB minified / 44.71 kB gzip (previous 162.58 / 44.66); largest JS chunk remains framework 233.97 kB. Workbox precaches all 18 curriculum assets among 35 entries totaling 1698.96 KiB. First successful online preload caches the entire bank. No physical-device benchmark or lazy-loading claim is made.

## Automated tests

164/164 unit and integration tests across 13 files passed: 150 prior tests plus 13 new Phase 4.8 data/authorship checks and one v1.13.0 backup restore compatibility check. Count-dependent previous assertions updated to the cumulative bank. Previous stored lesson, answered question and bookmark restore intact. TypeScript/Vite production build passed. No dependencies, storage schema, or backup format changes.

## Deployment

Keep the existing GitHub Actions workflow, secrets and Firebase project. Upload the cumulative source preserving directory paths when ready; CI can build without local installation. Reference dist is included as in prior releases; it need not be uploaded. Exclude node_modules, generated content packs, and credentials. Export a full study backup and apply the PWA update normally without clearing browser data. Settings → About displays 1.14.0. Intermediate releases may be skipped. No live deployment performed.

## Browser QA results

- 28/28 Playwright/Chromium tests passed on production build (2.1 minutes, five workers).
- All three original lesson readers and all 133 expansion lesson readers (including the new 20) completed end-to-end offline guided workflows at 320px. Expansion tests verified section advancement, no horizontal overflow, hints, solutions, completion state and automated axe checks on tested guided views. Regression suite covered navigation, themes, practice, review, Lab, timed tests, keyboard interaction, persistence and full backup restoration.
- These were desktop Chromium tests with viewport emulation, not independent educational review, actual iPhone/Android hardware testing, or comprehensive accessibility certification.
