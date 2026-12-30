# AndCode personal learning evaluation — Phase 6.3

This protocol is for Andy's personal ITPEC FE preparation. It needs neither local development tools nor a paid service. The software records evidence and feedback; a real learning evaluation starts only when you use the app. No fabricated data, participant trial, official score, or causal effectiveness claim is included in the release.

## Before starting

1. Deploy v1.27.0 with the existing GitHub workflow and update both devices. Export a normal study backup from each device. Verify synchronization as described in the v1.25.0 physical-device checklist.
2. Open **Progress → Learning evaluation**. The default shows the last 7 Yangon study days and the preceding 7 days. You can select Subject A, Subject B, or all subjects; the 7-, 14- and 30-day windows always have equal nominal length.
3. Choose your study goals. Record a general feedback entry with the topics, study conditions and any external resources used. Keep the existing personal goal if it suits your schedule.

## Suggested 14-day self-evaluation

| Days | Study activity | Evidence to record |
|---|---|---|
| 1–7: earlier period | Study normally; use lessons, practice, and review. Aim for at least ten first-assigned independent answers, across relevant topics. | Lesson clarity, difficult material, confusing explanations, observed errors. Record practice and review separately; note external help. |
| 8–14: recent period | Target observed misses and objective coverage gaps, use guided worked examples, and practise new questions at comparable difficulty where possible. | Accuracy on first-assigned questions, repeated-item corrections/regressions, coverage, and whether recommendations helped. |
| Optional at a suitable time | Complete comparable timed formats under similar conditions (same format and subject, no external assistance or interruptions if practical). | Total raw score, unanswered, elapsed time, prior assignment, subjective realism/pacing. |

Do not start a long timed rehearsal if you do not have enough time. The existing countdown continues when switching devices; complete the test on its original device. Full-length rehearsals reuse the practice bank and do not establish official pass likelihood.

## Feedback during study

- Open **Lesson feedback** in the reader or after completion.
- Open **Question feedback** only after submitting/skipping an untimed question or after a timed exam ends. It records the exact question ID and version.
- Open **Timed rehearsal feedback** on completed results.
- Open **Add study feedback** on Learning evaluation for general observations, including whether analytics or recommendations helped.
- Select the observation type, optionally rate helpfulness from 1 (not helpful) to 5 (very helpful), and describe what happened. For possible errors, include the reasoning or expected result rather than personal information or account credentials.

Feedback entries are local to that browser's separate evaluation database. They are not synchronized or included in the normal study backup. They remain on that browser across reloads and ordinary study restores; clearing site data can remove them. The evaluation JSON is a report, not a study restore file. v1.27.0 can recover its feedback entries through a validated merge, or export a dedicated feedback backup. The normal study backup remains necessary for recovery.

## End-of-period review

On the final study day, choose that day as End date and 7 days per period, then inspect:
- First-assigned accuracy and sample sizes in both periods; difference is displayed only with at least ten answers in each. Different items, topics, difficulty and external study can confound the comparison.
- Repeated answers separately; paired changes compare the latest independent answer before the recent period to the latest during it for the same current question version. Familiarity can explain changes.
- Objective coverage and unassessed modules (not established weaknesses).
- Difficulty evidence by author-estimated label; no measured item calibration yet.
- Completed timed tests and their allocation context. Compare the same format only.
- Journal entries identifying more helpful or problematic explanations, learning workflows, and exam realism.

Use **Export evaluation JSON** on both devices. Confirm each file was saved and keep private copies. Synced study evidence may appear in both reports, so do not add their counts together; feedback is separate per browser. The export includes the selected-period summary plus all device-local journal entries. If sharing reports for the next AndCode update, avoid including private notes you do not want shared.

## Interpretation and follow-up

A personal self-evaluation is valuable for improving AndCode for your use, but is not an independent learning trial. Reading is not mastery, allocation history cannot establish true novelty, and scores on different question sets are not equated. Low counts or missing data should be recorded as insufficient evidence, never as failure. A real finding or user-reported issue can be addressed before the stable release. Keep the original feedback and exact item version for reproducibility.
