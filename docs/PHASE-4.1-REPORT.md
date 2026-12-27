# Phase 4.1 — Curriculum expansion | AndCode v1.7.0

Date: 2026-12-28 (Yangon). Baseline: v1.6.0, Phase 0–2 planning, Phase 3.1–3.7 implementation.

## Delivered

9 new original author-checked lessons (v1.0.0) and 45 new original answer-explained questions. Existing 3 lessons and 15 items (v0.2.0) are unchanged as data. Total 12 lessons / 60 items. No unlicensed textbooks or official questions copied. No source material downloaded or bundled; links are references only. All questions are usable in the existing Learn, Practice, Review and timed pilot flows. The app is not an official product.

| ID | Lesson | Subject / track | Version | Items | Main objectives |
|---|---|---|---|---:|---|
| A01.01 | Number systems | A technology | 0.2.0 retained | 5 | Radix, base conversions, fractions |
| A01.05 | Sets and Boolean algebra | A technology | 1.0.0 | 5 | Set operations, truth tables, De Morgan |
| A02.02 | Data structures and abstract types | A technology | 1.0.0 | 5 | Arrays/lists, stacks/queues, trees/graphs |
| A09.02 | Tables, keys and relationships | A technology | 1.0.0 | 5 | PK/FK, cardinality, junction tables |
| A10.02 | OSI and TCP/IP | A technology | 1.0.0 | 5 | Layers, protocol roles, encapsulation |
| A11.01 | Security objectives and assets | A technology | 1.0.0 | 5 | CIA, assets, safeguards |
| A14.03 | Schedule and critical path | A management | 1.0.0 | 5 | Dependencies, ES/EF, LS/LF, total float |
| B02.01 | Notation and assignment | B applied | 0.2.0 retained | 5 | Variables, copy, assignment |
| B02.03 | Selection | B applied | 1.0.0 | 5 | Branches, boundaries, nested selection |
| B02.04 | Iteration | B applied | 1.0.0 | 5 | While/for/do, counters, termination |
| B03.02 | Linear search | B applied | 1.0.0 | 5 | One-based array, first/last/count, absent/empty |
| B05.04 | User roles and access management | B applied | 0.2.0 retained | 5 | Authorization, least privilege, separation |

| Track | Author-checked lessons / planned | Author-checked items | Still planned |
|---|---:|---:|---:|
| A technology | 6 / 91 | 30 | 85 |
| A management | 1 / 15 | 5 | 14 |
| A strategy | 0 / 32 | 0 | 32 |
| B applied | 5 / 43 | 25 | 38 |
| Total | 12 / 181 | 60 | 169 |

Question bank progress: 60/1,000 originals authored (6%); lesson progress: 12/181 authored (6.63%). These are **authored coverage of our internal plan**, not a percentage of the official exam or passing probability. All 12 and all 60 remain author-checked only. Independently reviewed/released: zero. Difficulty counts across the pack: 20 foundation, 28 intermediate, 11 intermediate/stretch and 1 advanced (from prior bank). B remains foundational and not a held-out exam-equivalent bank. Timed mini tests retain their existing formats; full mock formats stay gated.

## Source and rights checks

- R02: ITPEC outline effective April 2024, https://itpec.org/about/Outline_of_ITPEC_Common_Examination-fromApril2024.pdf. Use Subject B scope groups 2 and 3, not official paper text.
- R05: ITPEC sample notation, https://itpec.org/about/FE-B-SampleQuestions.pdf. Confirmed declarations, assignment, output, selection, pre/post-test and for iteration conventions; new examples are original. Indexing, endpoints, comparison and stopping conditions are explicit.
- R03: historical IPA FE English syllabus version 4.0 (2016), https://www.ipa.go.jp/en/it-examinations/nph2g600000007uh-att/000009637.pdf. Use existing Phase 0.1 page/scope mapping for A. R04 remains comparative Japanese reference, not proof of identical ITPEC objective mapping.
- S02: OpenDSA, https://opendsa.org/ (data structures).
- S03: Cisco Networking Basics reference (listed in catalog). S05/S11: PostgreSQL tutorial and constraints, https://www.postgresql.org/docs/current/ddl-constraints.html (key relationships).
- S06/S13: NIST CSRC security glossary, https://csrc.nist.gov/glossary/term/security (security principles).
- S09/S12: OpenStax management/business references, https://openstax.org/books/introduction-business/pages/10-5-production-and-operations-control (critical path).
- Existing source IDs retained; new topic-specific reference links added. Every new lesson/item records original origin, source IDs, primary lesson/objective, version, author review status/date, and reference-only rights. Official past-paper licensing and scoring/coverage audit remain out of scope; no unverified official content is incorporated.

## Quality checks against Phase 0.2

G1: 9 new lessons map to planned IDs, title and scope, 1–3 measurable objectives each with corresponding item tags. Existing 3 immutable versions retained. G2/G3: author checked all 60 keys and choice explanations; automated re-computation of numerical/Boolean, stack/queue, path and code traces; explicit boundary, absent, repeated-match and empty-array cases. Distinct option text and correct ID validated. G4: new lessons have beginner prerequisites, four explanatory sections, at least two worked examples, common mistakes, guided question with at least two progressive hints, full solution, and a summary; separate 5-item independent practice. G5: original A four-option and B variable option sets use appropriate pilot-level format and pseudocode notation. G6: original content; reference-only links. G7: responsive readers, tables, code and question feedback tested (see results below), physical-device checks pending. G8: strict schema, sources, objective tags, unique lesson/item IDs and choices, versioning and frozen snapshot tests. G9: **not passed**; separate subject reviewer and learner trial not performed. Therefore content remains pilot/author-checked, and independent-question/mastery/released measures remain separate.

## Technical changes

Catalog capacity no longer hard-coded to 3; regression tests protect 12/60 counts, unique items and source status. Learn defaults to modules with available lessons, with a switch to the full syllabus; available lessons appear first on module pages. Counts and practice maximum adapt to content. Legacy rationale rendering uses letter-free reasoning for original 0.2.0 questions without mutating stored snapshots, and feedback includes displayed option text with every explanation. Version metadata updated. Existing IndexedDB schema v4, profile records, all session/bookmark/Lab data, PWA, palettes, Firebase hosting config and dependency versions unchanged. Old backup schema remains valid and a Phase 3.7 compatible fixture successfully restores. No new dependencies or paid services.

## QA

- Unit tests: 67 passed (8 suites), including 10 curriculum author-QA checks, frozen prior-pilot fixture, 60-question pool, and old backup compatibility.
- Production build: passed; existing non-blocking Rollup annotation and Vite large-bundle warnings.
- Browser acceptance: all 23/23 passed; the nine new lesson flows completed offline at 320px with per-section overflow and guided-step axe checks. Existing browser regression tests pass for themes, routes, practice, review, Lab, timed tests and backup/restore.
- Live Firebase deployment and physical iPhone not verified. Owner deploys through existing GitHub Actions.

## Next milestone

Expand the lesson bank incrementally, starting with remaining numerical types/logic, system architecture and OS, networking fundamentals, strategy/corporate activities, pseudocode arrays and additional algorithms/security scenarios. Independently review and pilot-test each batch before released scoring. The private MVP requires 12 independently reviewed lessons and 60 approved items, plus all mandatory functional/non-functional acceptance tests. The full 181-lesson / 1,000-item plan, held-out mocks, mastery indicators and optional sync are not yet complete.
