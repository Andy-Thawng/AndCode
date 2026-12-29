# AndCode v1.18.0 — Phase 5.1: Curriculum Quality Assurance and Validation

**Scope: author QA and automated validation, not independent certification.**  
Exact baseline: AndCode v1.17.0 — Phase 4.11, SHA-256 d0e2801631a491b1c96230518fed8b575f9035b986964b963ecc2f18f910e101.

## Curriculum and question bank

| Metric | Before | After |
|---|---:|---:|
| Planned and authored lessons | 181 | 181 |
| Modules | 28 | 28 |
| Lesson objectives with at least one mapped question | 543 | 543 |
| Subject A questions | 750 | 750 |
| Subject B questions | 250 | 250 |
| Total current practice questions | 1,000 | 1,000 |
| Normalized duplicate stems | 0 | 0 |
| Pronounced correct-option length cue (author heuristic) | 55 | 33 |
| Correct option uniquely longest (author heuristic) | 318 | 303 |
| Independently approved lessons / questions | 0 / 0 | 0 / 0 |

A pronounced length cue is flagged when the keyed option is at least 55 characters and at least 1.75 times the length of the longest distractor. The heuristic flags review candidates, not proven defective or unfair questions. The remaining 33 IDs are recorded in QA-METRICS.json. Correct-option ordering remains shuffled at runtime. We did not introduce cosmetic padding or change the stored answer-letter distribution.

The author-side pass examined stems and keys across the bank, with targeted calculation, algorithm-trace, notation, distractor and explanation checks. Automated checks cover all 181 lessons, 543 objectives, 1,000 effective questions and 101 source-record references (reference integrity, not full external link checking). This milestone does not certify each teaching claim, distractor, source or difficulty level independently. Existing quantitative and tracing regression tests remain, and new tests recompute representative changed answers, reject invalid revision packs and verify current-bank selection.

## Changes

72 questions have explicit versioned revisions (27 Subject A, 45 Subject B), with stable IDs and newly assigned version 1.1.0. Categories overlap: 47 clarity, 21 distractor quality, four variety, one explanation correction, and one accuracy correction. The complete change register, including prior version and reason, is src/content/revisions.json.

Examples:
- A04.06-Q05: removed a misleading initial server count and specified the minimum under a one-server-failure capacity constraint.
- A12.05-Q03: changed a Python-like fragment with an out-of-function return into a valid function with unchanged intended debugging result.
- B02.03-Q02: specified integer usage and corrected the explanation of an incorrect condition; exactly 100 is not itself misclassified by that incorrect choice.
- B03.03-Q03/04/05 and B03.07-Q03/04: made bounds, rounding, sentinel, indexing and queue conventions self-contained.
- B02.10-Q04: replaced a near-duplicate pair-counting item with a weighted sum; running the loops independently yields 13 instead of the previous version's 6. This is a revised problem, not retroactive regrading of old results.
- B05.03-Q06: corrected the best response to explicitly include required escalation, authorized isolation and preserving evidence.
- B05.01-Q05, B05.05-Q05, B05.07-Q05: replaced simple yes/no tables with actual proposed controls that must be evaluated against policy.
- Replaced unrelated or conspicuously short distractors with plausible misconceptions and evidence gaps in multiple development, management, security and business topics.

Five minor lesson clarifications (A11.06, B02.02, B02.06, B02.07, B02.10) distinguish fixed-output hashes and precise exam notation vs teaching shorthand. Their objectives, section count, guided exercises, stable lesson identities and embedded historical question snapshots are preserved. The new lesson version is 1.1.0.

Practice now includes the optional **Revised questions only (Phase 5.1)** filter; it combines with the existing subject, module, lesson and difficulty filters. Settings also links to this subset. Default practice still uses the complete 1,000-item bank. The revised-only choice is a setup control; saved sessions freeze their actual selected questions, not a mutable selection.

## ITPEC FE exam format cross-check

Primary public references consulted (2026-12-29):
- ITPEC examination information: https://itpec.org/about/itpec-common-exam.html
- Common examination outline effective April 2024: https://itpec.org/about/Outline_of_ITPEC_Common_Examination-fromApril2024.pdf
- Official Subject B sample, notation reference pp. 2–3: https://itpec.org/about/FE-B-SampleQuestions.pdf

The public ITPEC outline lists Subject A as 60 four-option items in 90 minutes and Subject B as 20 multiple-choice items in 100 minutes (16 programming/algorithm, four security). This matches the app's existing planned full-test metadata. The internal bank includes 750 Subject A items and 250 Subject B items (204 programming/application and 46 security, approximately 82:18 within B, compared with the 80:20 official test format). These are bank counts, not selection quotas or a claim of official syllabus weighting. Subject B groups B01–B04 map to the outline's four programming/algorithm groups; B05 maps to security. All groups have authored material; this is high-level scope mapping only. The current B bank has 228 four-option and 22 five-option items, while official B sample answer groups vary. More multi-step, scenario-length original problems and empirical timing/difficulty calibration are needed before authentic full mock release.

Notation notes refer to the sample's typed declarations, assignment arrow, output statements, rectangular array references and nested-array references. AndCode uses expressly stated teaching shorthand where helpful. All content remains original; no actual past paper question, answer set, proprietary edition or exam sample passage was copied into the bank. Historical 2016 English and other syllabus source records are retained as references, not treated as proof of current granular exam coverage.

## Compatibility and delivery

The exact structured v1.17.0 base catalog (other than release metadata) is retained and hashed by regression tests. The 23 core lesson packs and four supplemental packs are unchanged. The separate revision bundle is validated for unique existing IDs, strictly newer versions, source/objective relationships, stable option IDs, and valid answer keys before it is indexed. Invalid revision data fail closed rather than silently mixing an invalid bank. All effective questions are indexed by the same repository for Practice, timed practice, review and coverage. No new dependencies, server features, storage schema changes, or paid services.

Existing saved attempts, scores, option order, historical questions, active/paused session snapshots and backups remain unchanged. The backup validator recognizes both original and revised records and continues rejecting modifications to either known version; earlier-version history is not regraded. The previous reading completion for a clarification-only lesson remains recognized. Old bookmarks for known revised versions are recognized in bookmarked review for the current version; original bookmark records are kept until the user removes them, and other unknown historical versions remain historical. When users view a prior result with a known revision, the interface explicitly identifies the earlier version. Coverage and current-version review scheduling require a fresh answer on a revised question; past scores, historical mistakes and overall answer history remain preserved. No historic score is automatically credited to the revised question.

The database remains schema 4 and backups remain format 1; retain existing Firebase hosting settings and GitHub Actions deployment. Back up your local study records before upgrading, finish or pause active study as applicable, then use the existing GitHub deployment workflow and accept the PWA update. About should show version 1.18.0. Do not delete browser site data or upload node_modules/generated build intermediates.

## Reviewer handoff

- docs/QA-METRICS.json: deterministic structural metrics, before/after flags, revision counts and per-module inventory.
- docs/QA-REVIEW-REGISTER.csv: one row per current lesson and question (1,181 records), with IDs, versions, references, objective mappings, flags and empty reviewer/date/evidence/decision fields. Independent status is **Pending**. Make a working copy before recording review.
- scripts/audit-curriculum.mjs: regenerate with npm run audit:curriculum; use --check to detect stale generated reports. The unit suite also checks the report.
- docs/QA-REVIEW-PROTOCOL.md: human-review and learner-evaluation process, with release gate criteria.

These are not independently completed human review records. No third party reviewed the content; no student trial or official scoring validation has been performed.

### Future revision constraint

The versioned pack in this release is intentionally a single correction generation anchored to the frozen v1.17.0 baseline. Before changing any already-revised item in a later release, extend the revision registry to retain that published version and its complete historical record as an additional generation; do not overwrite it in place. Review register decisions also must not be inferred from author QA metrics.

## Technical verification

- Node 24.24.0 / npm 11.21.3: clean lockfile install (395 packages), 206/206 unit and integration tests in 17 files, TypeScript/Vite/Workbox production build all passed.
- Node 22.22.0 / npm 10.9.4: separate clean install (395 packages), 206/206 tests, production build all passed; all 43 production files exactly match the Node 24 output.
- npm audit reported zero known vulnerabilities in the resolved tree at verification time. This does not constitute a broader security guarantee. The previous scoped security override and dependency versions are unchanged; lockfile root version metadata only changes.
- Static production PWA: 46 precache entries (41 unique URLs), including all 27 immutable curriculum shards, metadata and the new QA revision bundle; every referenced asset exists. Precache size 2307.38 KiB versus 2173.86 KiB in v1.17.0. The prior 27 data shard asset names and bytes are identical. First offline availability still requires initial successful online preload.
- Non-fatal existing npm proxy/esbuild policy, Node 22 experimental proxy and Rollup/Zod annotations may be reported by installation/build; they did not prevent the checks above.
- Browser regression: all 33 distinct Playwright Chromium cases passed across two runs. The first sequential run passed 23 cases before being intentionally stopped to parallelize the long lesson batches; the second parallel run passed all 11 selected remaining/overlapping cases (one overlapping batch). The verified cases cover all 181 readers, mobile viewport and accessibility checks, offline behavior, practice/review, timed practice, labs, backup/restore and the new revised-only filter (72 overall, 45 Subject B, six B02.07), with revised lesson notation visible offline.
- These were headless Chromium checks, including emulated phone sizes, not physical iOS/Android/Safari testing or a live Firebase deployment. No actual GitHub Actions execution or learner/independent subject-matter review has been performed.
