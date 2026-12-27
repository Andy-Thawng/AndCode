# AndCode v1.3.0 — Phase 3.4 Review and Mistake Tracking Engine

**ITPEC FE Preparation** · Learn. Practice. Master. · Designed and developed by Andy

This milestone builds on v1.2.0. It adds a mistake notebook, due review, spaced repetition, persistent versioned bookmarks, a custom review queue, resumable review sessions, and review progress. The 28-module/181-lesson plan and 3 author-checked pilot lessons/15 original questions are unchanged; no reviewed exam-preparation content has been released. Review activity remains pilot-only.

## Update the existing hosted app (no local installation)

1. Extract this ZIP. In the existing AndCode GitHub repository, upload the contents of the AndCode folder, preserving paths and replacing matching files. Do not create a nested AndCode folder. Include all src files, including the new review domain, bookmark storage and review pages, tests, package files and docs.
2. Keep the existing .github/workflows/deploy.yml, repository secrets and Firebase project. Do not upload node_modules or any credentials. The included dist is a reference production build; GitHub Actions rebuilds it automatically, so uploading dist is not necessary.
3. Commit to main, then check Actions for the successful test/build/deploy run. Visit https://andcode-39537.web.app.
4. If the previous PWA remains open, use the application update banner when ready; pause active study sessions first. Reload; About AndCode should report 1.3.0.

No deployment was performed for this release. The existing Firebase hosting configuration is included unchanged. The build does not add cloud services or fees; provider quotas and billing rules remain those of your existing account.

## Optional developer commands

If a developer already has Node installed, use npm ci, npm test, npm run build and npm run preview. The user does not need these locally; GitHub Actions performs the build and tests online.

## Project structure

- src/components — shared shell, navigation, accessible UI components
- src/pages — eight top-level route screens plus module/lesson routes and pilot reader
- src/content — versioned JSON content pack, strict Zod schemas and validated repository
- src/domain — typed planning metadata, preferences and study-day logic
- src/storage — Dexie database, profile repository, runtime validation, transactional settings backup
- src/pwa — connectivity, installation and service-worker state with explicit apply-update
- src/styles — Tailwind CSS import and semantic design tokens including verified Andō palettes
- public/icons — original AndCode app icons, including maskable and Apple touch icon
- tests — unit and browser acceptance smoke tests
- docs — milestone audit and future scope
- dist — static production build (publish only to a properly configured root HTTPS origin)

The package uses React, TypeScript, Vite, React Router, Tailwind CSS, Dexie, Zod, Workbox and Lucide. Dependencies are locked in package-lock.json. No Firebase SDK, account, paid API, arbitrary code runner, textbook, actual exam paper is bundled; the three clearly labelled original pilot drafts are included. Do not copy config/credentials from Andō.

## Local storage and data safety

IndexedDB database andcode-local is upgraded additively to schema v3; the new bookmarks store is additive. The original profiles store, identity, preferences and checksum-protected settings backup remain compatible. The existing sessions store contains frozen question/option snapshots, lesson checkpoints, status, immutable submitted slot answers, day keys (Asia/Yangon), and session revisions. All state changes use compare-and-set transactions; duplicate submissions and stale tabs are rejected. No incomplete question counts until explicit submission; skipped questions count toward total session denominator but not answered-only accuracy. Discard abandons the session while preserving submitted answers.

All activity is local and classified pilot. The existing independent-question goal is unchanged; the separately displayed pilot goal counts distinct question IDs per Yangon study day. First/latest accuracy uses distinct question versions. Reading completion does not imply mastery. Resume shows only active/paused sessions; one practice or review session can be unfinished at a time. New practice sessions freeze item and choice order; one answer per slot. Lesson navigation saves each section, hint and solution. Resume restores the latest committed state.

Review scheduling is derived from immutable submitted answers (including v1.2.0 history), per question/version and Yangon calendar date. Initial submissions and incorrect answers schedule one day later; correct review submissions on or after the due date advance the 1, 3, 7, 14-day intervals, capped at 14. Early correct answers do not accelerate the schedule and ordinary practice does not advance an existing interval. Skips never create mistakes or advance scheduling. Mistake history includes ever-incorrect versions; the open queue includes current versions whose latest answer is wrong. Corrected items remain visible through the history filter. Bookmarking a lesson includes that version's current related questions; bookmarking a question or lesson creates one versioned record, and union filters de-duplicate by question version. Historical bookmarks can be removed but unavailable content versions are excluded from new sessions.

The existing settings backup still contains settings only. Full study backup/restore and sync are deferred. Clearing site data or browser eviction can destroy pilot study history and bookmarks; do not clear browser data to update. The production app shell and bundled pilot content are precached; first online preload is needed. Updates are explicit; active sessions must be paused before applying an update. The app uses no new dependencies, Firebase SDK, paid API or server code runner.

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

Complete independent review of the pilot material before released scoring. Phase 3.5 is intended for the Interactive Lab. Exam, full study backup/restore, configurable intervals, mastery and sync remain later milestones. Do not treat placeholder screens or the foundation QA as completed MVP requirements.
