# AndCode v1.25.0 — Phase 6.2 Cross-Device and PWA Validation

## Baseline/scope

Exact v1.24.0 Comprehensive Quality Assurance source ZIP (SHA-256 `47b28130a822c90118cfad72b37964a8b8d760edce59ff3365eec4eb2c7e4f6f`). This is a software lifecycle reliability release, not a new curriculum release, new synchronization backend or production deployment. The existing Firebase Auth and Firestore rules, account, unchanged wire format, conflict checks, local IndexedDB v5 schema, backup compatibility, assessment rules, and two-second active upload throttle / roughly five-second visible receiving cadence remain unchanged.

## Defect reproduced and fixed

A suspended receiver can return while a metadata probe begun before suspension is still in flight. In v1.24.0, the older probe completed and cleared the foreground recovery flag even though a fresh urgent retrieval was queued. With a delayed old masked Firestore GET, a second device updated its goal, the receiver returned, and the older response was released. The baseline browser regression observed `aria-busy=false` while the fresh masked read was held. The stale settings were still displayed.

The new lifecycle epoch identifies which foreground recovery a request serves. An older request cannot release a newer foreground gate. The existing coalesced urgent follow-up performs the current read, then allows controls to reopen. The cloud shortcut also reports Checking cloud… throughout foreground recovery rather than a stale Synced label. Uploads, polling intervals, optimistic commit guards, merge previews, and timed test isolation are unchanged. A subsequent eligible probe retries independently of the lifecycle fix; errors retain local data.

The dedicated `tests/lifecycle-sync.spec.ts` uses two independent browser contexts, Chromium and optional emulated mobile WebKit, and actual local Firebase Auth + Firestore emulators. It deliberately holds the captured old metadata response, commits an independent update on the other device, holds the fresh response, confirms the gate remains active, then releases the response and checks the new goal. Synthetic lifecycle events model suspension/return; no physical operating system suspension is claimed.

## Long-lived PWA update discovery

v1.24.0 correctly activated waiting updates via the study-gated button, but had no explicit foreground or periodic check for an already-open document. v1.25.0 re-reads navigator.onLine and requests service worker update discovery on focus, visible return, pageshow and reconnection, with a one-minute minimum attempt interval, one request in flight, no hidden/offline requests, and no checks while the existing worker is installing/waiting or an update is applying. A visible periodic wake provides a fallback without forcing navigation. Browser-managed checks can also happen independently. Discovery failures are non-destructive and are retried on a later eligible pass.

This is a static Hosting request, not a Firestore read or write. It never automatically activates a waiting service worker and never forcibly reloads an active lesson or timed exam. The existing manual Apply update flow and activation acknowledgement are preserved. The browser still controls actual service worker scheduling, particularly in installed iOS environments.

The actual production-build swap from v1.24.0 to v1.25.0 and a simulated subsequent deployment are exercised against a disposable localhost server. The initial swap explicitly requests an update (the old app is the baseline); the subsequent swap uses only foreground events and a controlled wall-clock offset for the new cooldown. A waiting worker must remain gated during active lesson and timed rehearsal. The test submits the disposable timed exam, activates the new worker, verifies the marker in the reloaded document, opens Progress offline and restores the original saved lesson section. The WebKit run uses iPhone 13 browser emulation with actual service workers enabled, rather than the service-worker-disabled Firebase interception harness.

## Synchronization latency samples

Local disposable emulator run on Chromium + mobile WebKit, without active network impairment. Each measurement starts at the saved action, records server commit acknowledgement, then the receiver's visible matching checkpoint. Four samples on the candidate before the final status-only text adjustment:

| Direction | Upload (ms) | Retrieval (ms) | Total (ms) |
|---|---:|---:|---:|
| Phone → PC, section 2 | 436 | 4621 | 5057 |
| Phone → PC, section 3 | 460 | 4355 | 4814 |
| PC → phone, section 4 | 322 | 6024 | 6346 |
| PC → phone, section 5 | 132 | 4948 | 5080 |

12 PC and 13 phone Firestore GETs, three acknowledged writes from each device in the four-sample benchmark setup and handoffs. The subsequent active clean receiver also paused safely and refreshed the incoming goal. These are local samples, not measured production performance, proof of a latency improvement, a maximum delay or a Spark quota forecast. No change to the approximately five-second receiving cadence was made. iOS may suspend before the final upload; wait for the confirmed checkpoint whenever possible.

## Final validation record

| Check | Observed result |
|---|---|
| Vitest unit and repository regressions | 253/253 in 22 files (including four new update-discovery cases) |
| Chromium UI/browser regression | 46/46, 2.6 minutes, three workers |
| Mobile WebKit UI regression | 2/2 (individual fresh-preview runs: navigation 3.3 s, full-length exams 7.0 s) |
| Full curriculum lesson flows | All 181 lessons: 178 expansion lessons across eight batches and three original pilots; offline completion, persisted progress, mobile overflow and automated accessibility checks |
| Firebase emulator legacy regression, final build | 2/2; automatic checkpoint upload, leave/return, offline reconnect, timed restrictions, owner-only rules and stale commit denial |
| Firebase emulator foreground race, final build | 1/1 (baseline failed as expected, final passed with foreground gate and cloud status assertion) |
| Firebase latency/active receiver benchmark | 1/1 before final status-only adjustment; four local samples above |
| Production PWA upgrade | Both Chromium and mobile WebKit passed the actual baseline → candidate upgrade, subsequent foreground discovery, active study and timed exam gating, cached routes and resumed lesson |
| TypeScript + Vite production build | Passed, 63 precache entries, 2534.11 KiB |
| Curriculum inventory audit | 28 modules, 181 lessons, 543 objectives, 1,000 questions, zero structural issues |
| Archive and protected inputs | Firebase rules/Hosting, all authored content, assessment domain, unchanged dependencies, sync transport/repository and schema preserved; all 29 curriculum build chunks byte identical |

All executed final UI cases passed. The two WebKit suites were run individually, consistent with the previous release's intermittent combined-run timeouts. The latency benchmark used the same lifecycle implementation before the final status label adjustment, then the exact final build passed the race and full synchronization regression. No new dependency audit was claimed; dependency versions/lock entries are identical to v1.24.0 except the root release version.

Machine-readable evidence: [PHASE-6.2-RESULTS.json](PHASE-6.2-RESULTS.json).

## Reproduction commands (optional developers / CI)

- `npm test`, `npm run audit:curriculum -- --check`, `npm run build`.
- `bash scripts/check-release-qa.sh` (browser coverage; opt-in mobile WebKit support described in the script).
- `node scripts/validate-pwa-upgrade.mjs OLD_DIST NEW_DIST 1.24.0 1.25.0`; set `ANDCODE_PWA_WEBKIT=1` for iPhone-emulated WebKit.
- `ANDCODE_WEBKIT_PHONE=1 ANDCODE_SYNC_TEST_FILE=tests/lifecycle-sync.spec.ts bash scripts/check-sync-emulators.sh`; use the same script separately for `tests/sync.spec.ts` and `tests/sync-latency.spec.ts` with fresh emulator state. Supply the developer's existing Firebase CLI and Firestore emulator JAR. No production calls or credentials are used in those tests.

These developer commands are not required on the user's computer. The existing GitHub workflow can install, test, build and deploy. The complete archive includes the production build and documentation.

## Physical-device acceptance: outstanding

No physical iPhone, Windows PC, installed Safari home-screen environment, real app suspension, production network or real user account was used. The browser navigation/visibility events in the sync harness are synthetic. WebKit emulation exercises engine behavior, not all iOS operating system lifecycle guarantees. See [the physical PC/iPhone checklist](DEVICE-VALIDATION-CHECKLIST.md) for explicit verification after deploying with the existing GitHub workflow. Back up existing device data first, and never clear site data or change the existing Firebase rules to test a new build.

The previous full content QA and independent review status remain unchanged; no official ITPEC certification or independent learner trial is claimed.
