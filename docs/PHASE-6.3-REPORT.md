# AndCode v1.26.0 — Phase 6.3 Real-World Learning Evaluation

## Baseline and scope

The input is the verified v1.25.0 source package SHA-256 `7a51ee3dae8c3f0fe174c3db2223e8fcc4e8168ebd26d5f8b96c269075336ce8`. This release implements tools and a protocol for personal evaluation, not a completed empirical learner trial. No user study history or actual scores were available during development. Automated tests use disposable synthetic fixtures only.

## Learning evaluation

Progress links to a deferred Learning evaluation page. Two consecutive equal 7-, 14- or 30-day windows end on the selected Yangon study date. Subject A, B and all-subject filters use current-version independent submitted answers; practice/review drafts and active or incomplete timed exams cannot leak into the view. Review and older versions are excluded from the scores but their prior assignments count as exposure. To label an answer first-assigned, its session must be the earliest recorded allocation of the question ID; equal timestamps in different sessions are treated conservatively as repeat exposure. Recorded allocation is not proof of a question being unseen elsewhere.

Evidence shows raw correct/total counts and descriptive accuracy; an earlier-to-recent difference appears only with at least ten first-assigned answers in both windows. This display threshold is a transparency rule, not statistical power or official calibration. Repeated answers are separated; paired improvement/regression uses the latest independent answer before the window versus the latest during the window for the same current question version. The view also gives mapped-objective coverage and targeted links, difficulty distribution based on author labels, completed timed-test context, and lesson reading counts. Scores are not equated across formats. No new exam format, scoring rule, timer, quiz bank or official examination claim is introduced.

## Contextual feedback

Optional feedback controls appear in lesson readers/completion, locked untimed practice/review feedback, completed timed rehearsals and completed answer review. There is also a general feedback form on the evaluation page. The exact item ID/version, observation category, optional 1–5 helpfulness rating, note and creation date are stored. No question-answer review, evaluation dashboard or feedback is exposed by these new features during an active timed test.

The journal uses a separate local IndexedDB database, `andcode-evaluation-local`, with one entries table. The existing andcode-local database, backup schema and cloud wire format are unchanged. Evaluation journal writes do not trigger Firebase updates. Up to 500 validated entries per browser; notes are limited to 1,500 characters. Entries can be removed individually after confirmation. Feedback persists across reload and ordinary study restores, is **not included in normal study backups**, and does not synchronize. Browser/site-data clearing can remove it. Export evaluation JSON separately from each device before clearing data. Export is a report, not an importable backup. It contains selected-period evidence and all local journal entries, not credentials, profile IDs, raw answer options or draft exam answers. Review notes before sharing.

## Targeted teaching refinement

The user recently requested further explanation of Number systems, including positional weights and the core concept, and has previously asked about octal, hexadecimal and fractional binary. An optional step-by-step companion at A01.01 Core concept now explains positional weights from decimal intuition, base conversion and verification, hexadecimal digits, and fractional weights, with original examples and a link to the existing number-conversion Lab. The companion is a non-scored teaching aid; all 181 frozen authored lesson snapshots and 1,000 question records are preserved byte-for-byte to protect old saved sessions and cross-version decoding. This is an author-side clarification, not independent evidence that learning improved.

## Content-quality risk inventory

`scripts/audit-learning-evaluation.mjs` scans the effective content and generates `LEARNING-CONTENT-RISK-INVENTORY.json`. The following deterministic results supplement the earlier curriculum QA, not replace independent review:

| Check | Result |
|---|---:|
| Effective questions | 1,000 |
| Pilot lessons | 181 |
| Mapped objectives | 543 |
| Unmapped objectives | 0 |
| Objectives with exactly 1 mapped question | 96 |
| Foundation / intermediate / intermediate-stretch / advanced author labels | 194 / 615 / 190 / 1 |
| Long unique correct-option verbatim phrase in stem (narrow heuristic) | 0 candidates |
| Pronounced correct-option length-cue flags | 33 (existing timed exclusion retained) |
| Rationale shorter than 40 characters | 247 (review leads, not necessarily weak) |

Single-item coverage gives little opportunity to assess learning using a different item for the same objective. Difficulty labels lack empirical calibration; the intermediate/stretch designation is not proof of advanced difficulty or exam comparability. Short rationales can be appropriate for simple calculations but warrant context-aware review. A zero lexical flag result is not proof that no cue or ambiguous question exists. The JSON lists exact IDs and objective-to-question mappings, so feedback can prioritize review in Phase 6.4. No item answer, score or content version has been altered based solely on a heuristic.

## Actual learning trial: outstanding

See [LEARNING-EVALUATION-PROTOCOL.md](LEARNING-EVALUATION-PROTOCOL.md). The suggested two-week observational self-evaluation includes real study, repeat versus fresh evidence, subjective clarity/realism, and exported feedback. Actual efficacy, real-device acceptance, independent educational review, and learner data remain pending. This release prepares that evaluation and fixes a specific teaching clarity concern; do not claim the outcome in advance.


## Validation record

- Source baseline verified by SHA-256. Production TypeScript/Vite build passed; 67 service-worker precache entries (2,559.05 KiB). All 29 curriculum asset chunks match v1.25.0 byte-for-byte; authored content, Firebase rules, hosting configuration and dependency pins are unchanged.
- Unit: **262 / 262**, 23 files (9 new evaluation tests). Curriculum structure and generated risk inventory checks passed.
- Chromium: **47 distinct scenarios passed** across runs. Initial full suite: 45 passed, 2 failed because generic answer-review details/summary selectors also matched new optional feedback controls. Isolated feedback styling with its own class and made answer-review selectors explicit; final production build reran four affected scenarios (including both earlier failures), all passed. The evaluation fixture also required awaiting durable selection and practice completion before navigation; these waits now pass. All 181 offline lesson flows passed in the full run.
- Mobile WebKit: **3 distinct scenarios passed** across runs. Initial navigation and evaluation passed; similar details selector collision in full-length exam checks fixed and rerun along with evaluation journal (2/2 final reruns). Narrow portrait/landscape layout, offline journal persistence and automated accessibility checks passed.
- Firebase emulators: 2/2 synchronization and access-rule scenarios and 1/1 foreground race scenario passed before final CSS/selector isolation. The sync engine and cloud wire format were not altered; no new latency measurement or real-network guarantee.
- Final production build: real service-worker upgrade v1.25.0 → v1.26.0 and simulated subsequent update passed on Chromium and WebKit, including foreground discovery, active-study/timed-exam update gating, and saved offline lesson recovery.
- No single full regression run on the final styling-only patch; affected desktop and WebKit flows were retested successfully. No real learner, physical device, production deployment or fresh dependency security advisory audit was performed. Existing locked dependencies were reused in the development environment.

Machine-readable summary: [PHASE-6.3-RESULTS.json](PHASE-6.3-RESULTS.json).
