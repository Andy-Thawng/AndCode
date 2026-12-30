# AndCode v1.27.2 — release candidate and stable-release gates

This is Phase 6.4, not a declaration that every learning item is independently reviewed. All automated checks use disposable local test environments. The existing Firebase project, published rules and account are not changed.

## Prepare and deploy without installing local development tools

1. On each device, finish any running timed test, pause active untimed sessions and wait for “Checkpoint synced” or “Synced” if cloud sync is enabled.
2. Download **Settings → Local data → Export full backup** on each device. In **Progress → Learning evaluation**, export the separate feedback backup from each device. Keep JSON files private. Do not clear site data.
3. Extract the ZIP and copy the included AndCode source folders/files over the existing repository root. Preserve paths, .github/workflows/deploy.yml, repository secrets, and Firebase project. Do not include node_modules or use the reference dist instead of the source. If GitHub's file upload cap requires several batches, stage all batches on a branch before merging into the deployment branch. Check the workflow passes before opening the update.
4. Apply the update only after study is safely paused and no timed exam is running. Verify **Settings → About AndCode** reads 1.27.2 on both devices. If a stale update remains, close all tabs/PWA windows and reopen; never reset site data simply to update.

## Physical PC and iPhone acceptance (not performed by automated QA)

| Check | Expected outcome | Record |
|---|---|---|
| Existing PWA update on both devices | Version 1.27.2; existing settings, bookmarks, progress and feedback retained | Pending |
| Phone → PC and PC → phone handoff | Untimed checkpoint arrives automatically; verify cloud checkmark and receiver resume, record elapsed time | Pending |
| Background, foreground, app switching and reconnect | Latest saved checkpoint appears; no stale conflict or lost answers | Pending |
| Existing full backup and new feedback backup | Export files without losing records; inspect files privately; note imports merge rather than replace, duplicate entries skipped | Pending |
| Timed rehearsal | Countdown continues when leaving; no active-draft feedback or evaluation; result saved on original device | Pending |
| iPhone home-screen layout / offline launch | Navigation, recovery preview and settings readable; return online for sync | Pending |
| User study evaluation | Continue ordinary study using the Phase 6.3 protocol; note actual clarity, usability and question issues | Pending |

Test restore in a disposable browser profile if possible. Never deliberately overwrite your only copy of study history. Feedback import accepts an older v1.26 evaluation report but ignores its evidence entirely. It never restores scores, lesson progress or account configuration.

## Stable release decision

- Automated application checks, core data compatibility and packaging should pass.
- Check the actual iPhone/PC environment and the hosted deployment. Emulator performance does not guarantee real mobile suspension or production network behavior.
- Review learner feedback and resolve blocking defects. The 14-day self-study protocol is optional but useful for actual efficacy evidence.
- The authored bank is a personal study aid, not an official or validated scoring instrument. Independent subject review, broad distractor and difficulty calibration, and authentic independent exams remain outstanding. A stable software release is not an educational certification.
- Preserve v1.26 source and pre-update backups. If an issue occurs, stop study on the affected device, retain backups and exact reproduction details, and fix forward. Do not clear data or downgrade to incompatible historical releases.

Use the verified Phase 6.4 report and test results for the automated gate. The stable v2.0.0 milestone should be a separate decision after physical checks and blocker triage.
