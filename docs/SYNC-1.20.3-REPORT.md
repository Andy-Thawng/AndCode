# AndCode v1.20.3 — Synchronization Speed and Reliability

Base: AndCode v1.20.2 Seamless Study Handoff, SHA-256 d1254faa91c50dfeeb4d35c5490e78c64b13daef1462586fc4443db27525becc.

## Investigation

The reported iPhone-to-PC delay can originate in either upload or retrieval. v1.20.2 batches changes for 700 ms, throttles active uploads to four seconds, retries dirty active checkpoints every five seconds, and polls clean idle receivers every 30 seconds. More importantly, the foreground polling scheduler excludes a clean active reader. If the laptop is left with an active session and no new local changes, it may not detect cloud updates until another lifecycle event or a local edit. A phone reopening the app normally triggers an immediate foreground check, explaining why direction can appear asymmetric. The physical-device observation was not reproduced verbatim: installed iOS PWA process suspension, network conditions and background browser throttling were not measured.

## Implementation

- Active checkpoint uploads now coalesce local study changes for about 250 ms and normally space active upload attempts by at least two seconds. Immediate local IndexedDB persistence is unchanged; only dirty projected checkpoints upload. Dirty idle changes coalesce for about 300 ms. Rapid updates during an in-flight write retain the latest local state and trigger another checkpoint. Failed automatic network attempts retry with bounded 4–30 s backoff while eligible.
- The lifecycle handoff attempts a flush directly after the durable automatic pause, without waiting for a zero-delay timer when no sync operation holds the lock. An in-flight operation still serializes subsequent merges. Startup, foreground, online and explicit pause retain automatic sync. iOS suspension can still stop execution before acknowledgement.
- Visible linked devices, including clean active readers, check the Firestore head approximately every five seconds. An unchanged head uses a field mask that excludes the compressed payload; it does not decode/remerge the cloud collection, rewrite the local link or alter the last successful sync timestamp. A changed head goes through the existing complete read, validation and guarded merge. If an untimed reader is active, it is paused before incoming merge to keep local actions from racing with a changed remote snapshot. Conflicting progress still requires explicit resolution; use one device at a time.
- Sync page distinguishes checking cloud, uploading checkpoint, receiving progress, synced, checkpoint pending, changes pending, offline, exam and error/conflict states. A separate cloud-checked time describes the latest successful observation rather than implying new study data was merged. Passive unchanged probes do not continually flash the cloud status. The last successful sync is still the persisted acknowledgement or completed merge. Sync now remains an optional fallback.
- No data format, IndexedDB schema, Firebase owner rules, Auth configuration, Hosting configuration, content release, merging rules, dependency pins or billing service changes. Existing CAS and epoch/revision protections are preserved; a running timed exam is not projected, auto-paused, or probed.

## Measured latency (disposable local Firebase emulators)

Playwright desktop Chromium paired with mobile WebKit (iPhone 13 profile), separate browser contexts, production preview, disposable Auth and Firestore emulators, same source fixture and sequence. The receiver remains mounted on the lesson without manual sync, focus refresh or page reload during each measured transfer. Sender advances one section. Upload = click to successful Firestore commit response observed in the test router; retrieval = observed commit response to the receiver showing the new section. Includes UI assertion sampling overhead; not real-world network RTT or actual iOS hardware. Small single-part test data, two samples per direction per version; these are descriptive measurements, not a statistical SLA.

| Version | Direction | Step | Upload (ms) | Retrieval (ms) | Total (ms) |
|---|---|---:|---:|---:|---:|
| 1.20.2 | Phone → PC | 2 | 1037 | 28895 | 29931 |
| 1.20.2 | Phone → PC | 3 | 978 | 29104 | 30082 |
| 1.20.2 | PC → phone | 4 | 904 | 28864 | 29768 |
| 1.20.2 | PC → phone | 5 | 830 | 29207 | 30038 |
| 1.20.3 | Phone → PC | 2 | 575 | 4000 | 4575 |
| 1.20.3 | Phone → PC | 3 | 477 | 4521 | 4997 |
| 1.20.3 | PC → phone | 4 | 349 | 4969 | 5318 |
| 1.20.3 | PC → phone | 5 | 379 | 4884 | 5263 |

| Direction | Baseline mean total | Revised mean total | Reduction |
|---|---:|---:|---:|
| Phone → PC | 30.01 s | 4.79 s | 84% |
| PC → phone | 29.90 s | 5.29 s | 82% |

Phone-to-PC mean upload dropped from 1.01 s to 0.53 s; mean retrieval from 29.00 s to 4.26 s. PC-to-phone mean upload dropped from 0.87 s to 0.36 s; mean retrieval from 29.04 s to 4.93 s. The retrieval interval is the dominant delay in this scenario. An independent initial patch run measured total 4.755–6.262 s across the same four transfers. Baseline transfers took 29.768–30.082 s. Before the additional active receiver check, the baseline recorded 19 document GET requests and six commits; revised final run recorded 24 GET requests and six commits (includes setup). Counts are HTTP requests in the harness, not production billed read/write totals. The new test also verifies a clean active desktop reader pauses and applies a mobile preference update automatically.

## Real-time listener evaluation and Spark plan

Firestore document listeners (onSnapshot) can notify the receiver on cloud changes rather than periodic checks, and can be efficient for long idle periods. The existing client uses only Firebase App/Auth plus a restricted REST transport, not the Firestore SDK. A full Firestore listener would add SDK, streaming/reconnect, cache and authentication lifecycle complexity, and requires additional installed-PWA verification. A direct single-head subscription is a candidate future optimization; a collection listener is neither necessary nor compatible with the current get-only rules. This patch deliberately retains REST conditional writes and uses a metadata-only visible head probe, which is implemented and emulator-tested without new dependencies or rules. This is polling, not push; no claim of having benchmarked an SDK listener.

The field mask reduces transfer size and local processing, not billed document reads. Two devices polling once every five seconds, continuously visible for 24 hours, would make approximately 34,560 probe reads alone, before changed payload retrieval, auth and write-related reads. A single continuously dirty device can attempt up to roughly 1,800 active checkpoints/hour plus handoffs, not accounting for multi-document writes. Real typical study usage is lower; two hours of continuous polling across two devices is roughly 2,880 reads. Firestore Spark includes 50,000 document reads/day and 20,000 writes/day for the eligible free database; shared usage and large histories can hit quotas. Hidden devices do not periodically poll; unchanged heads do not write. No paid service or billing upgrade is introduced, but quota compliance is not guaranteed at arbitrary workloads. Monitor Firebase usage in the console.

References: https://firebase.google.com/docs/firestore/query-data/listen ; https://firebase.google.com/docs/firestore/pricing ; https://firebase.google.com/docs/firestore/quotas

## Verification and reproduction

- 232/232 unit/repository tests in 19 files, including unchanged metadata probes, clean active receiver detection and safe merge, disconnected and timed-exam probe blocking, prior active checkpoint and conflict cases.
- Production TypeScript/Vite/PWA build passed, 47 precache entries, 29 curriculum bundles unchanged byte-for-byte. Security rules, Hosting configuration, database schema, merge model, Auth adapter, and dependency-lock entries (except root application version) byte-identical or structurally identical to v1.20.2.
- Firebase emulator integration/security: 2/2 desktop Chromium; 2/2 Chromium + mobile WebKit (repeated after adding masked-field rule/response assertions). Tests include immediate leave, cold startup, foreground retrieval, offline draft and reconnect, timed exam restriction/submit, no redundant write, accessibility, owner-only rule, invalid payload and stale precondition rejection. Latency benchmark passed on baseline and two revised executions, the final one also verifies active receiver refresh.
- 7/7 selected desktop browser regressions: offline shell, lesson, practice, review, timed exam, full backup and optional sync/accessibility. Other UI tests and eight exhaustive curriculum expansion batches were not rerun for this focused release; full unit suite and unchanged content bundles provide regression evidence.
- Reproduction: use existing dependency install and Playwright browsers in CI/development, build, set FIREBASE_BIN, FIRESTORE_EMULATOR_JAR, PLAYWRIGHT_CHROMIUM_EXECUTABLE if necessary and run scripts/check-sync-emulators.sh. ANDCODE_WEBKIT_PHONE=1 selects mobile WebKit. ANDCODE_SYNC_TEST_FILE=tests/sync-latency.spec.ts selects benchmark. For the baseline copy the benchmark and runner to v1.20.2 and set ANDCODE_BASELINE=1 to skip the new active receiver assertion. The script creates disposable credentials/rules at runtime; never use production credentials. No local install is required for the user's normal GitHub/Firebase Hosting workflow.

## Limitations and deployment

The physical iPhone and PC, actual mobile/Wi-Fi path, live Firebase account and installed-PWA background lifecycle were not tested. On real devices, an offline, frozen, or terminated page cannot promise a last-second upload, nor receive until it runs again. Wait for Checkpoint synced or Synced when possible, open the other device, allow a few seconds, and use Sync now if needed. A newer remote change can pause an active untimed reader; real conflicts still require review. Running timed exams must remain on their original device. Export and retain both device backups before deployment. Update both devices to 1.20.3 through the existing GitHub deployment workflow and PWA update banner; no new rules, account or local installation needed. No live deployment was performed.
