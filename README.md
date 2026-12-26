# AndCode v1.0.0 — Phase 3.1 Foundation

**ITPEC FE Preparation** · Learn. Practice. Master. · Designed and developed by Andy

This is the first runnable foundation, not the complete ITPEC FE learning product. The Phase 0–2 documents guide this implementation. There are zero released lessons and questions. The planned 28 modules / 181 lessons / 1,000 original questions are not available content, and all scores are empty. Three pilot lessons in the Phase 0.2 document are unapproved and intentionally not shipped.

## Run locally (Windows / Lenovo / VS Code)

Use a supported Node.js version (Node 22.13.1 or newer recommended; the release was built with Node 24.24.0). From the extracted project folder containing package.json:

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). Dev mode is for coding; the service worker is disabled in dev.

For the built, installable PWA shell and offline testing:

```powershell
npm run build
npm run preview
```

Open http://localhost:4173 in Chromium/Chrome/Edge. Visit Settings and wait for Offline shell: Ready. You can then disconnect the network in DevTools, reload, and test local settings. There is a precompiled dist/ directory included; npm run preview serves it if dependencies are installed and you have not rebuilt.

The browser may provide an install button. On iPhone use Safari > Share > Add to Home Screen **after HTTPS hosting is configured**. A laptop LAN HTTP address is not normally a secure origin; do not assume PWA features work over plain HTTP on a phone. localhost is a browser secure-context exception.

## Project structure

- src/components — shared shell, navigation, accessible UI components
- src/pages — eight route screens, functional Settings and catalog-track navigation
- src/domain — typed planning metadata, preferences and study-day logic
- src/storage — Dexie database, profile repository, runtime validation, transactional settings backup
- src/pwa — connectivity, installation and service-worker state with explicit apply-update
- src/styles — Tailwind CSS import and semantic design tokens including verified Andō palettes
- public/icons — original AndCode app icons, including maskable and Apple touch icon
- tests — unit and browser acceptance smoke tests
- docs — milestone audit and future scope
- dist — static production build (publish only to a properly configured root HTTPS origin)

The package uses React, TypeScript, Vite, React Router, Tailwind CSS, Dexie, Zod, Workbox and Lucide. Dependencies are locked in package-lock.json. No Firebase SDK, account, paid API, arbitrary code runner, textbook, actual exam paper or draft question is bundled. Do not copy config/credentials from Andō.

## Hosting (not performed)

Root deployment is designed for Firebase Hosting with SPA rewrites in firebase.json. Create a separate project if you decide to deploy AndCode. Review quotas and hosting requirements before deployment. With Firebase CLI installed, sign in and explicitly select the new project, then build and deploy hosting only:

```text
firebase login
firebase use --add
npm ci
npm run build
firebase deploy --only hosting
```

Do not select Andō's project. The repo has no project alias or credentials. Static shell files are not private even if learner records stay local. GitHub Pages repo subpaths are not configured in this version; switching hosts requires base-path and routing changes. No live publishing has been done.

## Local storage and data safety

IndexedDB database andcode-local, schema v1, stores one personal profile, stable local profile ID, preferences, revision and last export request timestamp. It does not create future learning tables before their schema contracts are established. Updates are validated and applied in transactions to the latest record; tabs observe committed changes. Bad profile records are not reset automatically. Settings include daily goal, optional exam date, palette, Blue appearance preference and reduced motion. Study day is Asia/Yangon. No actual study history is created yet.

Export/import is deliberately foundation-specific, format and schema version 1, settings only. A SHA-256 checksum detects accidental changes, not malicious authenticity or encryption. Import validates structure, checks size and checksum, shows preview, requires Replace settings, and rejects stale revisions. Download completion is controlled by browser; timestamp records a download request, not proof of a file saved. Do not edit the backup JSON by hand. Future full study backup formats need version-aware migration.

Only compiled app shell resources are precached. First online preload and storage availability are required; local data may be evicted or cleared. No background-sync dependency. Apply update is an explicit action. Safe in-progress learning-session update handling must be added before content sessions exist. Browser install and storage persistence are browser-controlled.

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

Phase 3.2: versioned content manifest, approved content schemas, catalog module/lesson/reader and integrity validation. Do not release author-checked pilot drafts until independent validation gates are met. Learning, Practice, Review, Lab, Exam and mastery engines will follow in planned milestones. Do not treat placeholder screens or the foundation QA as completed MVP requirements.
