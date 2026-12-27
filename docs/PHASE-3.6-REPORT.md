# Phase 3.6 — Exam Engine (AndCode 1.5.0)

## Scope and implementation

This milestone implements timed **pilot practice**, not a claim of coverage or equivalence to the official ITPEC examination. The existing 15 original, author-checked questions and 3 pilot lessons are unchanged; the planned 28 modules and 181 lessons are not released curriculum.

| Preset | Questions | Minutes |
| --- | ---: | ---: |
| Subject A mini practice | 5 | 8 |
| Subject B mini practice | 5 | 25 |
| Subject B extended practice | 10 | 50 |

The setup screen indicates available questions and requires confirmation. The app freezes shuffled question and choice snapshots, stores an absolute deadline and persists drafts, flags and navigation position. It provides Previous/Next, a question navigator and unanswered-only filter, clearing choices, early submission confirmation and automatic expiry. No hints or answer feedback appear during the timed test. Results include raw score, answered accuracy, elapsed time, unanswered count, subject/module breakdown and explanations; completed tests are retained in history.

The exam record is a new validated discriminated session kind in the existing IndexedDB sessions table; schema v4 and earlier records are preserved. Compare-and-set transactions enforce one active test/practice/review, revision checks, deadline enforcement and immutable finalized results. Expiry during an open app is reconciled by the study context, with on-reopen recovery using the original deadline. Only final selected answers contribute to pilot activity and mistake/review history; unanswered slots remain in the score denominator but do not create answer attempts. Independent question and released exam metrics remain unchanged.

PWA update protection prevents applying an update during a timed test. Existing themes, route patterns, local profile, lessons, practice, review, Lab, and Firebase Hosting configuration are retained. No new dependencies, account service, backend, paid API or arbitrary source execution were introduced.

## Validation

- npm test: 46 passing tests (including six new exam tests).
- npm run build: passed; TypeScript/Vite and Workbox production output. Vite reports a non-blocking large-bundle warning.
- Playwright: all 18 browser acceptance tests passed. New cases cover persisted choice/flag state, confirmation, final-only feedback and history, offline/away expiry, 320px layout and axe accessibility checks. Existing regression tests cover navigation, themes, settings, PWA offline behavior, learning, practice, review and Lab.
- Firebase configuration unchanged from v1.4.0.

## Constraints and deferred acceptance

- Presets are author-defined; reuse of pilot material means scores are not reliable readiness or official pass predictors. Full Subject A, Subject B and combined mock configurations remain unavailable pending verified exam specifications and enough independently reviewed content. Actual past paper import remains gated by verification and permission.
- The timer uses device wall time, is not tamper-proof, and cannot execute while every app window is closed. Expiry is finalized when reopened. This is self-managed practice, not a proctored exam.
- Settings export does not contain study history. Full study backup/restore, cross-device sync and mastery functionality remain deferred. Do not clear site data. Downgrades to releases unaware of the new exam record are not supported.
- Testing is on local Chromium, not a live Firebase deployment or a physical iPhone. This release is a source/build package and has not been uploaded to the user's repository.
- Next recommended technical milestone: full study backup/restore; content track: independent validation and incremental curriculum integration, before full-length exams.
