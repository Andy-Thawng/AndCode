# AndCode v1.16.1 — Dependency and Deployment Hotfix

## Incident
GitHub Actions stopped at `npm ci` (Install dependencies), reporting HTTP 404 for object-inspect-1.16.0.tgz. Tests, production build and Firebase deployment had not run.

## Correction
- The npm registry lists object-inspect 1.14.0, but not 1.16.0. The published 1.14.0 tarball URL is https://registry.npmjs.org/object-inspect/-/object-inspect-1.14.0.tgz.
- Corrected the existing lockfile entry to 1.14.0 and its published tarball URL. Registry metadata confirms the original integrity hash matches the published 1.14.0 tarball. All six locked dependency declarations require either ^1.13.3 or ^1.13.4, so the corrected version satisfies every range.
- Kept the remaining locked dependencies and all direct dependency specifications unchanged. This is a targeted lockfile repair, not a broad dependency upgrade.
- Bumped application, package and backup-export version to 1.16.1. Added a v1.16.0 backup-restore regression test using Phase 4.10 content.
- Retained the Phase 4.10 catalog byte-for-byte, including its release identifier (andcode-1.16.0-curriculum-preview), 176 lessons and 880 questions. Database schema, application logic, Firebase Hosting configuration and deployment workflow requirements are unchanged.

## Verification
Performed in the development workspace using Node v24.24.0 and npm 11.21.3:
- Clean npm ci: PASS (413 packages installed).
- npm ls --all: PASS (no dependency-tree errors); object-inspect resolved to 1.14.0.
- npm test: PASS (15 files, 191 tests).
- npm run build: PASS (TypeScript, Vite and Workbox).
- PWA build: 40 precache entries including all 22 curriculum assets.
- Rebuilt dist is included as reference only.

Non-fatal warnings: npm emitted an environment-config warning, a glob@11.1.0 deprecation warning and an install-script advisory; Vite emitted Rollup annotation warnings in Zod. These did not prevent installation or build. No broad dependency or security audit is represented by these checks.

No live GitHub Actions run, Firebase deployment or end-to-end browser test was performed. The existing GitHub Actions workflow uses the corrected lockfile when committed.

## Installation-free deployment
Extract the archive. Replace matching source files in your existing AndCode GitHub repository, preserving paths. Keep .github/workflows/deploy.yml, the Firebase project, existing secrets and hosting settings. Do not upload dist or node_modules; GitHub Actions rebuilds the production output. Commit to main and verify the install, tests, build and deploy steps in Actions.

If the old PWA remains open, finish any active timed exam or pause untimed sessions before accepting the update. Check Settings > About AndCode for version 1.16.1. Export a full backup before updating if possible. No new software installation or paid service is required.
