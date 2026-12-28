# AndCode v1.12.0 — Phase 4.6
Curriculum expansion · Original authored previews

## Release scope

Base: exact saved AndCode v1.11.0 — Phase 4.5 archive, SHA-256 f7c969dd13ad9c4187808823288e6684ce604191c4e78bb5594c84faf1cb58ae. Adds 20 original lessons and 100 original questions. All 76 prior lesson and 380 question objects, all 181 planned topic records and prior source entries remain unchanged. The UI, themes, PWA, database schema, practice/review/exam/lab controllers, dependencies and Firebase hosting configuration are preserved except for release labels. No live deployment, new dependencies, paid services or local installation requirement.

| Track | Planned | Phase 4.5 | Phase 4.6 | Remaining |
|---|---:|---:|---:|---:|
| Technology | 91 | 37 | 46 | 45 |
| Management | 15 | 5 | 7 | 8 |
| Strategy | 32 | 6 | 8 | 24 |
| Applied | 43 | 28 | 35 | 8 |
| Total | 181 | 76 | 96 | 85 |

Subject A: 61 lessons / 305 questions. Subject B: 35 lessons / 175 questions. Authored topic inventory progress 96/181 = 53.04%; original question-bank target progress 480/1000 = 48%. 520 questions remain toward the 1,000-item target (181×5 = 905 per-topic questions, so a minimum of 95 must eventually be supplementary distinct practice). These are authoring counts, not official examination-weight coverage, independent review, released scoring, or learner mastery.

## New lessons

| ID | Topic | Questions |
|---|---|---:|
| A02.03 | Search and sort families | 5 |
| A05.04 | Memory management | 5 |
| A07.02 | Usability and human factors | 5 |
| A08.01 | Digital image and color | 5 |
| A09.01 | Database models and DBMS | 5 |
| A10.05 | IPv4 and IPv6 | 5 |
| A11.02 | Threats and vulnerabilities | 5 |
| A12.07 | Integration and system tests | 5 |
| A13.02 | Agile and iterative delivery | 5 |
| A14.06 | Project risk and quality | 5 |
| A16.01 | Audit purpose and independence | 5 |
| A18.01 | Systems planning and feasibility | 5 |
| A19.03 | Marketing | 5 |
| B01.01 | Reading program specifications | 5 |
| B01.03 | Fill missing statements | 5 |
| B02.09 | References, objects and undefined values | 5 |
| B03.11 | String and array transformations | 5 |
| B04.03 | Bitwise algorithms | 5 |
| B04.06 | Character encoding algorithms | 5 |
| B05.01 | Physical and environmental security | 5 |

## Authoring standards and checks

- 20 lessons each provide 3 objectives, core concepts, 2 worked examples, common mistakes, guided exercise with 2 hints and solution, summary, and 5 original questions. New bank: 20 foundation, 60 intermediate, 20 intermediate/stretch; 25 correct stored positions each A/B/C/D. Runtime option shuffling remains unchanged. All options receive explanatory feedback; question stems, IDs, source references and objective mapping validated across the cumulative catalog.
- Calculations/algorithm traces checked for search and sort trade-offs, FIFO page replacement, address translation, task success and efficiency, image size and units, IP prefix/address notation, risk expected loss, payback, market metrics, specification boundaries, swaps, adjacent counting, object identity, string overlap and array mutation, fixed-width masks, bit count, and UTF-8 encoding/decoding. Concept questions are reviewed against stated scenarios. Test checks distinguish exact key assertions from independent numerical/algorithmic recalculation.
- Teaching conventions explicitly state 1-based indexing, inclusive integer loop endpoints, pre/postconditions, object references and null guarding, string overlap, sequential mutation, unsigned bit widths, validated Unicode scalar ranges, uncompressed raster overhead exclusions, and other model assumptions.
- Supplemental reference-only sources: W3C accessibility evaluation, RFC 1918 and RFC 4291, NIST threat/vulnerability definitions and SP 800-53, Scrum Guide, IIA Global Internal Audit Standards, OpenStax marketing, Unicode Technical Report 17. Existing ISTQB, syllabus, official outline and pseudocode sample references remain. No reproduction of protected textbooks, source questions or examples. No claim of updated official exam weights or direct duplication of official notation.
- Content is author-checked preview only. Independent subject-matter review, actual learner trial, released scoring and official-style full mocks remain gated. No physical-device testing or comprehensive accessibility certification is claimed.

## PWA and performance

Twelve generated packs, exactly eight lessons per pack, plus metadata. Nine full v1.11.0 packs retain exact original production filenames and bytes; the previous partial tenth pack is extended. Main application script 162.32 kB minified / 44.60 kB gzip (previous 162.15 / 44.56). Largest asset is the 233.97 kB framework chunk; no oversized (>500 kB) warning. Workbox precaches all 13 curriculum assets among 30 entries totaling 1415.34 KiB. First successful online load still includes the whole available bank. Later updates can reuse unchanged asset hashes; no device benchmark or reduced total first load is claimed.

## QA
- 136/136 automated tests across 11 test files; 15 new cases (14 Phase 4.6 checks and one prior-version backup compatibility test). Prior assertions updated for new counts. Schema and assembly checks, all 100 new answer key checks, numerical/algorithm recomputation, existing practice/review/exams/lab/storage tests and prior snapshots pass.
- Production TypeScript/Vite build and Workbox generation succeed. Verified every full prior pack remains identical; all 13 curriculum assets precached.
- v1.11.0 saved lesson + submitted question + bookmark backup regression passes; older formats and versions still tested. No schema, sync or backup-format changes.

## Deployment
Preserve existing GitHub Actions workflow, secrets and Firebase project. Upload the cumulative source preserving paths, including scripts, src/content/catalog.json, package files, tests and docs. No need to install software locally. Do not upload node_modules, generated packs, dist, or credentials; CI prepares content and builds. Export a full backup and apply the PWA update normally. Do not clear browser storage. Settings → About displays 1.12.0. Intermediate versions may be skipped. No live deployment was performed.

## Browser QA results
- 24/24 Chromium/Playwright checks passed on the complete production build (5.3 minutes); no failures or retest required.
- The original three lesson readers and all 93 expansion lesson readers completed their guided flows offline at 320 px, including hints and solutions, responsive overflow checks, and axe checks on tested views. Practice/review, labs, timed tests, keyboard-accessibility regression, themes, persistence and full backup restoration all passed.
- These are automated desktop Chromium tests including phone-width emulation, not independent educational review, real iPhone/Android testing or comprehensive accessibility certification.
