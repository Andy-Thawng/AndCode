# AndCode v1.27.0 — Phase 6.4 Final Bug Fixes and Release Preparation

## Verified baseline and scope

Source: v1.26.0 Real-World Learning Evaluation ZIP, SHA-256 `a1a51df2081adabeddadb71b3c0c82b706d9a345adc0fd2236f0ba15c824ce63`. No actual learner reports, production records or physical device access were available. This is a release candidate. Existing dependencies, Firebase rules, hosting, sync model and main IndexedDB study database schema are preserved.

## Fixed recovery gap

Previously the device-local feedback journal could be saved as a report but could not be recovered from it. The new **Feedback backup and recovery** section under Progress → Learning evaluation can export a dedicated versioned backup independent of the selected evaluation window, and merge notes from either that backup or the older v1.26 evaluation report. Only the feedback array is imported. Report evidence is ignored, and no study data, cloud settings, scores or credentials are imported. Existing notes are never replaced. The import validates file size (12 MiB), format version, fields, IDs and unique IDs; blocks a different record with the same ID, and enforces the existing 500-entry cap. Preview is read-only. Merge checks the entire current journal snapshot inside the write transaction, rejects stale previews, and adds only new entries atomically. A dedicated file is not encrypted or cryptographically authenticated; use trusted private copies. Import cannot reveal active timed exam drafts and the new controls are hidden during active timed exams. The journal still does not automatically synchronize or enter ordinary full study backups. No database schema change.

Additionally, completed timed result screens are keyed to session identity to avoid reusing a previous result's review filter or feedback form state if navigating between different results. The journal loading state is reset when the timed-exam gate reopens. These are defensive state-isolation fixes; no change to timer or scoring semantics.

## Targeted author content review

The deterministic v1.26 risk inventory was rerun. There are 96 objectives with a single mapped item, 247 short rationales, and 33 pronounced correct-option length cues excluded from timed practice. Those are review leads, not proof of defects. The original bank, all 181 lesson snapshots and 1,000 scored items are unchanged. Difficulty labels and question count do not establish official calibration.

Reviewed the following 16 short worked rationales against the actual frozen stem, answer key and calculation. Each now has a version-specific supplemental explanation after the answer is available; older versions and different correct-option text do not receive a mismatched explanation. The display is used for locked practice/review answers, mistakes and completed timed answer review only, not active test answer choices. The original rationale and choices remain in the saved snapshot.

| Item (exact current version) | Recomputed answer / teaching refinement |
|---|---|
| A01.06-Q01@1.0.0 | 4×3 = 12; ordered roles |
| A01.08-Q02@1.0.0 | −log₂(1/16) = 4 bits |
| A01.09-Q02@1.0.0 | 2 kHz → 0.5 ms |
| A02.04-Q03@1.0.0 | Sum of 1 through 12 = 78 |
| A03.04-Q03@1.0.0 | 4 ns + 10%×80 ns = 12 ns |
| A05.04-Q02@1.0.0 | Quotient 3, offset 132 |
| A05.04-Q03@1.0.0 | 9×1024+16 = 9232 |
| A06.02-Q05@1.0.0 | Modulo-8 wrap gives 3 |
| A15.01-Q03@1.0.0 | 0.5% of 200 hours = 1 hour |
| A19.04-Q04@1.0.0 | 2 percentage points, 25% relative decrease |
| B04.07-Q04@1.0.0 | Precision 75%, recall 60% |
| B04.07-Q05@1.0.0 | Squared distances 8,4,9; B |
| B02.10-Q05@1.1.0 | Trace 4→3→9→7 |
| B03.06-Q06@1.0.0 | Stack trace 8−3=5, ×2=10, +4=14 |
| B03.01-Q06@1.0.0 | Base 2, unwind 3+2 then 5+5 = 10 |
| B04.06-Q02@1.0.0 | UTF-8 bytes 1+2+3 = 6 |

Three short correct-option phrases also occurred literally in their stems on a broader lexical check: B01.04-Q03 (empty array), B05.02-Q01 (customer responsibilities), A06.02-Q03 (D flip-flop samples). They are simple boundary/definition/trace checks, not confirmed incorrect or ambiguous keys; their discrimination remains a review concern. No automatic changes or new timed exclusions were applied solely from this heuristic.

The A01.01 teaching companion now shows grouping from the radix point (three bits for octal; four for hex), integer left-padding, fractional right-padding, and decimal verification. These examples are not scored questions.

## Release preparation

See [RELEASE-CANDIDATE-CHECKLIST.md](RELEASE-CANDIDATE-CHECKLIST.md). The normal hosted deployment workflow is unchanged. There is no paid service or new installation required by the user. Browser emulation and Firebase emulators are not physical acceptance. No production action is performed, no official score or actual learning-efficacy claim is made, and independent syllabus/item audit remains outstanding.

## Validation results

| Check | Result |
|---|---|
| Unit tests | 269/269 passed across 24 files (7 new) |
| Desktop Chromium end-to-end | **49/49 passed** in a single full regression on the final production build; all 181 offline lessons |
| Mobile WebKit | 3 distinct scenarios passed, including final expanded offline import and responsive accessibility rerun |
| Firebase emulator | 2/2 sync/rule scenarios and 1/1 foreground recovery race passed |
| PWA upgrade (real service workers on both browser engines) | v1.26.0 → v1.27.0 and simulated next update: passed. Saved section 2 and v1.26 feedback entry retained offline. Updates gated during active study and timed exam. |
| Curriculum and learning risk inventory | Both deterministic checks passed |
| TypeScript/Vite build | Passed; 68 precache entries, 2,569.29 KiB |

All 29 curriculum chunks, authored base and revision data, study/exam schema, exam allocation, cloud wire model, sync implementation, hosting configuration and security rules are byte-identical to baseline. Dependency lock differs only in application version. Existing locked developer dependencies were reused; no fresh dependency advisory audit or installation was performed. Accessibility checks are automated, not a full manual accessibility audit. No new sync latency number or actual learner trial is claimed.

Machine-readable tests: [PHASE-6.4-RESULTS.json](PHASE-6.4-RESULTS.json).
