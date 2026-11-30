# Deletion-only production release — 30 November 2026

User authorized pushing and deploying deletion changes only; Services/Mobility dashboard redesigns are excluded.

## Shipped code
| App | Source checkpoint |
|---|---|
| Backend | 6f481f3 |
| Auto Hub | 370052d |
| Services | 791f154 |
| Mobility | 1665cfb |

Services/Mobility release commits were created from the previously pushed 686989c/ccca534 checkpoints in separate codex/listing-deletion-only checkouts. Their staff component changes only the deletion import, adds a card action, and removes the detail action's publication/status visibility restriction. Existing layout, styles, routes, navigation, authentication and ride coordination are unchanged. Git ancestry checks reject the redesign shell commits; artifact scans reject the redesign overview text. Original redesign commits remain local on the original codex/unified-live-submissions checkouts. Do not push those original Services/Mobility branch heads as part of this release.

All four deletion-only source commits are pushed to origin/codex/unified-live-submissions. Backend was promoted first, then Auto Hub, Services and Mobility. Shared UI is 0.9.4. No migration, DNS, hosting-provider or account changes.

## Verification
- Existing deletion implementation: 177 backend unit tests and 14 disposable PostgreSQL integration tests passed; legacy endpoint remains restricted.
- Deletion-only old-dashboard checkouts: Services 8 focused tests; Mobility 7 focused tests; both typechecks/lint passed after the normal build generated the ignored TanStack route tree. No generated route file was edited manually.
- All three isolated frontend node-server builds passed. Public output was scanned for private keys and excluded redesign text; remote served deletion-control JS matches the built artifact bytes.
- Target-host backend Prisma client generation, TypeScript build and Sharp smoke conversion passed. Existing IMAGE_PROCESSING_ENABLED=true was verified on the live API worker.
- Live health, readiness and catalogue return 200. The new deletion endpoint returns 401 without authentication. All three home and staff pages return 200. Hosted markers identify staff-listing-delete-only with dashboardRedesign=false.
- No real listing, payment, enquiry, ride, account or storage object was deleted during release checks. A real signed-in staff deletion was not exercised; destructive behaviour was verified in disposable local PostgreSQL.

## Backups and rollback
Verified public database dump: .grandline-implementation-buffer/backups/image-release-2026-11-30T20-34-05-793Z/database-public.dump (246396 bytes; SHA-256 5e1eed83bbbbdc0f6423407a8fbde47943ada75b6c1387e51035dda647f0915b; 469 index entries; payload read verified). This path is private operational material, not committed data.

Server application backups: /home/granqwip/grandline-backups/image-20261130T203508Z. Backend rollback: /home/granqwip/grandline-apps/backend.rollback-delete-20261130T204451Z. Frontend rollback directories use .rollback-delete-20261130T204555Z. Existing startup files and environment were preserved. Reload only the account's verified application workers after restoring an artifact. Do not restore data or change flags as part of a code-only rollback. Deleted records require an authorized backup restore, not merely a code rollback.

Operational helpers, build logs, hashes, hosted verification and public screenshots are under the workspace's private .grandline-implementation-buffer/delete-only directory. No credentials or customer backup data are committed.
