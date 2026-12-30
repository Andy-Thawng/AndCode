# AndCode v1.27.2 — Cloud Account Header Refinement

## Scope

A focused UI patch to v1.27.1 (baseline ZIP SHA-256 `bdef0c202b02837e377ad37ab30a82096c11ef600e6363f8c114ef15b0ada4b4`). The former wide Cloud account pill is replaced by a square, 44-pixel shortcut sharing the Settings button's border, corner radius, fill, icon sizing and placement. No persistent status text takes up header space. The cloud button opens the existing account page. Full status is provided through the accessible name and tooltip, and remains visible on the account page.

## Status presentation

| Existing sync state | Header appearance |
|---|---|
| Synced / checkpoint synced | Cloud outline with a small green check |
| Syncing / uploading | Cloud upload |
| Receiving progress | Cloud download |
| Checking cloud | Cloud with gear |
| Changes / checkpoint pending | Warning-coloured cloud upload |
| Offline | Slashed cloud |
| Merge preview, conflict or issue | Cloud alert (warning/error when appropriate) |
| Waiting for an active timed exam | Cloud with a clock marker |
| Signed out / sync disabled | Plain cloud |

All states reuse the existing status source, retain the prior status priority, preserve an accessible text description and do not rely solely on colour. The new shortcut is display-only. The header's Settings control and other application features are unchanged.

## Validation

- 289 unit tests in 25 files passed, including the expanded status-presentation matrix.
- 43 targeted Chromium regression tests passed. These cover primary routes, accessibility, backup/restore, offline flows, study, analytics, timed exams and cloud navigation, with shape, size, screen-reader name and responsive header assertions. The eight lengthy full-curriculum expansion lesson batches were not repeated for this focused patch; all passed in v1.27.1 and their curriculum/lesson engines are unchanged.
- 3 mobile WebKit tests passed, including the revised header check at iPhone viewport sizing and timed exams.
- 3 Firebase emulator tests passed (cross-device sync, owner isolation/invalid and stale commit rejection, foreground-recovery race). Real synced, offline, checking, and timed-exam icon states were asserted. No production Firebase data was accessed and no new latency benchmark was performed.
- Live screenshots in Cherry Bloom were visually inspected at 320px and 390px; responsive checks included 844px and 1440px. Existing axe tests across palettes and dark mode remain passing.
- TypeScript/Vite build, curriculum and risk inventory checks passed. Both Chromium and mobile WebKit upgraded from the v1.27.1 production build to v1.27.2 and discovered a subsequent simulated update while respecting timed-exam and untimed-study restrictions. Saved reading checkpoints and private feedback were retained.
- The original Firebase rules, hosting configuration, sync, curriculum content and PWA code are byte-identical. All 29 content-related build chunks are byte-identical. Runtime dependency pins and the study storage schema are unchanged. Exported backups identify the new app version.

## Release limitations and update

These are automated browser/emulator checks, not physical-device or production-network tests. No production deployment was performed. Continue using the existing GitHub and Firebase Hosting workflow without a local installation. Back up study data and separate feedback, finish active timed exams, and pause untimed study before applying the PWA update. Confirm Settings → About AndCode reports 1.27.2 on both devices. Keep existing Firebase account, rules and configuration; no paid services or additional calls are introduced.
