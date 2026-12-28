# AndCode v1.10.0 — Phase 4.4
Curriculum expansion and content engine optimization · Original authored previews

## Content engine architecture

The exact v1.9.0 package was the base. Its monolithic main JS asset was 933.94 kB minified (266.71 kB gzip). The existing repository serves all lessons, questions, review, historical snapshots and filters synchronously. Rather than risk breaking that contract or offline access, this release implements independently cacheable static curriculum packs.

- Single authoring source: src/content/catalog.json, retained as canonical data for review and version control. scripts/prepare-content.mjs partitions metadata and stable eight-lesson shards. npm predev, pretest and prebuild regenerate them; stale shard files are cleaned up and oversized individual source shards (350,000 bytes) fail the build.
- Vite uses separate Rollup chunks for metadata, each content shard, React/router, validation and database dependencies. The full catalog is assembled in canonical release order and validated with the existing schema. The generated files are excluded from the source archive and Git; source changes append stable lesson/question IDs without manual shard editing. All runtime assets are included in the production build.
- Module, planned-topic, authored-lesson and question-candidate indexes are built once. Practice filters choose the narrowest indexed subset then apply all original constraints; the original result order, intersections and empty-result semantics remain unchanged.
- Workbox precaches all runtime chunks for offline use. The main app asset is now 161.89 kB minified (44.49 kB gzip) with 56 lessons; largest asset is the 233.97 kB framework file, largest curriculum shard 71.31 kB. Vite's previous >500 kB chunk warning is gone; ordinary existing dependency annotation warnings remain. Seven content shards plus metadata, 25 precache entries (1112.60 KiB total). All four complete earlier shards had byte-identical production filenames and SHA256 hashes before and after expansion.
- This is **static partitioning** (eager assembly), not per-lesson lazy loading. First-time load still fetches the available bank; total precache size has increased with content. No physical-device loading-speed benchmark was conducted. Workbox can reuse unchanged content-addressed assets in later updates. Per-lesson lazy fetching may be considered separately if needed.
- No new dependencies, services, account requirements, storage schema or backup formats. Existing versioned local snapshots, preferences, theme, navigation and Firebase config preserved. The safe 100-question session limit remains, with module/difficulty filters for both large subject pools.

## New original authored lesson inventory

| ID | Topic | Items |
|---|---|---:|
| A01.04 | Arithmetic and bit shifts | 5 |
| A01.07 | Statistics and numerical methods | 5 |
| A02.04 | Complexity and scalability | 5 |
| A03.02 | CPU performance | 5 |
| A04.03 | Redundancy and RAID | 5 |
| A05.02 | Processes, threads and scheduling | 5 |
| A06.01 | Logic gates and circuits | 5 |
| A09.04 | Normalization | 5 |
| A09.07 | SQL joins and subqueries | 5 |
| A10.08 | Transport protocols | 5 |
| A11.05 | Cryptography fundamentals | 5 |
| A14.05 | Cost and earned value | 5 |
| A21.01 | Enterprise systems | 5 |
| B02.02 | Arithmetic and precedence | 5 |
| B02.08 | Procedures and functions | 5 |
| B03.01 | Recursion and call stacks | 5 |
| B03.07 | Queues and priority queues | 5 |
| B03.09 | Tree representations and traversal | 5 |
| B04.04 | Data summarization | 5 |
| B05.07 | Secure information transfer | 5 |

| Track | Planned lessons | Before | Now | Remaining |
|---|---:|---:|---:|---:|
| Technology | 91 | 17 | 28 | 63 |
| Management | 15 | 2 | 3 | 12 |
| Strategy | 32 | 3 | 4 | 28 |
| Applied | 43 | 14 | 21 | 22 |
| Total | 181 | 36 | 56 | 125 |

Subject A: 35 lessons / 175 questions; Subject B: 21 lessons / 105 questions.
Authoring progress 56/181 = 30.94%, 280/1000 = 28%; 720 target items remain. 20 new lessons and 100 new questions. All previous 36 and 180 exactly preserved as structured catalog data. Independently reviewed/released counts remain zero. As the lesson schema currently supports exactly five items per lesson, the full bank target of 1,000 will eventually need at least 95 supplemental items beyond 181×5.

## Content design and reference checks

Each lesson has three objectives, four instructional sections (concepts, two worked examples and common mistakes), a guided exercise with two progressive hints and solution, a summary and five questions (one foundation, three intermediate, one intermediate/stretch). Each choice has a specific explanation; question rationale explains the right answer without letter references so shuffled options are safe. All questions and examples are authored, not copied from exams or inaccessible textbooks. ITPEC outline and IPA syllabus mapping remain references. Existing public supplementary sources plus S27–S33 cover TCP/UDP, NIST cryptographic terms, IBM RAID overview, PMI earned value, enterprise systems, IETF TLS and PostgreSQL joins. Explicit assumptions include bit width, precedence and pass-by-value, population variance, monotone interval halving, tightest listed complexity, ideal pipeline, equal-disk RAID, scheduling/no overhead, declared dependencies, SQL NULL behavior, trusted encryption keys, numerical EVM units, and tree/queue rules.

## Deployment

Continue the usual GitHub Actions deployment. Intermediate releases may be skipped. Upload the cumulative archive's source files maintaining paths, **including new scripts/prepare-content.mjs** and updated package files. Do not upload node_modules, credentials, generated content files or dist (CI rebuilds it). Keep existing .github workflow and secrets. Back up study data before updating; do not clear browser storage. Confirm About shows 1.10.0 after the service worker update.

## QA

- 107/107 automated tests passed across nine test files, including exact previous-lesson preservation, exact shard reconstruction, index/filter equivalence, deterministic answer checks, numeric/algorithm recalculations, practice/review, exams, labs and full backup compatibility.
- A clean source-only copy with the generated folder and dist omitted regenerated all seven packs, passed the same 107 tests and built a matching production app. This verifies the new preparation hooks work without checked-in generated files.
- The first Chromium pass revealed that a disabled answer fieldset blocked keyboard focus on a scrollable code block. Practice and timed-test answer controls are now disabled individually, preserving keyboard access to the question stem. A specific regression test guards that behavior.
- Production build succeeded; every curriculum chunk appears in the service-worker precache list, and four complete prior content packs have matching hashes. No production Firebase upload, live account test, physical iPhone/Android test or speed benchmark was performed.
- Final Chromium/Playwright run: 24/24 end-to-end tests passed (3.1 minutes), including axe checks on tested views/palettes, storage/backup, responsive navigation, offline labs and timed tests, the three original lesson flows and all 53 expansion lessons offline at 320 px, and the new submitted-code-question accessibility regression. Automated checks are not a claim of comprehensive accessibility conformance or independent pedagogical review.
