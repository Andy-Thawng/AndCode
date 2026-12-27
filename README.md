# AndCode v1.2.0 — Phase 3.3 Learning and Practice Engine

**ITPEC FE Preparation** · Learn. Practice. Master. · Designed and developed by Andy

This milestone builds on v1.1.0. It adds persistent, resumable learning sessions, filtered untimed pilot practice, saved answers, result history and separately labelled pilot progress. All 28 modules / 181 planned lessons remain in the catalog; the 3 original author-checked pilot lessons and 15 questions are the only usable content. No reviewed learning or scored exam-preparation content has been released.

## Update the existing hosted app (no local installation)

1. Extract this ZIP. In the existing AndCode GitHub repository, upload the contents of the AndCode folder, preserving paths and replacing matching files. Do not create a nested AndCode folder. Include all src files, including the new study domain, storage and practice files, tests, package files and docs.
2. Keep the existing .github/workflows/deploy.yml, repository secrets and Firebase project. Do not upload node_modules or any credentials. The included dist is a reference production build; GitHub Actions rebuilds it automatically, so uploading dist is not necessary.
3. Commit to main, then check Actions for the successful test/build/deploy run. Visit https://andcode-39537.web.app.
4. If the previous PWA remains open, use the application update banner when ready; pause active study sessions first. Reload; About AndCode should report 1.2.0.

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

IndexedDB database andcode-local is upgraded additively to schema v2. The original profiles store, identity, preferences and checksum-protected settings backup remain compatible. A new sessions store contains frozen question/option snapshots, lesson checkpoints, status, immutable submitted slot answers, day keys (Asia/Yangon), and session revisions. All state changes use compare-and-set transactions; duplicate submissions and stale tabs are rejected. No incomplete question counts until explicit submission; skipped questions count toward total session denominator but not answered-only accuracy. Discard abandons the session while preserving submitted answers.

All activity is local and classified pilot. The existing independent-question goal is unchanged; the separately displayed pilot goal counts distinct question IDs per Yangon study day. First/latest accuracy uses distinct question versions. Reading completion does not imply mastery. Resume shows only active/paused sessions; one practice session can be unfinished at a time. New practice sessions freeze item and choice order; one answer per slot. Lesson navigation saves each section, hint and solution. Resume restores the latest committed state.

The existing settings backup still contains settings only. Full study backup/restore and sync are deferred. Clearing site data or browser eviction can destroy pilot study history; do not clear browser data to update. The production app shell and bundled pilot content are precached; first online preload is needed. Updates are explicit; active sessions must be paused before applying an update. The app uses no new dependencies, Firebase SDK, paid API or server code runner.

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

Complete independent review of the pilot material before released scoring. Phase 3.4 is intended for the review and mistake-tracking engine. Interactive Lab, Exam, full study backup and mastery engines remain later milestones. Do not treat placeholder screens or the foundation QA as completed MVP requirements.
