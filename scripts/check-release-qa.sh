#!/usr/bin/env bash
# Optional developer/CI convenience command. No deployment, no production data.
# Run after dependencies and Playwright Chromium are available. To include the
# iPhone WebKit emulation cases, set ANDCODE_WEBKIT_PHONE=1 and install WebKit.
# Firebase tests intentionally require separate disposable Auth/Firestore emulators.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run audit:curriculum -- --check
node scripts/audit-learning-evaluation.mjs --check
npm test
npm run build
suites=(tests/ui.spec.ts tests/analytics.spec.ts tests/ux.spec.ts tests/performance.spec.ts tests/releaseQA.spec.ts tests/evaluation.spec.ts tests/productionUI.spec.ts)
# WebKit is run separately to avoid concurrent engine/process contention.
npm run test:e2e -- "${suites[@]}" --grep-invert 'mobile WebKit' --fully-parallel --workers="${ANDCODE_QA_WORKERS:-2}" --trace off --output test-results-qa-chromium
if [[ "${ANDCODE_WEBKIT_PHONE:-0}" == 1 ]]; then
 ANDCODE_TEST_PORT="${ANDCODE_WEBKIT_NAV_PORT:-4197}" npm run test:e2e -- tests/ux.spec.ts --grep 'mobile WebKit' --workers=1 --trace off --output test-results-qa-webkit-navigation
 ANDCODE_TEST_PORT="${ANDCODE_WEBKIT_EXAM_PORT:-4198}" npm run test:e2e -- tests/releaseQA.spec.ts --grep 'mobile WebKit' --workers=1 --trace off --output test-results-qa-webkit-exams
 ANDCODE_TEST_PORT="${ANDCODE_WEBKIT_EVAL_PORT:-4199}" npm run test:e2e -- tests/evaluation.spec.ts --grep 'mobile WebKit' --workers=1 --trace off --output test-results-qa-webkit-evaluation
else
 echo "Mobile WebKit checks not run: set ANDCODE_WEBKIT_PHONE=1 with WebKit installed."
fi
