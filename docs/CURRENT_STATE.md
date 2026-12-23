# Current state - November 20, 2026

Objective: staff photo removal, safe permanent deletion of incomplete listings, and admin-managed hero/category images across Grandline.

Implemented: Auto photo removal opens a reason-and-preview confirmation dialog and refreshes the listing version after each change. Shared UI 0.8.0 provides Site images and typed-confirmation deletion controls. Each frontend commits the same versioned archive. Public heroes use independent page placements. Auto's six vehicle categories use configured images independently of inventory. Services has homepage, shops and providers heroes. Mobility has homepage and six browsing heroes. Missing or failed images fall back to the solid background.

APIs: GET /api/v1/site-images/:app; staff-only PUT/DELETE /api/v1/staff/site-images/:app/:slot with If-Match; DELETE /api/v1/staff/incomplete-listings/:kind/:id with reference and reason. Backend migration 20261120120000_managed_images_and_deletion preserves the existing Auto homepage hero and synchronizes the legacy endpoint. Incomplete deletion blocks publication, payment, dispatch and shared-media dependencies. It retains business/account records and an immutable deletion snapshot. Exclusive media cleanup is queued transactionally and retried by the server.

Working set: Auto staff photo/workspace components and homepage; packages/ui image/deletion/upload exports and vendor archives; Services/Mobility staff-applications, marketplace-hero and public hero call sites. Backend owning modules are media and staff-submissions, with a small audit projection addition in staff-operations.

Verification: backend unit suite 166 cases passes. New PostgreSQL scenarios cover staff/guest permissions, concurrent deletion/replay, immutable audit, published/payment restrictions, four product kinds, consecutive photo removal/stale versions and independent/legacy image saves. Local browser fixtures exercise mobile/desktop photo removal, required reason, typed deletion and image placement selection. Production verification must use the deployed commit and an authenticated staff session. Do not infer signed-in acceptance from public HTTP checks.

Release order: backend migration and runtime before dependent frontends. Existing genuine records and payment proofs must stay out of test fixtures, logs and Git. The earlier test Mercedes cleanup remains unverified and is outside this release.

Branch: codex/unified-live-submissions. Checkpoint commit: Git HEAD.


## Image pipeline - local implementation, 30 November 2026

Shared UI 0.9.2 adds bounded worker preparation, sequential uploads, truthful progress, cancellation and retry controls. Backend processing remains opt-in and defaults off. No production deployment, schema, hosting or historical-media changes were made. See the image-pipeline handover and Auto Hub docs/image-upload-results.md for tests, measurements, migration order and release gates. Existing Namecheap deployment work remains separate.


## Production release - 30 November 2026

The authorized image-pipeline release is deployed on Namecheap for the API, Auto Hub, Services and Mobility. Both additive migrations are applied; IMAGE_PROCESSING_ENABLED is true on the active API worker. Supabase database/storage remain in place. Target-host Sharp conversion, a private signed upload/processing/read/cleanup test, public API checks and six desktop/mobile public-form browser checks passed. No historical media migration or database reset ran. See sibling backend docs/IMAGE_PIPELINE_RELEASE_2026-11-30.md for backup, rollback, verification limits and the active flag configuration.


## Upload session renewal - 30 November 2026

Corrected a frozen Clerk-token bug: upload actions had captured one JWT before preparation/transfer and reused it after expiry. Shared UI 0.9.3 now obtains a current token immediately before every protected upload API request and retries one 401 with skipCache=true. Owner vehicle/part batches, Services/Mobility save flows, staff photo controls and site-image controls use token providers. Supabase signed uploads still receive no Clerk token. Permanent 401/403 failures retain authorization; completed attachments are preserved. See Auto Hub docs/UPLOAD_SESSION_FIX.md for verification and release details.


## Staff dashboard redesign — 30 November 2026

Objective: frontend-only Mobility staff redesign using Auto Hub's authenticated shell reference. Complete locally on codex/unified-live-submissions; code checkpoint c7c712d. Overview, bounded enquiries, provider review/details and Settings are separated with validated URL state. Mobility also preserves /staff-rides and all existing coordination actions. No backend, production data, identity, hosting, push or deployment changes.

Verification: full suites Services 88/88 and Mobility 93/93; focused workflows, typechecks/lint and Node-preset builds pass. Synthetic local desktop/mobile screenshots and navigation checks are recorded in docs/DASHBOARD_VERIFICATION.md and docs/dashboard-screenshots/README.md. Authenticated Auto Hub screenshots and real signed-in staff mutation checks remain unverified. Unsupported backend features are omitted rather than simulated.

Working set: staff-applications, staff-shell, staff-navigation, staff-inbox, staff-search, existing notification operations; Mobility staff-rides and compatible route. Existing authentication gains only a scoped cache identifier. Preserve the unrelated deployment changes already present. Next action: review local screenshots/commits; request separate authorization before any push or deployment.


## All-status staff deletion — 30 November 2026

Implemented locally: Delete listing is visible on staff cards and details in every status, including approved/published and archived/delisted. Shared UI 0.9.4 adds explicit linked-activity confirmation, exact reference and reason; it uses the new staff-only /api/v1/staff/listings/:kind/:id endpoint. The legacy incomplete route remains restricted. Accounts, shared business profiles/billing and permanent staff audit are retained. See docs/LISTING_DELETION.md for transaction scope, tests and release order. Backend must deploy first after separate authorization; nothing was pushed, deployed or deleted in production. Preserve the unrelated deployment work.


## Deletion-only release — 30 November 2026

User authorized pushing/deploying only listing deletion. Production now uses shared UI 0.9.4 and the all-status staff deletion endpoint. Services/Mobility old dashboards are retained: redesigned shells/routes/styles were excluded through separate baseline release checkouts. Source checkpoints, backup/rollback and verification are in docs/LISTING_DELETION_RELEASE_2026-11-30.md. No production records were deleted during checks. Original dashboard overhaul commits remain local and must not be pushed as part of this release.
