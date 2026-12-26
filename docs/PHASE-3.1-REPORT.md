# Phase 3.1 — Foundation implementation & QA
**AndCode v1.0.0 | 27 December 2026 | Engineering foundation, not MVP release**

## Deliverables
- React/TypeScript/Vite project, dependency lockfile, Tailwind import and semantic styles.
- Original brand, app icons, sidebar at >=1024 CSS px and five-tab mobile/tablet layout; 8 routes including Settings, Progress and Lab.
- Blue, exact Andō Ember / Burgundy Bloom / Cherry Bloom tokens with fixed appearance behavior.
- Home: genuine empty baseline with goal, 0 due, 0 independent answers; planning metadata displayed as planned.
- Learn: track-level A/B filtering and search. No full module/lesson catalog yet.
- Practice/Review/Exams/Lab/Progress: informative empty/planned states, verified exam profile as planned metadata, official archive link-only.
- IndexedDB v1 / Dexie and Zod, validated preferences, revisions, loading/error/retry, local data estimate/persistence prompt, settings-only checksum backup/preview/confirm.
- Workbox precached shell and prompt-based service-worker update, manifest/icons, install status, offline/online state and Firebase Hosting root configuration. No deployed backend.

## Traceability (partial Phase 1 coverage, not full AC certification)
| Phase 1 areas | Foundation status |
|---|---|
| FR-01, 02, 26–28 | Home, planned counts, track filters and Progress empty state; no released learning metrics, full catalog/search or resume engine |
| FR-29 | Functional goal, exam date, palette and accessibility preferences stored locally |
| FR-30 | Preferences persisted; study sessions deferred |
| FR-31 | Foundation settings-only backup, size/schema/checksum validation, preview/cancel/explicit restore, stale revision rejection; full history backup deferred |
| FR-37 | Static installable shell, genuine offline control check, manifest, icons; physical iPhone test pending |
| FR-03–25, 32–36, 38–39 | Learning engines, full database domain, reset/sync/content validation and advanced metrics not yet implemented |
| NFR-01 | No horizontal page overflow at 320/390/768/1440 on all eight routes in headless Chromium |
| NFR-02 | Axe smoke scans of Home/Settings on default Blue, imported presets, Blue dark; no reported violations for scanned WCAG 2 A/AA + 2.1 A/AA tags. Not complete manual accessibility validation or WCAG 2.2 certification. |
| NFR-04–07, 10–12 | Settings-only reliability, offline reload, no backend, versioned storage, no user-facing arbitrary execution; full learning correctness and upgrade tests pending |
| NFR-03, 09, 13–14 | Performance benchmark, independent content review, user testing and scale tests deferred |

## Executed regression tests
Environment: Node v24.24.0, npm 11.21.3, production Vite build, headless Chromium 158.0.8127.0, isolated local preview, simulated network loss. Browser was obtained through an npm-packaged headless Chromium because the standard Playwright download endpoint was blocked and system Chromium wrapper lacked executable; no runtime browser package included in AndCode.

| Test | Observed |
|---|---|
| TypeScript + production build | PASS; Vite transformed 1703 modules, generated manifest, SW and assets; Workbox precache 14 entries ~512 KiB |
| Vitest | 13/13 pass, initialization, persisted settings, concurrent patch updates, failed validation/corrupted profile, backup integrity/restore, stale preview, fixed appearance, date/plan rules |
| All routes at 4 widths | PASS (32 route-width checks, no horizontal overflow, no page exceptions) |
| Theme/settings persistence | PASS; Andō hero-progress exact values, fixed appearance, Blue dark, goal persistence/reload |
| Offline reload + local save | PASS; service-worker controlled, offline deep-route reload, setting edit and Home refresh |
| Mobile navigation/filter | PASS; subject selection, empty search, back navigation |
| Settings export/restore | PASS; actual browser download, preview, cancel, apply |
| Axe Home and Settings | PASS; Blue default at desktop |
| Axe all imported palettes and Blue dark | PASS; mobile Home and Settings |
| Visual inspection | Desktop Blue and mobile Burgundy Bloom inspected from rendered browser screenshots; no screenshot delivered as an artifact |

Initial browser run detected an accessible brand label mismatch, ambiguous appearance selector name, and test assertion sensitivity to CSS hex case. Corrected brand accessible name, added explicit appearance label and normalized hex comparisons. Final rerun 7/7 E2E pass. Unit and browser tests included in release. Minor Rollup warnings on dependency PURE comment placement during build and npm dependency deprecation notice; no build errors. Dependency security audit, lint regime and React Testing Library component suite were not completed in this milestone.

## Open gates / decisions
- Physical iPhone Safari / install, Lenovo Chrome or Edge desktop experience, manual keyboard/VoiceOver, 200% zoom/reflow, and measured 4G performance still require testing.
- No actual authored or official content shipped; all three drafts require independent review. Phase 3.2 content model and validation are next.
- No learning attempts, session checkpoint, timer, mastery, real review, sync or full study backup. The v1 database is deliberately limited to settings.
- SW update prompt is implemented; multi-version upgrade/migration and future safe-session behavior need later testing.
- Firebase configuration supplied without project selection, no cloud deployment, no recurring service enabled. Separate project must be created by owner.
- Icon and specific UI composition chosen as original AndCode visual identity; four planned themes, original app layout, no Andō code copied except user-requested palette values.
- Browser-managed persistence can still be lost. Make backups; no sensitive credentials or encryption claims.
