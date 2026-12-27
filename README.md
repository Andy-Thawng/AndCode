# AndCode v1.1.0 — Phase 3.2 Content Engine

**ITPEC FE Preparation** · Learn. Practice. Master. · Designed and developed by Andy

This milestone adds the complete planned catalog (28 modules, 181 lesson entries), a versioned content pack, a validated lesson renderer and three author-checked pilot previews with 15 original questions. The other 178 lessons are planning entries, not finished learning material. Zero lessons and questions are released for scored study pending independent review.

## Update the existing hosted app (no local installation)

1. Extract this ZIP. In the existing AndCode GitHub repository, upload the contents of the AndCode folder, preserving paths and replacing matching files. Do not create a nested AndCode folder. Include the new src/content files, changed source, tests, package files and docs.
2. Keep the existing .github/workflows/deploy.yml, repository secrets and Firebase project. Do not upload node_modules or any credentials. The included dist is a reference production build; GitHub Actions rebuilds it automatically, so uploading dist is not necessary.
3. Commit to main, then check Actions for the successful test/build/deploy run. Visit https://andcode-39537.web.app.
4. If the previous PWA remains open, look in Settings for an update and apply it when ready. Reload; About AndCode should report 1.1.0.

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

IndexedDB database andcode-local, schema v1, stores one personal profile, stable local profile ID, preferences, revision and last export request timestamp. It does not create future learning tables before their schema contracts are established. Updates are validated and applied in transactions to the latest record; tabs observe committed changes. Bad profile records are not reset automatically. Settings include daily goal, optional exam date, palette, Blue appearance preference and reduced motion. Study day is Asia/Yangon. No actual study history is created yet.

Export/import is deliberately foundation-specific, format and schema version 1, settings only. A SHA-256 checksum detects accidental changes, not malicious authenticity or encryption. Import validates structure, checks size and checksum, shows preview, requires Replace settings, and rejects stale revisions. Download completion is controlled by browser; timestamp records a download request, not proof of a file saved. Do not edit the backup JSON by hand. Future full study backup formats need version-aware migration.

The production app shell and bundled catalog/pilot content are precached. First online preload and storage availability are required; local data may be evicted or cleared. No background-sync dependency. Apply update is an explicit action. Pilot answers, hints and reader state are ephemeral and reset on reload/navigation; saved assessed sessions and safe in-progress update handling are later milestones. Browser install and storage persistence are browser-controlled.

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

Complete independent review of the pilot previews before releasing them. Phase 3.3 will integrate scored learning and practice workflows according to the planning documents. Learning, Practice, Review, Lab, Exam and mastery engines will follow in planned milestones. Do not treat placeholder screens or the foundation QA as completed MVP requirements.
