# AndCode v1.27.1 — Production UI Cleanup and Terminology Refinement

## Scope

Based on the validated v1.27.0 Final Bug Fixes and Release Preparation source archive (SHA-256 `0a8181156702254c0648b4ce9212b9718bed614a98e4d1aab742eaf4107ac31c`). This is a presentation and terminology release, not a new curriculum, scoring system, sync protocol, database migration or Firebase deployment.

## Changes

- Home: removed the repeated development/curriculum preview card and duplicate progress action, replaced long progress text with an accessible compact progress bar, percentage, completed/available count and a Progress link. Daily goal/review and study-path counts retain their original meanings.
- Learn: displays 181 available lessons, 28 modules and 1,000 practice questions; removes the obsolete available-only switch and preview/planned labels. Subject selection, search, module and lesson navigation, current-version completion, hints, saved checkpoints and references remain.
- Practice, Review, Exams, Lab, Progress, Evaluation: production terminology replaces generic pilot/draft notices; nonfunctional independent mock-exam placeholders and the zero-only released curriculum panel are removed. Real submitted activity remains visible. The review schedule explanation is collapsible. Timed rehearsals retain concise practice-bank context, timer restrictions and official resource links. Actual feedback, history, answer outcomes, warnings and filters remain.
- Cloud account: a single linked status pill replaces the separate connection and sync icons, using the pattern from the user's own Andō app. Displays a green dot only when a synced status is confirmed; distinguishes pending, syncing, checking, offline, sign-in, conflict/merge attention and in-progress exam conditions. Text and accessible names do not rely on colour alone. The account page retains existing sign-in, merge, local-save, automatic checkpoint, retry and sign-out controls.
- Settings → About AndCode → Content and methodology: retains the bank's author-checked pilot classification, independent review and learner-calibration limitations, and explains what study activity, question attempts, review, accuracy, completion and timed rehearsals measure. No claim of official scoring, independent review or learner mastery was introduced.

## Preservation

The complete content source, revisions, domain algorithms, study repository (except export app-version metadata), PWA implementation and synchronization directory are byte-identical to the baseline. The Firestore security rules and Firebase Hosting config are byte-identical. Both backup exporters only change the application version metadata. Dependency manifests differ only in application version. No added Firebase calls, reads, writes, dependencies or paid services. All 29 curriculum-related production chunks remain unchanged. Private feedback remains separately backed up, device-local and excluded from synchronization.

## Verification

- TypeScript/Vite production build and curriculum/risk audits passed. 284 unit tests passed in 25 files.
- 51 distinct Chromium regression tests passed, including all 181 lesson flows and accessibility checks. The initial full run passed 50/51; a stale exact Lab label expectation caused the sole failure, which passed after correcting the text selector in a targeted rerun. A strengthened assertion for the Home card after a real lesson completion passed separately.
- Three mobile WebKit tests passed. PWA upgrades from v1.27.0 and the simulated subsequent update passed in both Chromium and mobile WebKit; saved checkpoints, feedback and timed-test gating were retained.
- Four Firebase emulator tests passed: sync/rules (2), foreground race (1), latency and active-receiver refresh (1). Phone → PC samples were 6.133s and 5.843s; PC → phone 5.774s and 6.149s. Upload acknowledgements 0.386–0.704s; retrieval 5.198–5.571s. Small sample and loopback only.

See the accompanying machine-readable results for exact sample values and additional checks. The source and included production build are intended for the existing GitHub → Firebase Hosting workflow. Browser emulation and locally isolated Firebase tests are not evidence of physical iPhone performance or production network reliability. No production Firebase deployment or production data access was performed. Independent content review and actual learner calibration remain pending, and physical-device acceptance is still recommended.

## Updating

Export full study and separate feedback backups from each device. Upload source files preserving paths to the existing GitHub repository and allow the existing workflow to rebuild and deploy Hosting. Keep current Firebase rules, project, account and secrets. Let any active timed test finish and pause untimed study before applying a PWA update. Verify Settings → About AndCode shows 1.27.1 on both devices; tap the Cloud account pill to inspect exact sync status. No local installation is required.
