# AndCode v1.22.0 — Phase 5.4: UI/UX and Accessibility Refinement

## Scope and design
Based on the v1.21.0 Intelligent Performance Analytics source package (SHA-256: f5110610c0323cd3c8d2be00c9d7ec6321fec30740b2b1c90b38eff3e99abc17). This is a targeted refinement, not a redesign.

- Mobile navigation retains Home, Learn, Practice, Review and Exams and adds a More sheet for Lab, Progress, Settings and Device sync. The sheet uses the browser's native modal dialog behavior, keyboard focus containment, Escape dismissal and an explicit close action.
- The Home daily goal displays distinct pilot questions answered today, rather than the independent released-content count (currently zero). A progress ring conveys the same count and distinguishes unavailable history from zero progress. Independently reviewed content and pilot learning remain explicitly distinguished.
- Moving between persisted lesson sections, practice questions and exam questions focuses the relevant new heading or group and scrolls it into view. Initial loading, individual choice selection and timer updates do not trigger this effect. Practice feedback includes textual correct/incorrect labels and status announcements. No answer feedback is added to active timed exams.
- Performance analytics initially displays up to eight topics, with a control to expand or collapse the list. Subject filters remain available; changing filters restores the short view. The underlying calculations and study priorities are unchanged.
- Safe-area insets, mobile text inputs, focus scrolling, touch targets, lesson spacing and short-landscape exam behavior are refined. Pinch zoom and normal navigation gestures are not disabled. Existing palettes, desktop navigation and branding remain.

## Preservation
No change to the curriculum catalog, revisions, question identities, study/session schemas, scoring, exam timing or restrictions, sync algorithms, Firebase rules, Hosting configuration, dependencies or Firebase network operations. The full-backup producing application version is updated; backup format is unchanged. No paid service or extra Firestore query is introduced. Existing study data, analytics, conflict protection and Spark compatibility are retained.

## Validation
- TypeScript and production Vite/PWA build completed; 47 precache entries, approximately 2.45 MiB.
- 238 unit tests across 20 files passed.
- 29 existing browser regressions covering routes at 320/390/768/1440 px, palettes, offline operation, practice, review, timed exams, backups, lab, analytics and sync settings. The first run passed 28; one prior Home assertion required updating to verify the new accessible count. The updated count assertion passed its final targeted rerun, so all 29 regression cases passed across the two runs.
- Five new UI browser checks passed: mobile More navigation and focus; dynamic daily goal; lesson/practice/exam step focus; analytics topic disclosure with axe scans across Ember, Burgundy Bloom, Cherry Bloom and Blue dark; mobile WebKit iPhone 13 emulation. Palette persistence assertions were strengthened and the four-palette check passed again in the final recheck.
- Two Firebase emulator integration tests passed, covering two-device automatic checkpoint, pause on app leave, restore/reconnect, plus owner-only rules, invalid/stale commits. Desktop Chromium and emulated iPhone WebKit were used.
- Visually inspected Home at 320 px and 1440 px, More at 390 px and compact Progress at 390 px. Automated route width checks found no horizontal page overflow.

## Limitations and rollout
Automated axe checks cover tested pages/states and are not a WCAG conformance certificate or a full assistive-technology audit. Actual iPhone standalone PWA behavior, VoiceOver, hardware keyboard interaction and live production network behavior require device validation. The eight exhaustive lesson-batch browser tests were not rerun in this release; their content and the underlying study mechanics are unchanged. No production deployment was performed. Use the existing GitHub Actions deployment and retain the same Firebase account and rules. A full backup before updating is recommended.

