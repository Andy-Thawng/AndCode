# AndCode v1.16.1 — Dependency and Deployment Hotfix

**ITPEC FE Preparation** · Learn. Practice. Master. · Designed and developed by Andy

This hotfix preserves the v1.16.0 Phase 4.10 curriculum and repairs the npm dependency lockfile. The Phase 4.10 milestone builds on v1.15.0 and adds 20 original author-checked lessons and 100 original questions, reaching 176 pilot lessons and 880 questions (Subject A 133/665, Subject B 43/215). All 43 planned Subject B topics and all 28 modules now have authored lessons; all 91 technology and all 15 management topics are covered. All previous 156 lessons and 780 questions remain unchanged as stored snapshots. The full plan remains 28 modules, 181 lessons, and 1,000 original practice items. Independent reviewer approval and learner trial remain pending; no independently released curriculum or full official mock exams have been added.

## Update the existing hosted app (no local installation)

1. Extract this ZIP. In the existing AndCode GitHub repository, upload the contents of the AndCode folder, preserving paths and replacing matching files. Do not create a nested AndCode folder. Include all src files, including the expanded catalog, new scripts folder, feedback helper, tests/fixtures, package files and docs.
2. Keep the existing .github/workflows/deploy.yml, repository secrets and Firebase project. Do not upload node_modules or any credentials. The included dist is a reference production build; GitHub Actions rebuilds it automatically, so uploading dist is not necessary. Export a full study backup before updating if possible.
3. Commit to main, then check Actions for the successful test/build/deploy run. Visit https://andcode-39537.web.app.
4. If the previous PWA remains open, use the application update banner when ready; finish active timed tests or pause active untimed study sessions first. Reload; About AndCode should report 1.16.1.

No deployment was performed for this release. The existing Firebase hosting configuration is included unchanged. The build does not add cloud services or fees; provider quotas and billing rules remain those of your existing account.

## Hotfix

The unavailable transitive dependency object-inspect@1.16.0 has been corrected to the published 1.14.0 release, satisfying all existing dependency ranges without changing direct dependencies. The curriculum release identifier, database schema, study data and Firebase Hosting configuration remain unchanged. See docs/HOTFIX-1.16.1-REPORT.md.

## Content packaging

The authoring source is src/content/catalog.json. npm prebuild, pretest and predev generate metadata and eight-lesson static JSON packs under src/content/generated; Vite emits bounded, independently content-hashed JavaScript assets. These generated files need not be uploaded. All packs are precached by Workbox on successful first online loading, and eager assembly preserves synchronous practice/review, exact IDs and offline functionality. Existing complete packs stay stable when material is appended. This is static chunking, not lazy fetching; the first load still reads the entire available curriculum, but future deployments can reuse unchanged assets. Never edit generated packs directly.

## Optional developer commands

If a developer already has Node installed, use npm ci, npm test, npm run build and npm run preview. The user does not need these locally; GitHub Actions performs the build and tests online.

## Project structure

- src/components — shared shell, navigation, accessible UI components
- src/pages — eight top-level route screens plus module/lesson routes and pilot reader
- src/content — versioned JSON content pack, strict Zod schemas and validated repository
- src/domain — typed planning metadata, preferences and study-day logic
- src/storage — Dexie database, profile repository, runtime validation, transactional settings and full study backup
- src/pwa — connectivity, installation and service-worker state with explicit apply-update
- src/styles — Tailwind CSS import and semantic design tokens including verified Andō palettes
- public/icons — original AndCode app icons, including maskable and Apple touch icon
- tests — unit and browser acceptance smoke tests
- docs — milestone audit and future scope
- dist — static production build (publish only to a properly configured root HTTPS origin)

The package uses React, TypeScript, Vite, React Router, Tailwind CSS, Dexie, Zod, Workbox and Lucide. Dependencies are locked in package-lock.json. No Firebase SDK, account, paid API, arbitrary code runner, textbook, actual exam paper is bundled; the 176 clearly labelled original author-checked pilot drafts are included. Do not copy config/credentials from Andō.

## Curriculum navigation

Learn opens with modules containing authored pilot lessons first; toggle “Show modules with available lessons only” off to browse the full plan. Modules list available lessons first and show read counts. Home, Progress and Practice derive counts from the installed catalog. Practice supports the expanded 880-item pool and topic/difficulty filters, with a maximum of 100 questions in one practice or review session; timed mini-test presets remain short pilot practice. All Phase 4.9 records are byte-equivalent as structured snapshots; legacy 0.2.0 feedback is rendered with letter-free correct reasoning and option explanations so shuffled choices do not conflict with legacy author labels.

## Local storage and data safety

IndexedDB database andcode-local is upgraded additively to schema v4; the new labActivities store is additive, preserving the v3 bookmarks store. The original profiles store, identity, preferences and checksum-protected settings backup remain compatible. The existing sessions store contains frozen question/option snapshots, lesson checkpoints, status, immutable submitted slot answers, day keys (Asia/Yangon), and session revisions. All state changes use compare-and-set transactions; duplicate submissions and stale tabs are rejected. No incomplete question counts until submission (manual or timed expiry); skipped questions count toward total session denominator but not answered-only accuracy. Discard abandons the session while preserving submitted answers.

All activity is local and classified pilot. The existing independent-question goal is unchanged; the separately displayed pilot goal counts distinct question IDs per Yangon study day. First/latest accuracy uses distinct question versions. Reading completion does not imply mastery. Resume shows only active/paused sessions; one practice, review or timed test can be unfinished at a time. New practice sessions freeze item and choice order; one answer per slot. Lesson navigation saves each section, hint and solution. Resume restores the latest committed state.

Review scheduling is derived from immutable submitted answers (including v1.2.0 history), per question/version and Yangon calendar date. Initial submissions and incorrect answers schedule one day later; correct review submissions on or after the due date advance the 1, 3, 7, 14-day intervals, capped at 14. Early correct answers do not accelerate the schedule and ordinary practice does not advance an existing interval. Skips never create mistakes or advance scheduling. Mistake history includes ever-incorrect versions; the open queue includes current versions whose latest answer is wrong. Corrected items remain visible through the history filter. Bookmarking a lesson includes that version's current related questions; bookmarking a question or lesson creates one versioned record, and union filters de-duplicate by question version. Historical bookmarks can be removed but unavailable content versions are excluded from new sessions.

The Lab is available from Learn, Practice and the desktop sidebar, with topic-specific links in the two related pilot lessons. The converter validates base digits and values, displays all four representations, a weighted 8-bit view, positional sums and repeated division remainders. Leading zeroes are accepted; prefixes, signed values and fractions are not. Pseudocode uses only three predefined scalar programs with two editable integer inputs (0–99), an optional prediction, Previous/Next/Reset, current variable snapshots and trace table. Output is revealed only at the final instruction. No eval, remote execution, arbitrary source editor or new dependencies. Explicit Record completed exercise saves a validated per-run lab descriptor and timestamp idempotently, while guided lab minutes/accuracy are not inferred. A lab result or in-progress trace is temporary until explicitly recorded; the history stores completion, not live state for resume. No independent question, review, mistake or mastery metrics change.

Timed sessions are saved in the existing sessions table, with the new exam record kind; database schema remains v4. Prior practice/review/learning records are backward-compatible with this release. Starting a test freezes unique original questions and option order and stores absolute start/deadline timestamps. Draft choices, cleared answers, flags and current position persist through reload. One unfinished independent practice, review or timed session is allowed. Explicit manual submission confirms unanswered/flagged counts; expiry finalizes once and locks all answers, using the deadline as effective completion time if reopened later. The app reconciles expired sessions while open and upon reopening; it cannot run when all app windows are closed. The clock is based on local device wall time, not a trusted server, and is not tamper-resistant. No hints or feedback on the active test screen. Users may leave; the clock continues and a resume link is shown. Pilot tests are self-managed, not proctored or held-out. Results show correct/total, answered accuracy, unanswered, elapsed time, subject/module breakdown and explanations. Only finalized selected answers enter pilot daily activity/review/mistake history; unanswered items count against raw total but do not create answered attempts. Released exam metrics remain zero. Downgrading to an older build after writing exam records is unsupported; it may reject the new record kind.

The existing settings-only backup remains compatible. Settings → Local data → Export full backup downloads a versioned JSON containing preferences, source profile metadata, all saved session snapshots and submitted answers, bookmarks and recorded Lab activities. Import full backup previews dates, scope, current vs incoming counts and unavailable content versions, then requires acknowledgement and explicit replacement. It does not merge, and current data not present in the incoming file is removed; export the current backup first if needed. A snapshot is validated for schema, ownership, identities, referential integrity and SHA-256 integrity (not authentication). Writes use a single IndexedDB transaction; changes since preview abort rather than overwrite. Existing session/activity IDs and timestamps are preserved, while the collection profile ID rotates and bookmark composite keys are rebound to prevent stale-tab actions. Restoring the same file again does not duplicate study records. Active local timed tests must finish first; incoming tests retain their absolute deadlines (expired tests are finalized at their saved deadline on restore). Full backups work offline after the app is cached. Files are private, unencrypted JSON; export requests do not guarantee a completed download. Format 1/schema 4 supports files of up to 32 MiB and 25,000 total records. Invalid existing local records block export/restore rather than being silently erased. Cloud sync remains deferred. Clearing site data or browser eviction can destroy pilot study history, bookmarks and lab activity; do not clear browser data to update. The production app shell and bundled pilot content are precached; first online preload is needed. Updates are explicit; active untimed sessions must be paused, and active timed sessions must be submitted or expire, before applying an update. The app uses no new dependencies, Firebase SDK, paid API or server code runner.

## Theme behaviour

Blue follows device, Light or Dark. Ember, Burgundy Bloom and Cherry Bloom use actual Andō v7.11.2 colours (extracted from the user's saved index.html definitions) as fixed light/mixed presets. The original bright accent, hero, text, button, surface and navigation roles are retained; the layout is AndCode's own. The saved Blue theme appearance is retained while a fixed palette is active.

## Tests

```text
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The E2E suite starts a production preview and uses Chromium. If a compatible local Chromium binary is available, set PLAYWRIGHT_CHROMIUM_EXECUTABLE to its path before running. On Windows PowerShell: `$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE = "C:\\path\\to\\chrome.exe"`. A browser binary is not shipped.

## Next

Complete independent subject-matter review and learner trials of the 176 lessons and 880 items before released scoring or declaring the MVP content gate passed. Next: staged curriculum expansion, prioritizing remaining five Subject A strategy topics; additional distinct practice after topic completion. Full Subject A/B/combined mocks and verified official past-paper import remain gated on sufficient reviewed content and source verification. Advanced Lab expansions (truth tables, sorting, stacks/queues, trees/graphs, subnetting), configurable intervals, mastery and sync remain later milestones. Do not treat placeholder screens or the foundation QA as completed MVP requirements.
