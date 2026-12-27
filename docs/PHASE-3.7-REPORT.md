# Phase 3.7 — Study Data Backup & Restore (AndCode 1.6.0)

## Scope

Implements the FR-31 / AC-31 local-first backup requirement and W05 from Phase 1, and backup/recovery from Phase 2, without a cloud account or a paid service. The existing schema v4 is unchanged, so ordinary v1.5.0 upgrades require no data migration. All 3 original author-checked pilot lessons, 15 original pilot questions, original palettes, PWA shell, Firebase Hosting configuration, and prior learning, practice, review, Lab and exam workflows are preserved.

## Data contract and safeguards

- New `andcode-study-backup` format 1, database schema 4; exported time, app version, content release, source profile metadata, preferences, complete session snapshots (learning, practice, review and timed tests), all submitted answers and draft checkpoints, bookmarks, recorded Lab activities, and SHA-256 checksum. Review, mistake and progress indicators are derived again from authoritative records; no separate duplicated aggregates.
- A consistent read transaction across all four IndexedDB tables captures a snapshot. Files are compact JSON; no credentials, service-worker cache or unsaved Lab input is exported. Maximum encoded file size 32 MiB; maximum 25,000 total records. Files are not encrypted. The checksum catches accidental corruption; it is not a signature or authentication mechanism.
- Import parses and validates before writes: strict schema, compatible format and schema, checksum, scope/ownership, duplicate IDs, association and selection validity, unique unfinished test/practice/review or lesson checkpoint, valid historical snapshot and known version content. Missing installed lesson/question versions are listed in the preview; historical snapshots are retained, but those versions may not support new practice or lesson resume.
- Preview shows date, app/format/schema, preferences and current vs incoming session/answer/bookmark/Lab counts. Cancel does not change the data. Export current backup first is available (preview is intentionally cleared to avoid stale confirmation). Checkbox and explicit Replace all local study data button required.
- Current snapshot is compared again inside one read/write transaction across all four stores; changes since preview or an active local timed test block replacement. Writes atomically clear and repopulate study records and replace preferences. Database transaction abort prevents partial overwrite on failure. Invalid existing local records stop backup/restore rather than silently erasing them.
- A new collection profile identifier acts as an epoch, preserving imported session/activity IDs, timestamps, revisions and attempt ordering, but rebinding profile IDs and bookmark composite keys. Repeated restores replace instead of appending; active UI subscriptions discard old epoch rows. Stale UI session commands and writes carry the expected epoch. Restoring the same file deliberately requires a fresh preview.
- Incoming running timed sessions retain their original deadline; if expired, the transaction finalizes them at their original deadline. Export can capture a running test, but the timer continues while the app is open and on reopening follows the same wall-clock rules as Phase 3.6.
- Old foundation settings-only JSON export and restore remain available; importing those files never replaces study records.

## Validation

- Unit tests: 55 passed, including nine new backup tests. Full round trip across profiles, stable record IDs/derived counts, idempotent replacement, cancel/read-only preview, stale checkpoint/bookmark/Lab detection, integrity/version/size/duplicate/foreign/altered-known-content validation, unavailable historical version retention, expired incoming timer, active local timer blocking, transactional rollback on injected write failure, epoch-stale command rejection, and legacy settings compatibility.
- Production build passed; non-blocking Vite large-bundle warning retained.
- Browser acceptance tests: all 21 distinct cases passed (18 existing cases passed in the full suite; 3 new backup cases passed on targeted rerun after test-only locator and navigation-wait corrections). No application source changed between these browser runs.
- Firebase configuration and dependency versions unchanged.

## Limitations / follow-up

Manual JSON backup/restore is not cloud synchronization and does not merge multiple devices' changes. Only the saved file's state is restored; any subsequent local study not in the backup is intentionally discarded after confirmation. Keep a recent file privately, preferably on a separate device or trusted storage. Storage eviction, download failures and device clock changes remain browser/environment constraints. No physical iPhone or live Firebase deploy was tested; user runs the existing GitHub Actions workflow. Older v1.5.0 settings-only backups cannot recover study history, and older app tabs/builds should be closed or updated before using full restore. Full app MVP is not complete: the content gate requires 12 reviewed lessons and 60 original independent questions, plus integrated acceptance on the user's devices. Next milestone: content validation and staged curriculum integration; full mocks, mastery, advanced labs and optional synchronization remain gated.
