# AndCode v1.16.0 — Phase 4.10
Curriculum expansion · Author-checked previews

## Release scope

Exact base: AndCode-v1.15.0-Phase-4.9.zip (saved SHA-256 d91d10f158ab27e87bb2ef3866623bbb8e9e64af35a184866fa4cfa6983166f2; local file verified). This cumulative release appends 20 original Subject A lessons and 100 original questions. All 156 prior lesson objects, 780 questions, all 181 planned topic entries, existing source records and Subject B content remain unchanged. Existing UI, Andō themes, PWA infrastructure, navigation, local database schema, backup format, learning/practice/review/exam/lab controllers, dependency versions and Firebase hosting configuration are preserved except release labels. No live deployment or paid service introduced.

| Track | Planned | Phase 4.9 | Phase 4.10 | Remaining |
|---|---:|---:|---:|---:|
| Technology | 91 | 78 | 91 | 0 |
| Management | 15 | 15 | 15 | 0 |
| Strategy | 32 | 20 | 27 | 5 |
| Applied (Subject B) | 43 | 43 | 43 | 0 |
| Total | 181 | 156 | 176 | 5 |

Subject A: 133/138 lessons / 665 questions; Subject B: 43/43 lessons / 215 questions. The business strategy track has the only remaining planned topic gaps. All 28 modules contain authored material. Topic inventory 176/181 = 97.24%; question bank target 880/1,000 = 88%. These report authoring progress against an internal plan, not official exam-weight coverage, independently approved content or mastery. Five topics and 120 target questions remain, comprising 25 base questions and 95 supplemental beyond the existing five-per-lesson model. Independently released content remains zero under the existing review gate.

## New original content

| ID | Topic | Items |
|---|---|---:|
| A11.03 | Risk management and ISMS | 5 |
| A11.09 | Operational security and resilience | 5 |
| A11.10 | Security standards and evaluation | 5 |
| A12.02 | System architecture design | 5 |
| A12.03 | Software modeling | 5 |
| A12.04 | Modular and detailed design | 5 |
| A12.05 | Construction and code quality | 5 |
| A12.08 | Installation and acceptance | 5 |
| A12.09 | Maintenance and retirement | 5 |
| A13.01 | Development lifecycle models | 5 |
| A13.03 | Development environment and intellectual property | 5 |
| A13.04 | Configuration and change control | 5 |
| A13.05 | Quality, automation and process improvement | 5 |
| A18.04 | Investment evaluation | 5 |
| A19.05 | Business management systems | 5 |
| A20.03 | Technology planning and evaluation | 5 |
| A21.02 | Engineering and manufacturing systems | 5 |
| A21.03 | E-business | 5 |
| A21.04 | Consumer and industrial devices | 5 |
| A22.03 | Industrial engineering and quality tools | 5 |

Selection: complete the 13 remaining technology topics across security, system development and development management, and address seven strategy gaps across system selection, business management, technology planning, engineering, electronic commerce, devices and industrial quality. Each lesson has three objectives, concept blocks, two worked examples, common mistakes, guided exercise with two hints and worked solution, summary, and five four-option questions with rationale and explanation of each option. Correct stored positions A/B/C/D exactly 25 each; runtime choice shuffling remains unchanged. Difficulty classifications are author-assigned: 20 foundation, 60 intermediate, 20 intermediate/stretch; not empirically calibrated.

## Reference provenance and author validation

Added reference links verified against authoritative public landing pages: NIST SP 800-30 Rev. 1 risk assessment (S75), ISO/IEC 27001:2022 public ISMS overview (S76), NIST SP 800-61 Rev. 3 incident response (S77), Common Criteria portal (S78), IEEE Computer Society SWEBOK knowledge areas (S79), OMG UML overview (S80), OpenStax payback and accounting return chapter (S81), OpenStax factory technology chapter (S82), OpenStax Internet/cloud/IoT chapter (S83), NIST SP 800-82 Rev. 3 operational technology security (S84), NISTIR 8259A (S85), ASQ seven basic quality tools/control chart/Pareto public pages (S86–S88). URLs in the source catalog. Reused earlier syllabus and resource links. References are used for original teaching material, not copied official questions, textbook text or paywalled standard clauses.

All 100 key choices and rationales verified in Phase 4.10 author tests. Recalculated frequency-based expected annual loss and net treatment benefit, RTO/RPO comparisons, independent serial dependency availability, state transitions, boundary test sets, accumulator trace, migration control totals, defect density and executed-test pass rate, equal and nonuniform payback, revised payback under sensitivity, lifecycle cost, BOM net requirements, conversion and commission, sensor payload, cumulative Pareto share and good output/labor-hour. Conceptual checks cover scoped assurance, OOAD/UML, lifecycle tradeoffs, dependency and intellectual-property governance, retirement, operations and quality. New scenarios use explicit simplifying assumptions (independence for availability, annual loss estimates rather than certainties, uniform inflow for fractional payback, no undisclosed cost components, defined measurement denominators, raw data without overhead). Security and occupational operations scenarios are defensive and governance-oriented. License examples are educational general concepts, not jurisdiction-specific legal conclusions. Investment examples are hypothetical corporate cash-flow concepts, not personal advice.

Independent subject-matter review, learner trials, exam-format calibration, further official-syllabus alignment verification, and physical iPhone/Android testing are pending. Material remains separately labeled author-checked pilot practice, not actual exam papers or a score predictor.

## Build and compatibility

22 generated eight-lesson static curriculum packs plus one metadata asset. 19 previously complete packs (152 lessons) are byte-identical with filenames preserved; the previous partial twentieth pack is extended to eight lessons, and packs 21 and 22 are new. App script 163.18 kB minified / 44.81 kB gzip (prior 163.01 / 44.78); framework 233.97 kB remains the largest JS asset. Workbox precaches 40 assets (2033.64 KiB), including all 23 curriculum assets. Entire installed bank remains available after successful online precaching. No lazy-load or physical-device benchmark claim.

190/190 Vitest unit and integration tests across 15 test files passed: 177 prior tests, 12 new Phase 4.10 checks and one v1.15.0 backup restore check. The test restores earlier saved lesson progress, answer history and bookmarks. Count assertions updated to cumulative values without altering prior snapshot checks. TypeScript/Vite production build passed. Nonblocking dependency annotation/npm environment warnings are unchanged. No new dependencies, schema or backup format changes.

## Deployment

Keep existing GitHub Actions workflow, secrets and Firebase project. Upload cumulative source preserving paths; CI builds and deploys using existing configuration. Reference dist is included, not necessary to upload. Exclude node_modules, local generated packs and credentials. Export a full study backup if possible; finish active timed tests or pause untimed sessions before applying the PWA update. Settings > About shows 1.16.0. Superseded intermediate packages may be skipped. No live deployment performed.

## Next steps

The remaining five topic IDs: A22.04 Business data analysis; A22.07 Financial evaluation; A23.02 Privacy and security obligations; A23.03 Employment, transactions and contracts; A23.05 Standards and compliance. Completing these five lessons with 25 items yields 181/181 topics and 905/1,000 questions. Later add 95 distinct supplemental items after designing a compatible supplemental-bank schema and workflow (the current model expects exactly five items per pilot lesson), review for ambiguity, and ensure topic/difficulty distribution and meaningful mock readiness. Do not treat topic-count completion as official certification, released scoring, mastered knowledge or complete MVP.

## Browser QA results

- 30/30 Playwright/Chromium tests passed on the production build, five workers, 2.1 minutes.
- All three original pilot readers and all 173 expanded readers completed guided offline workflows at 320px with navigation, hints, solutions, completion, horizontal overflow checks and automated axe checks for the guided expansion views. Previous six expansion batches were kept intact, with a seventh covering all 20 new lessons. Other checks covered responsive routes, themes, offline shell, practice and review, Lab, timed tests, keyboard access, storage and backup restore.
- Headless desktop Chromium with viewport emulation is not comprehensive accessibility certification or proof of compatibility on physical hardware.
