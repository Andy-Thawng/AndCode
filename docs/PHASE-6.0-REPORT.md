# AndCode v1.23.0 — Phase 6.0: Performance Optimization and Technical Hardening

## Baseline and scope

Base: v1.22.0 UI/UX and Accessibility Refinement, SHA-256 57d8121e5eb52daeb19d5be00afec6a5b076d461fb135e4535d6c84b3796ac94. This release focuses on measured startup work, rendering and recoverability, not new learning features.

- The original entry module eagerly included every page. Home remains eager; Learn, lesson/module pages, Practice/Review, Exams, Lab, Progress, Settings and Device Sync now load their page code on demand. Common content rendering is extracted unchanged into a shared component and Progress is separated from Learn. The deferred-page wrapper loads only once per page module and displays a localized loading status; it avoids the initial React Suspense reveal delay observed in a prototype.
- All route chunks remain in the production service worker precache. The already validated curriculum repository remains eager and synchronous: all 181 lessons and 1,000 questions, IDs, versions and content are unchanged. Firebase Authentication remains on demand as before.
- Progress previously created 181 lesson-coverage rows even with the section collapsed, scanning attempts once for each lesson. It now creates rows only on expansion and groups attempts in one pass. Rows are removed again on close. Counts, versions and denominator calculations are unchanged.
- Study context keeps stable visible-session arrays and commit callback between unchanged state/profile epochs. Home and Progress memoize the existing metrics and review calculations by sessions and Yangon study day. The storage live query, merge logic, exam expiration logic, and actual metric functions remain unchanged.
- Route-level error recovery provides a return-home link and explicit reload button if an import or page fails. Storage, sync and timed-exam providers remain mounted. No automatic reload, storage deletion, or clock reset is introduced. A full page failure before the shell can load is outside this boundary.

- Upgrade hardening: the baseline PWA sometimes displayed its waiting update but failed to reload on Apply. The new provider sends the waiting worker a skip-waiting message, waits for actual controller change, reports timeout/failure, and reloads only after explicit activation. The UI prevents starting new study while applying. A controller change caused by another tab does not silently reload this tab; the user can apply when no study is active.

## Performance results

Seven fresh desktop Chromium contexts per build, 390×844 viewport, local production previews, alternating build order and service workers blocked to isolate startup from background PWA caching. Timings include browser automation and shared-host scheduling; results are indicative and not production phone/network latency. 'Ready' means the Home study goal is populated from local storage. Decoded bytes are resource timing decoded JavaScript sizes, not compressed network bytes. The benchmark is reproducible with scripts/benchmark-startup.mjs.

| Metric | v1.22.0 | v1.23.0 |
|---|---:|---:|
| Main entry JS (uncompressed) | 222,787 B | 112,262 B |
| Total Home startup JS (decoded) | 2,360,450 B | 2,249,925 B |
| Home ready median | 508 ms | 506 ms |
| First Progress navigation median | 127 ms | 108 ms |
| Hidden lesson coverage rows | 181 | 0 |
| Lesson coverage rows when expanded | 181 | 181 |
| First coverage expansion median | 113 ms | 124 ms |
| Full offline precache | 47 entries / 2512.02 KiB | 63 entries / 2533.28 KiB |

Home ready timing was effectively unchanged in this small local test. The entry JS is about 49.6% smaller, Home startup JS about 4.7% smaller. Startup still reads all validated curriculum packs, which dominate its size. Timings are noisy and not evidence of a guaranteed speedup on every device. The first expansion now pays the deferred rendering cost; the total offline cache grew by about 21 KiB (0.8%). The route split primarily reduces work before Home is usable, not the total first-install download. An uncached route needs a new module request.

## Validation and security

- TypeScript and production build pass; all 63 precache paths were verified against the output archive.
- 238 unit tests in 20 files passed on the final source.
- 37 non-exhaustive browser regression cases passed across the final full run and corrected targeted reruns (29 prior UI/analytics, five Phase 5.4 UX, three new performance/recovery/offline route checks). The prior timed analytics test was strengthened to await the persisted selection before a hard navigation. The prior supplement-coverage test now expands the actual disclosure before asserting the full six-of-six result. The analytics test also verifies expanded coverage values from a saved answer.
- After the PWA activation change, 12 relevant browser tests passed again on the final build, including deferred routes, offline lessons, performance analytics, timed expiry, mobile navigation and WebKit.
- Mobile WebKit iPhone 13 emulation and desktop Chromium passed. Two Firebase Auth/Firestore emulator tests passed, covering two-device automatic checkpoint, app-leave handoff, reconnection, owner-only rules and rejection of stale/invalid commits.
- Local upgrade scenario passed: baseline v1.22.0 to final v1.23.0 (close/reopen fallback needed from the old version), followed by a simulated subsequent build that changes the cached HTML revision. On v1.23.0 the button stayed disabled during active study, activation was confirmed, the new HTML was loaded, the deferred Progress route worked offline and the paused lesson returned to the saved section. Script: scripts/validate-pwa-upgrade.mjs.
- Full npm audit completed with zero reported known vulnerabilities (registry advisory results at test time; not a security guarantee). No dependencies or lock entries changed except the application version.
- Byte comparison with the input verifies unchanged curriculum, domain scoring, exam policies, Firebase configuration and security rules, and all synchronization files. The study context optimization changes references only; full backup application version is updated but backup schema is unchanged. No paid Firebase service, additional reads/writes or database migrations.

## Limitations and deployment

No production deployment or physical iPhone measurement was performed. The older v1.22.0 update button may still need the close/reopen fallback once; finish or pause all current study first. The updated activation is verified on desktop Chromium with a simulated next release, not a second deployed release or simultaneous active tabs. Eight exhaustive lesson-batch browser cases were not rerun; the content and domain study algorithms are byte-identical. This is not a comprehensive performance, accessibility or security certification. Keep your existing Firebase rules/account and GitHub workflow. Export a full backup before updating, and finish any timed tests or pause untimed study before applying the PWA update.

