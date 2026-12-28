# AndCode v1.13.0 — Phase 4.7
Curriculum expansion · Original authored previews

## Release scope

Exact saved base: AndCode-v1.12.0-Phase-4.6.zip (SHA-256 7c4da7d723871478678ed34e35f97440c04e790e85b6a5f906552d1b7e2be2fb). Adds 20 original author-checked lessons and 100 original questions. All 96 previous lesson records and 480 question records, the complete 181-topic plan and all existing sources remain exactly unchanged. This is a cumulative release. No new dependencies or services, UI redesign, storage schema/format changes, Firebase configuration changes or local installation requirement. App code differences outside the catalog are limited to version display and export metadata.

| Track | Planned | Phase 4.6 | Phase 4.7 | Remaining |
|---|---:|---:|---:|---:|
| Technology | 91 | 46 | 53 | 38 |
| Management | 15 | 7 | 9 | 6 |
| Strategy | 32 | 8 | 11 | 21 |
| Applied | 43 | 35 | 43 | 0 |
| Total | 181 | 96 | 116 | 65 |

Subject A: 73 lessons / 365 questions. Subject B: 43 lessons / 215 questions. All 28 modules contain authored previews. All 43 planned Subject B lesson topics have material, but readers must not confuse topic inventory completion with independently reviewed content, exhaustive official syllabus alignment, authentic timed mocks or learner readiness. Authored coverage 116/181 = 64.09%; bank target 580/1000 = 58%. Remaining: 65 Subject A topics and 420 target questions (325 per-topic questions and at least 95 supplementary distinct items). Released lessons/questions remain zero under the existing quality gate.

## New content

| ID | Topic | Questions |
|---|---|---:|
| A17.01 | IT and business alignment | 5 |
| A20.01 | Innovation and R&D | 5 |
| A23.01 | Intellectual property | 5 |
| A01.08 | Information representation | 5 |
| A02.06 | Language and translation concepts | 5 |
| A03.06 | Storage and input/output | 5 |
| A04.04 | Performance indicators | 5 |
| A09.05 | Relational algebra | 5 |
| A10.09 | Network services | 5 |
| A11.07 | Network and endpoint defenses | 5 |
| A14.04 | Resources and estimates | 5 |
| A16.03 | Internal controls | 5 |
| B01.06 | Multi-step program scenarios | 5 |
| B02.10 | Mixed pseudocode fluency | 5 |
| B03.12 | Algorithm selection and mixed practice | 5 |
| B04.01 | Mathematical formulas in programs | 5 |
| B04.05 | AI search and decision trees | 5 |
| B04.07 | Mixed data scenarios | 5 |
| B05.02 | Shared responsibilities and vulnerabilities | 5 |
| B05.08 | Integrated security case studies | 5 |

The first authored lessons in modules A17, A20 and A23 were prioritized, along with all remaining B topics; nine additional A topics were selected to balance foundational and applied dependencies. Every lesson follows the established template: three objectives, concept explanation, two worked examples, common mistakes, guided task with two hints and solution, and five original four-option questions with reasoning for each answer choice. The 100 new questions are distributed 20 foundation, 60 intermediate and 20 intermediate/stretch; 25 correct stored choices each A/B/C/D, with runtime option order shuffling preserved.

## Author QA and reference use

- Preserves all prior lesson/question identifiers and versions. Validates exact plan and prior source entries, schema, objective references, unique stems, four distinct choices, choice feedback and counts.
- New QA checks all 100 new answer texts and recalculates reduction, payback, self-information/parity, storage time, throughput and utilization, Little's Law, relational algebra cardinalities, resource estimates, nested function/array traces, search costs, formula results, BFS/minimax, confusion statistics, squared distances and RPO/RTO outcomes. Recalculation detected an incorrect throughput key and clarified its rounding; the item was corrected before the validated build.
- References include existing catalog syllabus/outline, OpenDSA, PostgreSQL, NIST, MIT Little's Law and cloud references. New reference-only sources: WIPO overview, trade secrets and copyright (S55–S57), and an AWS shared-responsibility example (S58). Legal concepts are illustrative and jurisdiction-neutral. Cloud cases explicitly state control allocations or qualify service-dependent duties. New lesson examples and questions are independently authored from general concepts, not copied papers or textbooks.
- Pseudocode assumptions are stated (1-based indexing, inclusive loops, value parameters unless explicit shared array mutation, division semantics, tie rules where relevant). These are instructional examples, not official past-paper replicas.
- No independently approved/released curriculum, actual learner trial or official-style full mock equivalence is claimed. Physical-device testing and broader accessibility certification remain outstanding.

## Build and performance

Production TypeScript/Vite build successful. Fifteen static lesson packs plus one metadata asset; all 12 complete previous production packs retain byte-identical contents and filenames. The app entry bundle is 162.58 kB minified / 44.66 kB gzip (previous 162.32 / 44.60); largest emitted JS chunk remains the 233.97 kB framework. Workbox precaches all 16 curriculum assets within 33 entries totaling 1553.92 KiB. This retains full offline access after initial online caching; it is not lazy loading or a physical-device performance benchmark.

## Automated tests

150/150 tests across 12 files passed: all 136 prior tests plus 13 new Phase 4.7 validation/recalculation tests and 1 previous-release backup compatibility test. Old count-dependent assertions now reflect the cumulative inventory (without changing previous content). New compatibility test restores a v1.12.0 backup with an existing lesson, submitted answer and bookmark intact. No backup format or IndexedDB schema changes.

## Deployment

Existing GitHub Actions workflow, credentials and Firebase project stay unchanged. Upload the cumulative source preserving paths when ready; CI can build without local software installation. The reference dist is included as in prior packages but need not be uploaded. Do not upload node_modules, generated packs or credentials. Export a full backup, then apply the PWA update normally (do not clear browser storage). Settings → About displays 1.13.0. Intermediate ZIP releases may be skipped. No live deployment was performed.

## Browser QA results

- 27/27 Chromium/Playwright checks passed on the production build (2.3 minutes, four workers). The first attempt could not launch the environment's system browser; using the existing compatible bundled Chromium runtime resolved that environment-only failure and the full rerun passed.
- All three original lesson readers and all 113 expansion lesson readers (including the 20 new lessons) completed guided learning offline at 320 px. Expansion loops verify every section advances, page width stays within the viewport, hints and solutions display, completion is recorded, and axe checks on the tested guided views report no violations. The wider suite checks reference widths, themes, practice/review, lab, timed tests, storage, full backup and restore, and keyboard accessibility.
- These tests use desktop Chromium and emulated dimensions, not real iPhone or Android hardware, independent content review, or comprehensive accessibility certification.
