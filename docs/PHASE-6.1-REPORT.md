# AndCode v1.24.0 — Phase 6.1: Comprehensive Quality Assurance

## Release baseline and scope

Input: exact v1.23.0 Performance Optimization and Technical Hardening source ZIP, SHA-256 `0e5668d2b1d7644af4c37dd396302a638b7bc46031e0ba2f72fbe6452c77965c`. This release completes the previously deferred exhaustive browser coverage, strengthens educational and assessment integrity checks, verifies update/backup/sync regressions, and fixes a reproduced navigation defect. It retains the existing curriculum release ID and versioned content.

### Corrected issue: stale practice setup

A targeted link such as `/practice?lesson=A09.02` initialized the appropriate filters but clicking the general Practice navigation link removed the query from the URL without resetting the filters; browser back/forward also failed to restore the intended setup. The defect was reproduced on the pre-fix build. The Practice page now keys **only the setup component** on the URL query, so general/lesson/module/revised-only targets reload when the query changes without unmounting providers, changing saved sessions or resetting timers. Manual filter edits remain local while the URL is unchanged. The new browser regression verifies clearing and restoring the targeted/revised-only filters, plus preserving a paused practice selection and preventing a second practice while one is unfinished.

## Curriculum and scoring evidence

| Check | Result and scope |
|---|---|
| Inventory and reference audit | 28 modules, 181 lessons, 543 objectives, 1,000 distinct questions (750 A / 250 B); zero structural problems; original QA metrics and review register match regenerated results |
| Complete filter matrix | 2,135 indexed-versus-direct bank checks, including 28 modules, 181 lessons, five difficulty selections (including all), revised-only and contradictory/unknown targets |
| Full bank persistence and scoring | Every one of the 1,000 effective question IDs was allocated from the actual practice repository and submitted exactly once, with 500 correct and 500 deliberately incorrect selections, using shuffled option IDs. Reopened records, aggregate metrics, analytics and review mistakes reconciled |
| Option consistency | All 4,022 answer-option pairs tested against the stored key with reversed order; every inverted correctness flag rejected by the validated session schema |
| Calculated sample | 36 independently recomputed number-system, probability, statistics, information and rate calculations from the current bank matched the stored keys |
| Existing Phase 5.2 assembly audit | All 600 seeded draws (100 per format) reproduced the authored quotas; 967 eligible timed items, 33 pronounced correct-option length-cue flags withheld from timed forms (still available in practice) |
| All six timed formats | 12 end-to-end repository lifecycles (manual submit and deadline expiry for each format), including draft isolation, fixed duration, invalid stale write, restart, late edit protection, competing practice restriction, and immutable finalized results |

These tests verify the implementation and authored keys, not the educational correctness of every item or official ITPEC content. All lessons and questions remain author-checked **pilot** material. Independent subject-matter review and learner trials remain pending (0 independently approved). No change to content labels, question/lesson IDs or versions, historical scoring or exam restrictions. The 33 timing exclusions and the published blueprint remain unchanged.

## Browser, PWA and accessibility validation

- The eight previously deferred expansion batches cover 178 distinct lessons, exercising completion of every section, guided hint, solution, persisted completion, offline availability, mobile overflow and axe checks at 320×844. A separate new test completes the remaining original three lessons offline, so the coverage union is all 181 unique lesson IDs. Axe checks are automated, not proof of full WCAG compliance.
- Desktop Chromium regression covers main navigation, settings, bookmarks and mistakes, labs, full backup/import, stale previews, exams, analytics, themes, and offline first visits. Viewports include 320, 390, 768 and 1440 px.
- Mobile WebKit emulates iPhone 13 plus constrained 320×568 portrait and 844×390 landscape. Subject A 60-question and Subject B 20-question rehearsals check answer persistence, navigator, flagging, no answer reveal before submission, timer layout, final flagged review and automated accessibility.
- The actual v1.23.0 → v1.24.0 production build upgrade and a simulated subsequent cached HTML revision passed on desktop Chromium: update blocked while an active lesson exists, activation confirmed without a close/reopen fallback, cached Progress works offline and the exact saved lesson section restores. The upgrade harness now takes explicit old/new versions and uses a navigation-safe locator.
- Firebase Authentication and Firestore emulator regression confirms owner-only rules, stale/invalid commit rejection, automatic cross-device checkpoints and reconnection. All sync and security source files are preserved.
- The full npm audit completed with zero reported known vulnerabilities against the registry advisory snapshot. This is not a comprehensive security audit or protection against undiscovered vulnerabilities.

## Final test execution record

| Suite | Result |
|---|---|
| Vitest unit/repository tests | 249 passed in 21 files |
| Desktop Chromium UI and responsive coverage | 46 distinct cases passed: 45 in the full regression run, plus the three-original-pilot combined case separately |
| Mobile WebKit UI | 2 distinct cases passed in individual reruns (navigation 3.7 s; full exams 8.6 s) |
| Firebase emulator regression | 2 passed (37.5 s suite) |
| Cross-device latency and active receiver refresh | 1 passed (47.1 s suite) |
| PWA update harness | Passed (previous production package to current build and simulated subsequent update) |
| TypeScript and Vite production build | Passed; 63 precache entries (2533.32 KiB) |
| npm audit | 0 reported known vulnerabilities |

The combined cross-engine browser run passed all 45 Chromium cases but both WebKit cases timed out. A subsequent combined WebKit-only run also timed out; individual fresh-server runs at ports 4197 and 4198 passed both cases on the same application build. Thus all 48 distinct non-emulator browser test cases have successful runs, but the browser harness is not repeatably green as one combined run; no definite root cause of the intermittent WebKit timeouts was established. The optional QA runner executes the WebKit cases individually. Actual iPhone validation remains necessary.

Machine-readable summary: [RELEASE-QA-RESULTS.json](RELEASE-QA-RESULTS.json).

## Local cross-device speed regression

Separate fresh disposable emulators, desktop Chromium and mobile WebKit; two active lesson checkpoint samples each direction. Upload measures initiating the saved change to cloud commit acknowledgement; retrieval measures acknowledgement to receiver's visible updated checkpoint. These include browser automation, local batching and receiver polling. Not production internet or physical phone latency.

| Direction | Upload (ms) | Retrieval (ms) | End-to-end (ms) |
|---|---:|---:|---:|
| Phone → PC, step 2 | 569 | 4535 | 5103 |
| Phone → PC, step 3 | 566 | 5040 | 5606 |
| PC → phone, step 4 | 483 | 5495 | 5978 |
| PC → phone, step 5 | 517 | 5213 | 5731 |

The four samples reflect the unchanged roughly five-second receiving-side metadata polling cadence, not a latency guarantee. The clean active receiver also detected a remote settings update, paused safely and reflected the new goal. No additional reads/writes, paid services, or Firebase schema/rules changes were introduced.

## Limitations and rollout

No physical iPhone/PWA, Windows laptop, production network, participant trial or independent subject-matter certification is claimed. The release is a software QA milestone, not official ITPEC approval. Physical device and live PWA lifecycle validation remain Phase 6.2. The code keeps the existing hosting configuration, account, local IndexedDB schema and Spark-compatible Firebase operation. Export a study backup before applying the new build. No local software installation or live deployment is required by this delivery.
