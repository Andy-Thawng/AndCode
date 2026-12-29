# AndCode v1.17.0 — Phase 4.11
Curriculum completion · Author-checked previews

## Release scope

Exact base: AndCode v1.16.2 — Dependency Security and Maintenance Update (SHA-256 6d7f8b147820ffe8ec9f3b5ee82fcf90cae5580d0bbb191d0b4ce975ff09fbd7). This release completes the internal authoring targets while keeping the v1.16.2 dependency tree and existing features.

| Track | Planned lessons | v1.16.2 | v1.17.0 | Remaining |
|---|---:|---:|---:|---:|
| Technology | 91 | 91 | 91 | 0 |
| Management | 15 | 15 | 15 | 0 |
| Strategy | 32 | 27 | 32 | 0 |
| Applied (Subject B) | 43 | 43 | 43 | 0 |
| Total | 181 | 176 | 181 | 0 |

| Question bank | v1.16.2 | New core | Supplemental | v1.17.0 |
|---|---:|---:|---:|---:|
| Subject A | 665 | 25 | 60 | 750 |
| Subject B | 215 | 0 | 35 | 250 |
| Total | 880 | 25 | 95 | 1,000 |

All 28 modules and all 181 planned topic IDs now have an original author-checked lesson. 905 core embedded questions (five per lesson) and 95 supplemental questions make up the 1,000-question bank; no official or copied questions are included. The allocation of supplemental items is an authoring choice to achieve a 75/25 A/B split and broad practice across all 28 modules, not a verified official exam-weight distribution. Independently reviewed/released lessons and questions remain zero. This milestone is 100% completion of the internal content-count plan only.

## Five new lesson records

| ID | Topic | Core items |
|---|---|---:|
| A22.04 | Business data analysis | 5 |
| A22.07 | Financial evaluation | 5 |
| A23.02 | Privacy and security obligations | 5 |
| A23.03 | Employment, transactions and contracts | 5 |
| A23.05 | Standards and compliance | 5 |

Each lesson includes three objectives, concept blocks, two worked examples, common mistakes, a guided exercise with two hints and worked solution, and five original four-option questions. The 95 supplemental questions map to existing objectives across all 28 modules, with original scenario and code-trace tasks (some arithmetic practice naturally revisits an existing concept). All 120 new items have four choices, a keyed answer and option-specific explanations. Correct stored positions are balanced across A/B/C/D at 30 each; the runtime still shuffles choices. Originals are author-checked, not externally validated. New difficulty allocation: 10 foundation, 95 intermediate, and 15 intermediate/stretch. These labels are author judgments, not empirically calibrated.

References consulted for the new finance, privacy, employment, electronic transaction, and standards content: OpenStax financial and capital-budgeting teaching material, OECD Privacy Guidelines, ILO employment relationship overview, UNCITRAL Model Law on Electronic Commerce, ISO conformity assessment, IEC standards and ITU-T recommendations (S89–S97; URLs and provenance in catalog). Prior foundational references are reused for mapped supplemental topics. Explanations are original; no official exam question text, proprietary standard clauses or copied textbook passages were used. Financial examples are simplified hypothetical corporate computations, not investment advice. Legal affairs lessons are jurisdiction-neutral educational concepts; actual rights, obligations, consent grounds and contractual consequences depend on applicable rules and facts.

## Backward compatibility and supplemental practice integration

The 176 original lesson records and 880 associated questions are unchanged as structured snapshots. All 181 plan entries and all prior source records are unchanged. New lesson objects append in the existing stable order; supplemental items use unique Q06 question IDs with valid lesson/objective/source references instead of modifying original five-question snapshots. This preserves the strict, frozen five-question lesson schema and version identity relied on by stored study sessions and backups.

The catalog now includes a separate supplementalQuestions array, defaulting to empty for the old catalog structure. Validation checks the combined ID set and supplemental ownership, objectives, sources, options, correct answer and ID namespace. Build preparation emits 23 lesson packs (22 full packs remain byte-identical to v1.16.2, plus five lessons in pack 23) and four supplemental packs bounded to 25 questions each. All content is eagerly indexed and precached, not lazy-loaded. Repository question queries, practice counts and filters, review queues, timed pilot tests, bookmark scopes, per-lesson progress coverage, and backup version validation consume the combined pool. Previous question IDs and lesson versions are unchanged; bookmarks for a lesson include its new supplemental practice question where applicable. Progress coverage counts installed question versions. Existing session snapshots are not rewritten. The local schema remains 4 and backup format remains 1. A v1.16.2 backup-restore test has been added, together with supplemental practice, answer, bookmark and restore regressions.

Settings and exported backup appVersion report 1.17.0; contentRelease becomes andcode-1.17.0-curriculum-preview. All actual locked dependencies and the security override are unchanged; only root package version metadata changes. Firebase configuration and hosting routes are byte-identical.

## Verification

- Node 24.24.0 / npm 11.21.3 fresh online npm ci using an empty npm cache: passed (395 packages installed). npm audit reports 0 known vulnerabilities at verification time. This is not a comprehensive security guarantee.
- Full unit/integration suite: 201/201 passed in 16 test files. Old snapshot fixtures remain checked, assertions reflect the completed cumulative counts, and the new checks verify 120 keyed answers, recalculate representative numerical/trace answers, validate all 1,000 unique questions and their filters and confirm backup and local study-data behavior.
- TypeScript/Vite/Workbox production build passed; 45 precache entries (40 unique URLs) include 23 lesson packs, four supplemental packs and metadata. All precache URLs resolve to existing packaged files. The 22 old lesson pack files retain their exact names and bytes. Build precache size is 2173.86 KiB (was 2033.65 KiB). No physical-device load-speed benchmark is claimed.
- Repeat CI-style verification with Node 22.22.0 and npm 10.9.4 passed fresh install, all 201 unit tests and production build. The 42 output files are byte-identical to the Node 24 build.
- The npm 11 environment/proxy, esbuild install-script and Zod Rollup pure-annotation warnings, and Node 22 experimental proxy message, are non-fatal and unchanged from v1.16.2.

## Browser verification

- Full Playwright Chromium suite: 32/32 passed, including all 178 expansion lesson guided workflows offline at phone width, the original lesson flows, responsive accessibility checks, timed tests, backups, multi-tab state, and study labs.
- The dedicated supplemental-bank test confirmed six questions in a mapped lesson, offline answers, coverage of 6/6, and access through bookmarked review.
- These checks use a headless Chromium browser and emulated screen sizes, not a physical iPhone, Android device, or Safari. No live Firebase deployment or GitHub Actions run was performed; the existing Firebase hosting configuration was preserved.

## Deployment and next steps

1. Export a full backup from the installed app and finish or pause active study sessions.
2. Extract this source package into the existing repository, preserving its GitHub workflow and deployment secrets. Do not upload dependencies or the generated dist directory as source; dist is included as a verified build reference.
3. Commit and push using the existing deployment workflow. Once the deployment succeeds, reload the app and accept the PWA update if offered. Confirm version 1.17.0 in Settings.
4. Verify that existing progress is intact and that the new lessons and extra practice questions open on your actual devices.

The next quality milestone should independently validate the curriculum, answer keys, explanations, accessibility and exam blueprint mapping, then evaluate with learners. All new content is author-checked only; the internal completion targets do not establish official exam completeness or verified difficulty. Official-length mocks remain gated until the content review/release requirements are met.
