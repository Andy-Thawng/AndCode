# AndCode v1.25.0 — Physical PC/iPhone acceptance checklist

This checklist is for Andy's existing hosted PWA, not the automated browser emulation. It needs no developer installation and does not require changing Firebase configuration. Run only after deploying v1.25.0. Use one study device at a time except for the read-only receiver. Avoid starting a real timed rehearsal merely to test; use a short disposable timed test if desired.

## Preparation

- Finish any running timed test on its original device. Export a separate full study backup from the PC and iPhone; do not clear site data.
- Open the existing installed iPhone PWA and the existing PC browser profile. Check Settings → About AndCode for version 1.25.0, and Device sync for the same account.
- Choose an existing or new untimed lesson you are happy to study. Record its starting section, device, app version and connection.

| # | Action | Expected outcome | Record |
|---|---|---|---|
| 1 | On PC, advance one lesson section. Keep iPhone on its paused lesson/home screen. | PC shows Checkpoint synced; iPhone detects the same section and offers Resume. | PC→iPhone seconds, section |
| 2 | Resume on iPhone, advance one section and leave the app via Home/App Switcher, without Pause and exit. | Confirmed checkpoint appears on PC. If iOS suspends before acknowledgement, reopen iPhone online and wait for sync. | iPhone→PC seconds, section |
| 3 | Repeat in both directions with receiver initially backgrounded; return to receiver. | Checking cloud… appears if a request is pending; latest section loads before study actions become available. | Section, seconds |
| 4 | On iPhone, make a practice selection, disconnect briefly, then return online and open PC after confirmation. | Draft remains on iPhone; once automatically synced, PC restores selected option and position. | Selection, section |
| 5 | With an untimed lesson active, switch apps and return quickly several times. | No lost saved answers, no stale action while a new foreground retrieval is pending. | Status, latest section |
| 6 | With no active timed test, fully close/relaunch each app. | Signed-in account and saved progress restore; no compulsory visit to Device sync. | State on startup |
| 7 | On a later version deployment, leave v1.25.0 open, switch away and return online. | Update banner appears on an eligible foreground check (or minute cadence). Apply is disabled during active study. Pause/finish first; apply preserves settings and saved section. | Version, section |
| 8 | Optional disposable timed rehearsal: select an answer, switch away and return. | Original deadline continues, draft remains local until submission; no timer reset or handoff of in-progress exam. | Timer, selection |
| 9 | Optional offline app test after successful installation: open previously unvisited Learn/Progress route offline, then reconnect. | Cached route available, progress unchanged, connected status refreshed on return. | Route, state |

For latency, report two separate intervals: time from saved action to sender checkmark (upload acknowledgement) and time from sender checkmark to receiver's matching section (retrieval). The sender and receiver may check independently, so observed seconds are approximate. Do not compare timings measured on different network conditions as a strict benchmark.

If a conflict appears, stop editing, export both recovery copies and inspect the merge preview rather than choosing blindly. Do not delete cloud records or clear browser data. If a physical check fails, note the device/browser/iOS version, network, exact status, section, approximate elapsed time and a screenshot (avoid exposing account credentials). No physical device acceptance result is claimed by this release.
