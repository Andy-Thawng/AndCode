# AndCode v1.27.2 — Cloud Account Header Refinement

**ITPEC FE Preparation** · Learn. Practice. Master. · Designed and developed by Andy

Sync is optional and off by default. Start with the [one-time Firebase setup guide](docs/FIREBASE-SYNC-SETUP.md) and export a full backup from every device first. The existing GitHub workflow can deploy the update without a local install. The deployment only updates Hosting. If sync is already configured from v1.20.0, keep your existing account and published rules; no Firebase changes are needed. New users must set up the owner account and publish the included Firestore rules before signing in.

Use **Settings → Cloud account → Manage cloud account**. Connect one device at a time. Preview the merge, choose which changes to keep if needed, and wait for **Synced**. Once linked, untimed study checkpoints upload automatically during study, with short batching and a two-second active upload throttle. An already-visible receiving device checks cloud metadata approximately every five seconds. Leave AndCode normally; the app attempts to pause and upload the remaining checkpoint. Open the other device and resume your latest synchronized session. For a confirmed transfer, wait for the cloud button with a green check (see **Checkpoint synced** or **Synced** on the account page) before switching. **Sync now** remains a manual fallback. A running timed exam must finish where it started. See [synchronization checks and limitations](docs/SYNC-1.20.3-REPORT.md).

## v1.27.2 cloud account header refinement

The Cloud account shortcut is now a 44-pixel square icon button matching Settings. Its glyph and small check or clock marker indicate the existing synchronization state; the full status and original controls remain on the Cloud account page. No changes to the underlying sync engine, study data, security rules, scoring, or dependencies. See [header refinement report](docs/CLOUD-ACCOUNT-HEADER-REPORT.md).

## v1.27.1 production UI cleanup

The Home learning-progress card is compact; Learn shows actual lesson, module and question counts. Removed repetitive development notices, obsolete availability controls and placeholder mock exams. Progress reports real saved activity; the About page expands Content and methodology for independent-review and scoring qualifications. The unified Cloud account status control links to the original sync workflow. No changes to the content bank, database schema, scoring, sync protocol or Firebase rules. See [production UI cleanup report](docs/PRODUCTION-UI-CLEANUP-REPORT.md).

## Phase 6.4 final bug fixes and release preparation

Feedback is now recoverable through **Progress → Learning evaluation → Feedback backup and recovery**. Import a dedicated feedback backup or an older evaluation report to merge only notes, with a preview, identical-ID deduplication, conflicting-ID rejection and stale-preview protection. Journal storage remains local; normal full study backups and cloud sync are unchanged. Sixteen existing questions now have extra version-matched worked explanations, and the number-systems companion has grouping examples. See [Phase 6.4 report](docs/PHASE-6.4-REPORT.md) and [release candidate checklist](docs/RELEASE-CANDIDATE-CHECKLIST.md). A stable release decision still depends on real-device acceptance and triage of actual learner feedback.

## Phase 6.3 real-world learning evaluation

Open **Progress → Learning evaluation** to compare two equal study periods, filter by subject, distinguish first-assigned and repeated questions, inspect objective coverage and completed timed rehearsals, and export the learning evidence. Submit optional feedback from a lesson, a submitted practice question, a completed rehearsal or the general journal. Feedback is **device-local** in a separate IndexedDB database: it does not alter the synced study schema or the full-study backup, and is exported separately (now recoverable in v1.27.0). The number-systems reader now includes an optional step-by-step companion explanation. See [Phase 6.3 report](docs/PHASE-6.3-REPORT.md), [personal learning trial](docs/LEARNING-EVALUATION-PROTOCOL.md) and the risk inventory. No real learner outcome is claimed before you use the app.

## Phase 6.2 cross-device and PWA validation

Foreground recovery now stays gated until the newest cloud read finishes, even when an older request was already in flight. App update discovery now checks while returning from the background, reconnecting, or remaining visible for at least a minute; it does not activate updates automatically. The connection indicator also rechecks on foreground. No extra Firebase polling was added, and the existing active-study upload batching, timed restrictions, conflict merge, rules, data and dependencies are unchanged. See [Phase 6.2 report](docs/PHASE-6.2-REPORT.md) and the [physical PC/iPhone checklist](docs/DEVICE-VALIDATION-CHECKLIST.md).

## Phase 6.1 comprehensive quality assurance

The previous release added deterministic filter, scoring, timed-lifecycle, and quantitative spot-check tests, plus full guided-lesson UI coverage and mobile exam checks. Practice setup now reinitializes its targeted lesson/module/revised-only filters when its URL query changes, without modifying saved sessions. The original curriculum and all Firebase rules, dependencies and data schemas are unchanged. See [Phase 6.1 report](docs/PHASE-6.1-REPORT.md) and the optional developer/CI command `bash scripts/check-release-qa.sh`. No new installation is needed to deploy the app.

## Phase 6.0 performance and technical hardening

Home starts without loading non-Home page modules. The deferred route modules are still included in the Workbox precache, so first visits after offline installation work without a network. The synchronous validated curriculum remains eager for compatibility. Progress computes and renders individual lesson coverage only when expanded; study metrics reuse derived values until the underlying history or calendar day changes. Route errors provide a safe return-home or reload action, without clearing data or resetting the timed exam clock. PWA updates now confirm worker activation before reloading. See [Phase 6.0 report](docs/PHASE-6.0-REPORT.md) and the reproducible `scripts/benchmark-startup.mjs`.

## Phase 5.4 interface and accessibility

Mobile navigation includes More for Lab, Progress, Settings and Cloud account. Home reflects distinct submitted question IDs for the daily goal; the original independent-review classifications are preserved internally. Lesson, practice and timed exam navigation moves keyboard focus to the new section or question. Analytics offers a compact topic preview with an explicit expansion control. Safe-area spacing, touch targets, small-screen layouts and palette accessibility are refined. See [Phase 5.4 report](docs/PHASE-5.4-REPORT.md).

## Phase 5.3 performance analytics

Open Progress for subject filters, first/latest independent accuracy, distinct question coverage, topic performance, prioritized study links, seven-day activity, separate pilot rehearsal targets and measured timed-session pacing. All calculations use local submitted records and update when synchronized history arrives. No official pass prediction, no per-question timing, no AI service or new Firebase records. See [Phase 5.3 report](docs/PHASE-5.3-REPORT.md).

## Assessment and curriculum carried over from Phase 5.2

This release preserves the completed 28-module curriculum, 181 original pilot lessons, 543 objectives, and 1,000 questions (750 A / 250 B), including the Phase 5.1 versions and historical records. New timed tests use a fixed author-designed topic/difficulty blueprint, minimize repeated question assignments, and exclude 33 pronounced answer-length heuristic flags from timed use (all 1,000 remain available in untimed practice). Three new formats include 20-question Subject A standard practice and separate full-length A/B rehearsals. Full-length rehearsals match the published ITPEC question counts and time limits, but reuse the learning bank. They are **not independent mock exams, empirically calibrated forms or pass predictions**. See docs/PHASE-5.2-REPORT.md, docs/ASSESSMENT-AUDIT.json, and the previous Phase 5.1 QA metrics/register.

The Subject A learning-question estimates are longer than the exam budget; the app explicitly labels these sessions pace drills. Subject B estimates are shorter than the full exam time, and further scenario-depth and real learner calibration are needed. Old exam IDs/deadlines and records remain readable; do not downgrade once new assessment records are created.

## Update the existing hosted app (no local installation)

1. Extract this ZIP. In the existing AndCode GitHub repository, upload the contents of the AndCode folder, preserving paths and replacing matching files. Do not create a nested AndCode folder. If web uploads require batches, stage all changes on a branch before merging to main. Include all src files, including the expanded catalog, scripts folder, revision content and helper, tests/fixtures, package files and docs.
2. Keep the existing .github/workflows/deploy.yml, repository secrets and Firebase project. Do not upload node_modules or any credentials. The included dist is a reference production build; GitHub Actions rebuilds it automatically, so uploading dist is not necessary. Export a full study backup and a separate feedback backup on each device before updating.
3. Commit to main, then check Actions for the successful test/build/deploy run. Visit https://andcode-39537.web.app.
4. If the previous PWA remains open, use the application update banner when ready; finish active timed tests or pause active untimed study sessions first. Reload; About AndCode should report 1.27.2. If the old v1.22.0 update prompt remains after applying, close all AndCode tabs/PWA windows and reopen after pausing study; do not clear browser data.

No deployment was performed for this release. The existing Firebase hosting configuration is included unchanged. Optional account sync uses Firebase Authentication and the default Cloud Firestore database in andcode-39537. Monitor usage in the Firebase console. You can leave sync off.

## Dependency maintenance

Vitest is pinned to 4.1.12, which removes the old Tinypool dependency and updates the affected Vitest mocker. A scoped npm override for Workbox Build 7.4.1 resolves Glob to 14.0.9 (with a patched Minimatch version); Vite, the PWA plugin, Workbox and all application runtime dependency pins remain unchanged. The corrected object-inspect@1.14.0 lock entry from v1.16.1 is preserved. This release retains @firebase/app 0.16.2 and @firebase/auth 1.13.6 for Authentication and the IndexedDB v5 store introduced in v1.20.0. No dependency or main study database schema change. The separate device-local evaluation journal has its own IndexedDB database and is not synced. Hosting configuration is unchanged. The unchanged content release identifier remains andcode-1.18.0-curriculum-qa-preview; the application version is 1.27.2. See docs/MAINTENANCE-1.16.2-REPORT.md and docs/HOTFIX-1.16.1-REPORT.md. Re-evaluate the scoped override when upgrading Workbox in the future.

## Content packaging

The immutable base authoring source is src/content/catalog.json. The explicit versioned corrections in src/content/revisions.json are validated against that source by src/content/revisions.ts before the active repository is assembled. npm prebuild, pretest and predev generate metadata, eight-lesson static JSON packs, and separate supplemental-question packs of up to 25 items under src/content/generated; Vite emits bounded, independently content-hashed JavaScript assets. These generated files need not be uploaded. All packs are precached by Workbox on successful first online loading, and eager assembly preserves synchronous practice/review, exact IDs and offline functionality. Existing complete packs stay stable when material is appended. Curriculum packs are static chunks, not lazy fetched; the first load still reads the entire available curriculum (non-Home page code is deferred separately), but future deployments can reuse unchanged assets. Never edit generated packs directly.

## Optional developer commands

If a developer already has Node installed, use npm ci, npm test, npm run build and npm run preview. The user does not need these locally; GitHub Actions performs the build and tests online.

## Project structure

- src/components — shared shell, navigation, accessible UI components
- src/pages — eight main screens, device sync, module and lesson routes and pilot reader
- src/content — versioned JSON content pack, strict Zod schemas and validated repository
- src/domain — typed planning metadata, preferences and study-day logic
- src/storage — Dexie database, profile repository, runtime validation, transactional settings and full study backup
- src/sync — Firebase sign-in, transfer, validation, merge and local checkpoint handling
- src/pwa — connectivity, installation and service-worker state with explicit apply-update
- src/styles — Tailwind CSS import and semantic design tokens including verified Andō palettes
- public/icons — original AndCode app icons, including maskable and Apple touch icon
- tests — unit and browser acceptance smoke tests
- docs — milestone audit and future scope
- dist — static production build (publish only to a properly configured root HTTPS origin)

The package uses React, TypeScript, Vite, React Router, Tailwind CSS, Dexie, Zod, Workbox and Lucide. Dependencies are locked in package-lock.json. The Firebase Authentication client loads on demand. No owner account, service key, arbitrary code runner, textbook or actual exam paper is bundled. The 181 original author-checked pilot drafts are included. Do not copy config/credentials from Andō.

## Curriculum navigation

Learn opens with modules containing authored pilot lessons first; toggle “Show modules with available lessons only” off to browse the full plan. Modules list available lessons first and show read counts. Home, Progress and Practice derive counts from the installed catalog. Practice supports the complete 1,000-item pilot pool (905 embedded core plus 95 supplemental questions) and topic/difficulty filters, with a maximum of 100 questions in one practice or review session; timed mini-test presets remain short pilot practice. All 181 Phase 4.11 original lesson snapshots and 1,000 base questions are byte-equivalent as structured records; legacy 0.2.0 feedback is rendered with letter-free correct reasoning and option explanations so shuffled choices do not conflict with legacy author labels.

## Local storage and data safety

IndexedDB database andcode-local upgrades to schema v5. The syncLinks store tracks the last common copy for this device while preserving v4 Lab records and v3 bookmarks. The original profiles store, identity, preferences and checksum-protected settings backup remain compatible. The existing sessions store contains frozen question/option snapshots, lesson checkpoints, status, immutable submitted slot answers, day keys (Asia/Yangon), and session revisions. All state changes use compare-and-set transactions; duplicate submissions and stale tabs are rejected. No incomplete question counts until submission (manual or timed expiry); skipped questions count toward total session denominator but not answered-only accuracy. Discard abandons the session while preserving submitted answers.

Study records remain available locally and are classified as pilot. If you opt in, sync also stores a copy in your Firebase project. Earlier answer versions stay in history, first/latest version-specific statistics, and backup snapshots. A revised item requires a fresh answer for current-version coverage/review. Earlier completion of the five clarification-only lessons remains counted; opening them again presents the improved material. The existing independent-question goal is unchanged; the separately displayed pilot goal counts distinct question IDs per Yangon study day. First/latest accuracy uses distinct question versions. Reading completion does not imply mastery. Resume shows only active/paused sessions; one practice, review or timed test can be unfinished at a time. New practice sessions freeze item and choice order; one answer per slot. Lesson navigation saves each section, hint and solution. Resume restores the latest committed state.

Review scheduling is derived from immutable submitted answers (including v1.2.0 history), per question/version and Yangon calendar date. Initial submissions and incorrect answers schedule one day later; correct review submissions on or after the due date advance the 1, 3, 7, 14-day intervals, capped at 14. Early correct answers do not accelerate the schedule and ordinary practice does not advance an existing interval. Skips never create mistakes or advance scheduling. Mistake history includes ever-incorrect versions; the open queue includes current versions whose latest answer is wrong. Corrected items remain visible through the history filter. Bookmarking a lesson includes that version's current related questions, including supplemental items; bookmarking a question or lesson creates one versioned record, and union filters de-duplicate by question version. Historical bookmarks can be removed; validated Phase 5.1 earlier-version bookmarks resolve to the corresponding current question or lesson for new bookmarked review without changing stored records. Removing that current bookmark removes equivalent known historical bookmarks. Other unavailable versions remain excluded from new sessions.

The Lab is available from Learn, Practice and the desktop sidebar, with topic-specific links in the two related pilot lessons. The converter validates base digits and values, displays all four representations, a weighted 8-bit view, positional sums and repeated division remainders. Leading zeroes are accepted; prefixes, signed values and fractions are not. Pseudocode uses only three predefined scalar programs with two editable integer inputs (0–99), an optional prediction, Previous/Next/Reset, current variable snapshots and trace table. Output is revealed only at the final instruction. No eval, remote execution, arbitrary source editor or new dependencies. Explicit Record completed exercise saves a validated per-run lab descriptor and timestamp idempotently, while guided lab minutes/accuracy are not inferred. A lab result or in-progress trace is temporary until explicitly recorded; the history stores completion, not live state for resume. No independent question, review, mistake or mastery metrics change.

Timed sessions are saved in the existing sessions table. Only finalized tests participate in sync. Prior practice/review/learning records are backward-compatible with this release. Starting a test freezes unique original questions and option order and stores absolute start/deadline timestamps. New tests record an immutable v5.2 blueprint marker and the selected IDs previously assigned to local practice, review or timed sessions. Topic/difficulty quotas are exact; ties prefer lesson/module diversity within the least-exposed group. Original random-test records retain their legacy context without inferred exposure. Draft choices, cleared answers, flags and current position persist through reload. One unfinished independent practice, review or timed session is allowed. Explicit manual submission confirms unanswered/flagged counts; expiry finalizes once and locks all answers, using the deadline as effective completion time if reopened later. The app reconciles expired sessions while open and upon reopening; it cannot run when all app windows are closed. The clock is based on local device wall time, not a trusted server, and is not tamper-resistant. No hints or feedback on the active test screen. Users may leave; the clock continues and a resume link is shown. Pilot tests are self-managed, not proctored or held-out. Results show correct/total, answered accuracy, unanswered, elapsed time and budget, topic/difficulty/exposure breakdowns, individual lesson results, explanations, and all/missed/flagged review filters. Prior assignment is conservative familiarity, not proof a learner read a question. Difficulty and time are author estimates; raw scores from different forms are not statistically equated. Only finalized selected answers enter pilot daily activity/review/mistake history; unanswered items count against raw total but do not create answered attempts. Released exam metrics remain zero. Downgrading to v1.18 or earlier after creating calibrated exam records is unsupported; the older strict session schema may reject new formats or metadata. Keep a pre-update full backup.

The existing settings-only backup remains compatible. Settings → Local data → Export full backup downloads a versioned JSON containing preferences, source profile metadata, all saved session snapshots and submitted answers, bookmarks and recorded Lab activities. Import full backup previews dates, scope, current vs incoming counts and unavailable content versions, then requires acknowledgement and explicit replacement. It does not merge, and current data not present in the incoming file is removed; export the current backup first if needed. A snapshot is validated for schema, ownership, identities, referential integrity and SHA-256 integrity (not authentication). Writes use a single IndexedDB transaction; changes since preview abort rather than overwrite. Existing session/activity IDs and timestamps are preserved, while the collection profile ID rotates and bookmark composite keys are rebound to prevent stale-tab actions. Restoring the same file again does not duplicate study records. Active local timed tests must finish first; incoming tests retain their absolute deadlines (expired tests are finalized at their saved deadline on restore). Full backups work offline after the app is cached. Files are private, unencrypted JSON; export requests do not guarantee a completed download. Format 1/schema 4 supports files of up to 32 MiB and 25,000 total records. Invalid existing local records block export/restore rather than being silently erased. Full restore disables automatic sync and removes the previous merge checkpoint. Reconnect manually to review the next merge. Clearing site data or browser eviction can destroy pilot study history, bookmarks and lab activity; do not clear browser data to update. The production app shell and bundled pilot content are precached; first online preload is needed. Updates are explicit; active untimed sessions must be paused, and active timed sessions must be submitted or expire, before applying an update. The service worker excludes Firebase reserved URLs from navigation fallback.

## Theme behaviour

Blue follows device, Light or Dark. Ember, Burgundy Bloom and Cherry Bloom use actual Andō v7.11.2 colours (extracted from the user's saved index.html definitions) as fixed light/mixed presets. The original bright accent, hero, text, button, surface and navigation roles are retained; the layout is AndCode's own. The saved Blue theme appearance is retained while a fixed palette is active.

## Tests

```text
npm test
npm run build
npm run audit:curriculum
npx playwright install chromium
npm run test:e2e
```

The E2E suite starts a production preview and uses Chromium. If a compatible local Chromium binary is available, set PLAYWRIGHT_CHROMIUM_EXECUTABLE to its path before running. On Windows PowerShell: `$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE = "C:\\path\\to\\chrome.exe"`. A browser binary is not shipped. Firebase integration and latency benchmark tests are opt-in. See docs/PHASE-5.3-REPORT.md for the isolated runner and verification.

## Next

Use docs/QA-REVIEW-REGISTER.csv for independent subject-matter review and learner trials of all 181 lessons and 1,000 current items before released scoring or declaring the MVP content gate passed. The register is generated; copy it for reviewer input rather than editing the generated template. Next: subject-matter validation, learner feedback and exam-format calibration, including longer authentic original Subject B practice.  Full Subject A/B/combined mocks and verified official past-paper import remain gated on sufficient reviewed content and source verification. Advanced Lab expansions (truth tables, sorting, stacks/queues, trees/graphs, subnetting), configurable intervals and mastery remain later milestones. Do not treat placeholder screens or the foundation QA as completed MVP requirements.
