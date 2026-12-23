# Mobility staff dashboard release — 23 December 2026

The user authorized pushing and deploying the locally implemented Services and Mobility staff dashboard redesigns. Both are live on Namecheap. Mobility: https://mobility.grandlineautomw.com/staff . Services: https://services.grandlineautomw.com/staff . Sign-in and existing staff authorization remain required. Existing Mobility ride coordination remains available at /staff-rides.

Mobility repository and release checkpoint: `39d763ceb468b947636d902468556621352c7bc3`, branch `codex/unified-live-submissions`. Existing deletion-only remote history was merged without a force push. Application source, dependencies and lockfile are identical to the tested build checkpoint `6ac06976cc0e833a856fb243bbbdda60d02f5868`; merge changes retain release documentation and adapt deletion tests to the redesigned navigation.

## Verification

- Clean final Mobility suite: 103 tests in 26 files passed. Services: 98 tests in 22 files passed. Earlier runs interrupted by machine suspension/worker startup timeouts were superseded by clean one-worker runs.
- Both typechecks, lint checks and configured Node production builds passed. Public artifacts passed private-configuration scanning.
- Both local builds passed 15 HTTP route checks. After deployment, 15 live routes passed: homepages, public catalogues, listing forms, staff entry/provider URLs, robots and sitemaps, plus Mobility ride coordination.
- All live JavaScript/CSS assets were byte-identical to the tested builds: Mobility 65, Services 47. Anonymous staff routes did not render the protected staff rail.
- Previous responsive fixture evidence remains in DASHBOARD_VERIFICATION.md. This release did not perform authenticated production mutations or create listings. Signed-in production interactions were not re-tested.

## Deployment and rollback

Current private live configuration and Passenger bridge were preserved. Uploaded archives were SHA-256 checked before staged replacement. Mobility artifact SHA-256: `01751784de3a80c178044235b145438fc795cd76d9d0685cf33276be9dfc46f8`.

Mobility rollback: `/home/granqwip/grandline-apps/mobility.rollback-dashboard-redesign-20261223T061449Z`.
Services rollback: `/home/granqwip/grandline-apps/services.rollback-dashboard-redesign-20261223T033822Z`.

Private operational evidence: workspace `.grandline-implementation-buffer/dashboard-release-20261223/`, including deployment manifests, logs and live-verification.json. No backend, database, DNS or Auto Hub deployment was performed. Existing local deployment notes, build-helper modifications and deploy/ directories were preserved; autostash backups from history reconciliation remain available.
