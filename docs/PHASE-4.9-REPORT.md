# AndCode v1.15.0 — Phase 4.9
Curriculum expansion · Author-checked previews

## Release scope

Exact saved base: AndCode-v1.14.0-Phase-4.8.zip (SHA-256 e09c5a160cb1d8e79e9b979d719e3cbf8009f511ce08a09d8e6cdc63dd2db877). This cumulative release appends 20 original Subject A lessons and 100 original questions. All 136 prior lesson objects, 680 questions, 181 planned topic entries, existing source records and Subject B records remain unchanged. Existing UI, themes, PWA infrastructure, navigation, local database schema, backup format, learning/practice/review/exam/lab controllers, dependency versions and Firebase hosting configuration are preserved except release labels. No live deployment or paid service was introduced.

| Track | Planned | Phase 4.8 | Phase 4.9 | Remaining |
|---|---:|---:|---:|---:|
| Technology | 91 | 65 | 78 | 13 |
| Management | 15 | 12 | 15 | 0 |
| Strategy | 32 | 16 | 20 | 12 |
| Applied | 43 | 43 | 43 | 0 |
| Total | 181 | 136 | 156 | 25 |

Subject A: 113 lessons / 565 questions (113/138 authored). Subject B: 43 lessons / 215 questions, unchanged. Every planned module contains authored material; all management and Subject B topic entries now have author-checked lessons. Topic inventory progress: 156/181 = 86.19%; question bank target progress: 780/1000 = 78%. These figures describe the internal syllabus mapping and authoring plan, not official exam-weight coverage, independently approved content or mastery. There are 25 unfilled Subject A topics and 220 target questions left (125 per-topic plus 95 supplementary beyond the base 181 × 5). Independently released content remains zero under the existing review gate.

## New original content

| ID | Topic | Questions |
|---|---|---:|
| A02.07 | Markup and other languages | 5 |
| A04.06 | System sizing and cost | 5 |
| A05.06 | Middleware and runtime | 5 |
| A05.07 | Development tools and open source | 5 |
| A06.03 | Embedded devices | 5 |
| A06.04 | Hardware selection and power | 5 |
| A07.01 | Interaction and interface styles | 5 |
| A07.03 | Interface evaluation and accessibility | 5 |
| A08.03 | Compression formats | 5 |
| A08.04 | Graphics and multimedia applications | 5 |
| A09.10 | Indexes and recovery | 5 |
| A10.03 | Media, data link and Ethernet | 5 |
| A10.10 | Wireless and network operations | 5 |
| A14.07 | Procurement and communications | 5 |
| A15.04 | Capacity, availability and continuity | 5 |
| A15.05 | Operations and facilities | 5 |
| A17.03 | Enterprise architecture and solutions | 5 |
| A17.04 | System adoption and evaluation | 5 |
| A18.03 | Procurement and vendor selection | 5 |
| A20.02 | Technology roadmaps | 5 |

The selection addresses the remaining gaps in A02–A10, completing these modules and the management track, and expands strategy by four lessons. Every lesson has three objectives, concepts, two worked examples, common errors, a guided exercise with two hints and solution, summary, and five original four-option items with a rationale and each-option feedback. The 100 answers are balanced across stored positions A/B/C/D (25 each). Runtime shuffling is unchanged. Difficulty: 20 foundation, 60 intermediate, 20 intermediate/stretch; classifications are author-assigned and not empirically calibrated.

## Author validation and reference provenance

- All 100 added answer keys verified in Phase 4.9 tests. Numerically verified: capacity headroom with single-failure tolerance, undiscounted TCO, usable battery energy and duty-cycle runtime, real-time margin and control-state retention, usability success rate, compression savings, uncompressed raster/video size, link serialization delay, switch MAC learning, availability, recovery-objective comparisons, cycle-time reduction and weighted scoring. Reviewed representative conceptual scenarios and feedback; refined distractors that were too unrelated to the question domain.
- New reference links: Open Source Initiative FAQ (S67); PostgreSQL WAL introduction and version-14 continuous archiving (S68–S69); MDN image format guide (S70); W3C WAI accessibility evaluation tools (S71); Cisco MAC learning configuration guidance (S72); IETF RFC 3411 SNMP architecture (S73); Cisco WPA3 overview (S74). Existing NIST RTO/RPO glossary, WAI, general textbooks and syllabus references retained. Full URLs are in the catalog sources. All material is original authoring with sources used as references; no copyrighted textbook or official past-paper reproduction.
- Assumptions: decimal bit/byte and MB units with excluded overhead stated, simplified constant-load battery estimates, explicitly weighted duty cycles, raw video size before compression, stated service windows, ordinary Ethernet MAC learning and VLAN flooding, full required continuous archive sequence for point-in-time restore, undiscounted lifecycle costs, and specified supplier scoring and mandatory criteria.
- Validation is not external expert approval. Independent subject-matter review, learner trials, exam-format calibration, further official-syllabus alignment checks and physical iPhone/Android testing remain pending. The bank remains pilot practice, not an official exam or official scoring prediction.

## Performance and compatibility

20 generated curriculum packs (19 full eight-lesson packs and one four-lesson pack) plus one metadata asset. All 17 previous complete production curriculum pack files are byte-identical, including filenames. Main application script 163.01 kB minified / 44.78 kB gzip (previous 162.75 / 44.71); largest JS asset framework 233.97 kB. Workbox precaches 38 entries containing all 21 curriculum assets, 1858.51 KiB total. No lazy-loading claim or physical-device performance benchmark. Entire installed bank remains available after successful online precaching.

## Automated tests

177/177 Vitest unit and integration checks passed (14 files): 164 prior checks, 12 Phase 4.9 checks and one v1.14.0 backup-restore check. All prior snapshots, current topic mapping, balanced keys and source IDs verified. Version-adjusted count assertions maintain cumulative regression coverage. TypeScript/Vite production build passed. Non-blocking warnings from upstream dependency comments and npm environment configuration did not prevent build. No dependencies, schema or backup format changed.

## Deployment

Keep existing GitHub Actions workflow, secrets and Firebase project. Upload cumulative source preserving directory paths when ready. The included dist is a reference build; GitHub Actions rebuilds it, so uploading dist is unnecessary. Do not upload node_modules, generated content packs or credentials. Export a full study backup before deployment. Finish timed tests or pause active untimed sessions before applying a PWA update. Settings → About displays 1.15.0. Intermediate releases may be skipped: the package includes all previous content. No live deployment performed.

## Next phase

Remaining 25 topics are A11.03, A11.09–10; A12.02–05, A12.08–09; A13.01, A13.03–05; A18.04, A19.05, A20.03; A21.02–04; A22.03–04, A22.07; A23.02–03, A23.05. Suggested next release: complete the 13 technology lessons and seven strategy lessons, leaving five for subsequent completion. After all topics, add distinct supplemental questions through a separate content-quality milestone, with independent validation before full-length mocks.

## Browser QA results

- Final run: 29/29 Playwright/Chromium tests passed on the production build with five workers.
- All three original lesson readers and all 153 expansion readers completed offline guided workflows at 320px; expansion checks verified progression, no horizontal page overflow, hints, solutions, completion and axe checks on the guided view. Also tested routes, imported Andō palettes, PWA offline functionality, review, practice, Lab, timed tests, keyboard interaction, persistence and backups.
- The initial rerun caught a test-list error (an original pilot with a different section sequence had been included in the expansion list). Corrected grouping to exactly all 153 version-1.0.0 lessons, retained the separate original-pilot coverage, and reran the entire browser suite successfully. No application workaround or weakened assertion was needed.
- Desktop headless Chromium with mobile viewport emulation is not proof of real-device compatibility or comprehensive accessibility compliance.
