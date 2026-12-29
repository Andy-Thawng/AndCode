# AndCode v1.20.1 — Automatic Synchronization Refinement

## Change summary

Base: the delivered v1.20.0 Cross-Device Synchronization source archive (SHA-256 dfe4ca25dcf9284325c2d66d461b520b431c755e1b8f6844c0011fbe76eb2359). This is an in-place upgrade; no migration, new Firebase service, dependency, account, or rules deployment is required for an already-linked device.

The previous automatic effect depended on React's active-session and profile-epoch state. Pausing, a remote merge, or a visibility change could tear down/restart its timer. The prior emulator scenario also explicitly selected Sync now after receiving-device reload, leaving automatic retrieval unverified. The new scheduler stays mounted across active/paused transitions and profile rotation. It observes the actual IndexedDB records and last agreed cloud checkpoint together; it no longer relies on a delayed React session render to decide that data is ready. The app checks on launch, visibility return, focus, pageshow, and reconnection.

- Normal Pause and exit saves locally, then queues an immediate upload as soon as all untimed sessions are paused. Completing, submitting, or abandoning the last active session follows the same path.
- Non-active saved changes are coalesced over a short 600 ms window. Foreground checks are immediate and cannot be postponed by that window. A busy operation is serialized rather than overlapped; a later foreground request can still run.
- The receiving screen is temporarily non-interactive during startup/foreground checking and until the incoming profile epoch is visible, so resuming a stale checkpoint is less likely. The sync screen remains accessible.
- Visible idle devices check every 30 seconds, rather than every two minutes. Hidden devices do not poll. If a paused local copy is dirty when backgrounded, an upload is attempted best-effort. An OS may suspend an iPhone PWA before network activity finishes.
- Normalized syncable content is compared to the last agreed baseline. Appearance/export-only edits and equal incoming merged copies do not trigger an upload echo. Active drafts use an indexed status check rather than serializing the entire history on each answer.
- A cloud check reads the existing head. Unchanged snapshots reuse the locally saved wire representation and avoid a cloud write; changed large copies may require extra chunk reads. One continuously visible idle device schedules approximately 120 head checks per hour; two devices continuously visible for 24 hours schedule about 5,760 head checks, excluding extra lifecycle events and changed-copy reads/writes. Actual usage varies. Monitor Firestore usage; no paid service or upgrade was introduced.

## Preserved protections

The rules file, Firebase Hosting configuration, auth and token handling, Firestore transport, gzip payload limits, three-way merge, conditional atomic cloud write, local snapshot/revision guard, conflict preview and recovery files, profile epoch rotation, IndexedDB schema, curriculum, assessment calibration and dependency pins remain identical to v1.20.0. Full backups remain compatible (only the producing app version changed). Existing link and Firebase login are retained, provided browser storage has not been cleared. When sync is disabled or a restore clears the link, no automatic cloud operations run.

A running timed exam is never transferred or paused automatically. Finish it on the original device; finalized records can then sync. Other active sessions must be paused before a whole-history merge. Conflicts still require explicit choice and never silently overwrite both devices' edits. If a cloud or local guard fails, local records remain saved and later checks can retry. Use one device at a time; this is not real-time collaborative editing.

## Verification

- 225 unit/repository tests across 19 files passed (including a new sync readiness test for dirty state, active sessions, local-only preferences, remote merge without echo and disconnect). Existing conflict, exam, restore, security and history tests remain.
- TypeScript/Vite/PWA production build passed. The release includes the generated dist and source; generated source packs are rebuilt by the existing npm scripts.
- Firebase Auth and Firestore emulator checks: the two-device scenario uses ordinary Pause and exit in both directions, receives on direct cold startup, refreshes an already-mounted reader through pageshow/focus/visibility events, verifies unchanged data causes no commit, reconnects an offline edit, and verifies periodic incoming goal refresh. The second scenario verifies owner-only access, rejection of invalid records/listing, and stale write preconditions. Both scenarios passed in Chromium (2/2, 38.9 s) and with a mobile WebKit receiver (2/2, 40.1 s), including the 30-second incoming update check. Real production Firebase was not contacted.
- All 35 distinct browser regression cases passed across the initial run (32 passed, three timing-sensitive failures) and targeted rechecks (3 passed). The test waits for resumed radio controls and the next question progress value, and uses reduced-motion during the static palette contrast audit; functional/accessibility assertions were not removed.
- No real iPhone hardware/PWA suspension test was performed. Mobile WebKit emulates iPhone layout and browser behavior, but cannot guarantee physical iOS background transfer. Confirm the cloud checkmark/Synced before leaving a device.

## Upgrade

Use the existing GitHub deployment workflow with the contents of the AndCode folder. No local installation is needed. Keep existing Firebase credentials, published rules, and browser site data. Back up both devices before upgrading, open the deployed app on each device, apply the update banner when idle, and check version 1.20.1. An existing link requires no re-enrollment. Sync now remains a fallback for errors and conflict review.

For developers, the loopback-only tests can be repeated using scripts/check-sync-emulators.sh with the Firebase CLI, compatible Firestore emulator JAR, Java and Playwright browser available in the test environment. ANDCODE_WEBKIT_PHONE=1 enables the iPhone-profile WebKit receiver; ANDCODE_TEST_PORT can select a separate preview port. These tools are not required on the user's PC.
