# AndCode v1.2.0 — Phase 3.3 Learning and Practice Engine

## Scope and implementation

Based on the v1.1.0 Phase 3.2 release and approved Phase 0–2 specifications. Curriculum and pilot content are unchanged: 28 planned modules, 181 planned lessons, 3 author-checked pilot lessons and 15 original pilot questions. Independent review remains pending. Only pilot-mode activity is saved; reviewed learning/independent-question counters remain zero.

### Learning
- Explicit start, numbered sections, back/next, guided hints and explicit solution reveal, summary and references, reading completion, pause/exit and resumable checkpoints. Opening a new overview does not create a record.
- Abandon requires confirmation; completed records remain intact. A fresh learning session may be started after completion/discard.
- Guided learning and independent pilot practice are separate; linked Practice setup offers the lesson's questions. Reading completion is not mastery.

### Practice
- Filter by subject, module, lesson and difficulty. Displays actual matching unique question count and refuses requests exceeding availability; no silent reduction or duplicate items.
- One unfinished practice session at a time. Frozen snapshots of question version, choices, rationale and shuffled item/choice order. Stable option IDs determine scoring.
- Selection is a durable unscored draft; explicit Submit locks a slot. Skip records no answered attempt but exposes feedback; raw and answered-only scores distinguish skipped items. All distractor explanations and related lesson link available after locking.
- Pause/resume, terminal completion, explicit abandon. Abandon retains submitted answers. Completed results remain accessible via Practice history and cannot be resumed.

### Local progress
- Home/Learn resume lists show only unfinished sessions. Home tracks distinct pilot question IDs per Asia/Yangon day against the configured goal, separate from the reviewed daily goal. Daily date refresh occurs on focus/visibility and at 30-second intervals.
- Progress shows pilot reading completion, total submitted attempts, distinct question versions, first/latest accuracy and per-pilot question coverage. Reviewed curriculum counters remain separate. No exam readiness prediction.
- Dexie schema v2 additively adds sessions; v1 profiles, settings IDs, theme values and backup format remain unchanged.
- Session and embedded slot/answer snapshots are validated and persisted in one revision-checked transaction; the slot's answer is immutable after submission. Embedded records are used instead of separate normalized tables for this small local pilot iteration. Future larger release/sync should migrate to the approved normalized model with migration tests.
- Workbox precaches the app and bundled pilot data; explicit update banner disables Apply while active study sessions exist. Pause first. No dependency additions, new paid service, Firebase SDK or server. Firebase Hosting config is byte-identical to v1.1.0. No local software installation or deployment was performed.

## Verification

- **26/26 unit tests:** 13 foundation, 5 content schema, 8 study tests. Actual v1 fixture migration retains profile/identity/preferences; pause/reopen, terminal locks, checkpoint hints, unique filtering/count shortage, frozen order and drafts, concurrent submission rejection, skip/result math, daily distinct counts, first/latest accuracy, discard and record corruption fail-closed.
- **10/10 Chromium production-browser tests:** old 7 regression checks plus learning navigation/refresh/guided pause/complete, practice filters/draft/submit/pause/skip/results/history, all three lesson readers and practice offline with 320 px no-page-overflow and automated axe WCAG A/AA checks. All 8 top-level screens checked for overflow at 320/390/768/1440 px; home/settings all palettes and Blue dark checked by axe.
- **Production build:** TypeScript + Vite + Workbox success. Main JS around 584 kB before gzip / 178 kB gzip; non-blocking chunk-size and dependency annotations warnings. 14 precached entries ~617 KiB. Physical devices, real network speed, and live Firebase deployment not tested. Automated accessibility is not certification.
- During development, end-to-end timing races were found in checkpoint/answer assertions; UI now publishes committed changes immediately and tests wait for saved state. Final suite passed.

## Limitations and deferred work
- Full curriculum integration, independent content review, released scoring, review/SRS and mistake notebook, labs, timed mock exams, full study backup/restore, cloud sync, and separate normalized attempt/slot indexes remain future work.
- Settings export/import still covers settings only; study history can be lost if browser site data is cleared or evicted. Do not clear cache/site storage to upgrade. Persistent storage may be requested in Settings.
- One local browser profile; no cross-device storage. Full catalog scale benchmark not yet performed. Pilot snapshots retain old question versions; future content correction must bump versions and preserve historical state.
