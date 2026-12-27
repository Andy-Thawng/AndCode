# AndCode v1.1.0 — Phase 3.2 Content Engine

## Implementation
- Baseline: AndCode v1.0.0 Phase 3.1 ZIP; Phase 0, 0.1, 0.2, 1 and 2 documents used as the specification.
- All 28 modules / 181 lesson entries follow Phase 0.1 IDs, titles, prerequisites (module-level), objectives and syllabus mapping. Technology 91, management 15, strategy 32, applied 43.
- Schema v1 pack: release identifier, original/reference metadata, strict typed text/list/table/code blocks, source and objective links, stable question/option IDs, correct answer and per-option rationale. Runtime parsing fails closed; CI unit tests reject invalid data.
- Browse and search by module or lesson; module overview, planned lesson placeholder, explicit pilot start, learning objectives, worked examples, guided hints/solutions, independent question preview, summaries and source links.
- Original author-checked drafts only: A01.01 Number systems, B02.01 Notation and assignment, B05.04 User roles and access management. Three guided exercises and five questions per pilot. No official past papers or textbooks reproduced.
- Preview answers and scores are intentionally ephemeral, not recorded as question activity or mastery; released counts remain zero until independent technical/content review. 178 other lesson entries are planning-only.
- The existing design tokens, palette persistence, database name/schema, profile backup format, PWA identity and Firebase Hosting config remain unchanged. No Firebase SDK, network API or paid dependency introduced. No deployment performed.

## Verification
- npm test: 18 passed (13 foundation + 5 content validation tests).
- npm run build: successful TypeScript compilation, Vite production build and Workbox generation (14 precache entries). Non-blocking Rollup dependency annotation and chunk-size warnings; main JS ~562 kB uncompressed / ~172 kB gzip. Real-network performance targets have not been benchmarked.
- Browser E2E: 9 passed using Chromium production preview. Eight primary routes at 320/390/768/1440 px, palette and preference persistence, settings backup/restore, offline shell and direct routes, search and navigation, missing/planned lesson routing, pilot hints/questions and zero progress effect.
- All three pilots: offline direct-route load, five question previews each, no page overflow at 320 px, automated axe WCAG A/AA checks passed. Home/settings automated axe checks retained for all palettes and Blue dark. Automated checks are not a comprehensive accessibility certification.
- No physical iPhone/Safari testing or live Firebase deployment performed. Existing online CI should verify the clean npm install, tests and build when pushed.

## Release boundaries
Independent subject-matter review is still required (accuracy, wording, distractors, sourcing and difficulty). Content preview is not official ITPEC material. Scored learning sessions, formal Practice, mistake tracking, SRS, labs, mock exams, full content integration and cloud synchronization are deferred. Content is bundled with the shell in this release, not independently downloadable or remotely updateable. No local installation needed for the existing GitHub Actions/Firebase workflow.
