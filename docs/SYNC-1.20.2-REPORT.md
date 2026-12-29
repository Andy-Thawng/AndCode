# AndCode v1.20.2 — Seamless Study Handoff

Base: the delivered v1.20.1 Automatic Synchronization Refinement source ZIP (SHA-256 94a8888e8be66d3a4a786f4bc2ebfabe023a6e213a2df346620f23112d1f020e).

## Problem and solution

Version 1.20.1 synchronized only after all active study sessions were manually paused. Its lifecycle events retrieved incoming data, but they did not end the local active state. Mobile operating systems may suspend a page before a final asynchronous upload. This release adds two complementary mechanisms, without introducing new Firebase documents or a schema migration.

1. **Foreground checkpointing:** after a saved untimed lesson, practice or review change, upload a validated paused projection of the active session. The local reader remains active and its revision is untouched. Study actions remain immediately persisted in IndexedDB. The uploaded snapshot includes the exact lesson position, hints, solution state, question versions, order, selected draft and submitted answers. A checkpoint is scheduled after a short 700 ms coalescing delay; active attempts are throttled to at most one per four seconds, and a five-second timer retries dirty foreground checkpoints. No identical checkpoint is written. The idle 30-second check from v1.20.1 stays in place.
2. **Lifecycle handoff:** a hidden document, pagehide, or sustained desktop window blur automatically pauses active untimed sessions in a checked local transaction (even offline or during an upload). The ordinary merge uploads the final paused state and pulls fresh cloud progress. Startup and a return from background recover any previously active untimed session before normal incoming synchronization. A linked device is briefly read-only during foreground recovery so stale resume controls do not race with the pull. Manual Pause and exit, Pause all and sync, and Sync now remain fallbacks.

Automatic lifecycle pausing runs only for enrolled devices. Unlinked local-only studying behaves as before. If the sync link is disconnected or removed by backup restore, no checkpoint is created.

The projected pause uses the next revision and the last saved study timestamp; normal automatic pausing materializes that same row. The user-visible "Checkpoint synced" state means the last observed saved checkpoint matches the local cloud baseline. The UI cloud checkmark also identifies Synced. No manual pause button is required for a normal handoff.

## Conflict and timed-test protection

- Projected checkpoints are still ordinary valid paused records in the unchanged v1 wire format. No active exam or active untimed status is serialized to the cloud.
- The foreground uploader verifies the bound owner and profile, reads the previous cloud checkpoint, validates the exact payload, rechecks local state, and uses the existing conditional atomic commit. If the cloud has changed independently, it does not overwrite the cloud; it pauses local untimed study and runs the existing three-way merge/conflict preview.
- Changes saved while a network acknowledgement is in flight stay in the local reader. Only the acknowledged cloud projection updates the common ancestor, and only if the link revision/profile remain current. Sign-out, restore and concurrent epoch changes cannot re-enable an old link.
- When comparing paused untimed records, pause/resume-only revision/time differences do not count as conflicting study progress. Position, question/option order, hints, answer drafts, submitted answer timestamps, completion, and all other study fields still participate in conflict detection. Real conflicts preserve the existing explicit choice and downloadable recovery files.
- All running timed exams remain on their original device. Neither lifecycle pausing nor checkpoint upload acts on a running exam. Final submission/expiry allows normal synchronization. There is no remote editing lock; use one device at a time.

## Free-plan and privacy considerations

Firebase Authentication, Firestore REST transport, owner-only rules, existing Hosting configuration, account binding, payload limits, and all dependency pins are unchanged. No new paid service is required. Checkpoint writes are throttled and only made when the projected data differ. A single continuously active device with changes every four seconds could attempt up to about 900 checkpoint operations per hour, plus final handoffs; each changed multi-part snapshot can cost multiple document writes. Actual study usage is typically much lower. Hidden devices do not poll. Monitor project usage; the app does not guarantee that arbitrary usage or very large histories will remain within the free plan's quotas.

## Verification and upgrade

- 231 unit/repository tests in 19 files passed, including six added seamless handoff cases (active lesson projection, abrupt sender recovery, active practice answer acknowledgement, active conflict protection, timed-exam/local-only safety, review checkpoint and disconnect guard).
- TypeScript, Vite and service worker production build passed. Dependencies, Firebase security/hosting configuration, database schema, auth/transport and content artifacts match the base release. The full backup format remains unchanged; only its producing application version is bumped.
- The emulator scenario uses independent browser contexts and a disposable owner fixture. It checks active checkpoint upload, hide/blur automatic pausing without clicking Pause and exit, cold start, current-screen foreground refresh, an offline practice draft and exact option order, exam restriction and finalized exam upload, reconnection, polling, sign-out, unchanged-copy upload suppression, accessible sync page and owner-only security. Desktop and mobile-profile tests redirect all Firebase traffic to local emulators.
- Emulator tests passed 2/2 in desktop Chromium (46.7 s) and 2/2 with a mobile WebKit receiver (52.4 s). Twenty-seven distinct selected browser regression tests passed across the initial and targeted runs, including offline operation, learning, practice, review, timed exams, backups, Lab, accessibility and optional sync. One fresh-import test had a hard-coded preview port and passed on recheck after using the configured port. The eight exhaustive expansion-lesson batches were not rerun for this focused sync patch; the curriculum is byte-identical and the full unit suite passed.
- The physical iPhone/installed PWA was not tested. Browser lifecycle events were simulated in Chromium and WebKit. iOS can freeze or kill the page before the last network transfer finishes, so the other device receives the most recent successfully uploaded checkpoint, not necessarily the final few seconds of an interrupted session. Wait for the cloud checkmark when possible. Offline changes cannot arrive on another device until the original reconnects.

Already-linked users only need to upload the new source to the existing GitHub deployment workflow and update AndCode on both devices. No local installation, new login, Firestore rules update, or Firebase configuration change is required. Keep browser storage and private backups. No live production deployment was performed.
