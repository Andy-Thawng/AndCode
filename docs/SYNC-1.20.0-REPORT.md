# AndCode v1.20.0 · Cross-Device Synchronization

This release builds on v1.19.0 Phase 5.2. It includes the source package, a production build and a [one-time setup guide](FIREBASE-SYNC-SETUP.md). It targets one person using their own PC and iPhone. No live project was changed. The owner account, Firestore database, rules publication, Hosting update and first real-device merge are still required to activate sync.

## Study data

| Record | What happens |
| --- | --- |
| Lessons | Pause saves the committed section, hints, solution state and lesson snapshot. Completed lessons remain in history. |
| Practice and review | The saved checkpoint includes the question versions, question order, option order, selected draft and submitted answers. Review schedules, mistakes and statistics are computed from the merged history. |
| Timed exams | An active exam blocks transfer on its device. Final results include the original deadline, answers, flags and calibration data. A closed app checks for expiry when reopened. |
| Bookmarks | Entries are compared by content identity and version. Deletions propagate relative to the previous merge. |
| Lab | Recorded exercises merge by ID. Unsaved inputs and in-progress traces stay on the originating device. |
| Preferences | The daily goal and exam date follow the user. Palette, display mode, motion, browser permissions and export metadata stay local. |
| Backups | Full JSON export remains format 1, schema 4. Sync credentials and the merge checkpoint are excluded. Full restore disconnects automatic sync. Settings-only restores can update the synchronized goal and date. |

## How conflicts are handled

- On the first link, the device shows both sets of counts before writing. Independent study attempts and recorded Lab exercises are kept. Matching record IDs are counted once. The initial goal of 20 questions and unset exam date are treated as defaults. Two different non-default values require a choice.
- After linking, the last successful state provides a common reference. When only one side changed a record, its change wins. A bookmark explicitly recreated during a conflict takes precedence over deletion. Two distinct Lab records with the same ID stop synchronization for investigation.
- If both devices changed the same session differently, save both recovery files before choosing a version. One preference applies to all listed conflicts. The selected version replaces the other revision of the same ID. If two different paused sessions need one resume slot, the other is closed while retaining submitted history.
- A removed cloud copy from a previously linked profile, an invalid record, an unexpected account, or an incompatible reference stops the merge. Concurrent updates are checked against the previous Firestore document timestamp and the local checkpoint. A changed copy requires a fresh comparison. A remote commit may have succeeded before a local change or network interruption. Retry sync with the latest state.
- Local lessons, practice and review must be paused for any transfer. Use one device at a time. No running session is locked remotely. If a second device starts a separate attempt it is an independent record. Keep both devices on the same version.

## Storage and network

The database upgrade adds syncLinks to IndexedDB v5. Incoming changes are applied in one local transaction, rotating the profile identifier so a stale tab cannot overwrite imported progress. The link stores the account binding and last agreed copy separately from the user's backups. Sign-out retains the local study records and the reference copy. A full restore clears the link. Local records are readable by anyone using the same browser profile.

Firebase Authentication loads on demand. Email/password sign-in uses the Web app configuration of the existing andcode-39537 Hosting origin. The SDK handles login persistence. The app passes the current user's token to the Firestore REST API and checks the owner before each request. The owner-only rule template in firestore.rules needs the personal UID in the console. Keep the hosting-only firebase.json and existing deployment secrets unchanged.

The cloud copy lives under andcodeUsers/{uid}/sync. The head and up to seven additional parts are written in one conditional commit. Each compressed chunk is at most 600,000 bytes. The raw compressed capacity is 4,800,000 bytes. The validated expanded copy must fit within the 32 MiB backup budget, including space for metadata, and at most 25,000 combined records. Known immutable content uses versioned references. Unavailable historical snapshots can travel in full. The receiver checks the digest, schema and referenced content before applying anything. Compression and checksums provide size reduction and corruption detection. No end-to-end encryption is implemented.

While sync is enabled, the open app checks on foreground return, reconnection, after saved changes and about every two minutes when visible and idle. The head contains the first payload chunk. Unchanged copies avoid duplicate writes. There is no continuous background transfer when the app is closed. Storage, reads, bandwidth and writes count against the project's usage. Current browsers with IndexedDB, Web Crypto and gzip CompressionStream and DecompressionStream are required. A secure HTTPS origin is required for the hosted app.

## Release checks

| Check | Outcome |
| --- | --- |
| Clean installation | Node 22.22.0 and npm 10.9.4 passed npm ci with engine enforcement enabled. Only the Firebase app and auth modules are direct additions. The lockfile adds six entries and preserves existing versions and integrity values. |
| Dependency audit | npm audit reported zero known vulnerabilities in the final lockfile when checked. |
| Unit and repository tests | 224 passed across 19 files, including 10 sync cases. These cover schema migration, handoff, review drafts, finalized exams, independent histories, bookmark removal, conflict recovery, concurrent edits, restore safety, account mismatch and damaged payloads. |
| Production build | TypeScript, Vite and the PWA build passed. The 47 precache entries reference 42 distinct files. All 29 bundled curriculum data files match v1.19.0 byte for byte. |
| Cross-device integration | Two checks passed with desktop Chromium, mobile WebKit and local Firebase Authentication and Firestore emulators. A lesson at section 2 resumed on the phone profile and returned to the PC at section 3. A goal changed while offline synchronized after reconnection. The phone signed out and kept its local history. The test also checked the linked screen for accessibility at 320 pixels. |
| Rule enforcement | The emulator accepted owner access. Anonymous access, another UID, collection listing, invalid updates and a stale create were rejected. The existing cloud document was unchanged. |
| Browser regression | 35 distinct Chromium checks passed across the initial run and targeted reruns. Three checks needed separate runs after timeouts in the parallel suite. The offline import check now allows the same 20 seconds for cache readiness as the other offline checks. Lesson batches 2 and 6 passed with tracing off. After narrowing the Firebase dependencies, 10 targeted checks ran on the final build, including all three retries, sign-in page accessibility, offline operation, study, review and timed rehearsal. The remaining browser checks ran before the final dependency and offline indicator adjustments. |

The first dependency trial required a newer Node version. A full SDK compatibility trial also brought in unrelated dependencies with audit findings. The shipped version uses the two required modules directly and transfers progress via authenticated Firestore REST requests. No emulator binaries, personal login, database export or private keys are included.

## Developer reproduction

Run npm ci, npm test and npm run build. Run npm run test:e2e with Chromium installed to check the production preview. The regular suite skips the two opt-in Firebase tests. They use disposable accounts on loopback, with the real rule template populated using a temporary owner UID. They do not need a Firebase login or service credentials.

For the optional checks use Bash, a compatible Java runtime, the Firebase CLI, a local Firestore emulator JAR and Playwright browsers on a development machine. Set FIREBASE_BIN to the absolute CLI path if it is outside PATH. Set FIRESTORE_EMULATOR_JAR to the absolute local JAR path. The test run used Firebase CLI 16.0.1, Java 21 and Firestore emulator 1.19.8. Leave loopback ports 4173, 8080 and 9099 free. The runner creates disposable rules, starts both emulators and cleans up when it exits.

~~~sh
bash scripts/check-sync-emulators.sh
ANDCODE_WEBKIT_PHONE=1 bash scripts/check-sync-emulators.sh
~~~

The second command uses the Playwright WebKit engine with an iPhone browser profile at a narrow viewport for the second device. Emulated sign-in uses a synthetic Hosting response and intercepted endpoints. Production project configuration, a physical iPhone, mobile background suspension, real provider quotas and a live GitHub deployment remain unverified.

[Firebase Authentication](https://firebase.google.com/docs/auth/web/password-auth) · [Firestore REST API](https://firebase.google.com/docs/firestore/use-rest-api) · [Atomic commits](https://firebase.google.com/docs/firestore/reference/rest/v1/projects.databases.documents/commit) · [Usage limits](https://firebase.google.com/docs/firestore/quotas)
