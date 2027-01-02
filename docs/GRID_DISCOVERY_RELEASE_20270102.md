# Services and Mobility grid and discovery release — 2 January 2027

Deployed to the Namecheap Passenger backend, Services and Mobility together. Production database migration `20270102090000_business_discovery_and_deletion` is applied. No production business was deleted, no photo file was deleted and no test inventory was created in production.

## Shipped source

- Services `55be6dce84b05008e227a20bbb8dc51b1437f6bf`.
- Mobility `ef9ba399c8940a4eec25431eacfd7590d7b22047`.
- Backend `ead60abf6aa3e7d6b600db04b79e7819da4643c9`.
- Shared UI `0.11.3`, source `a0ebe27` in Auto Hub. The Auto Hub application was not redeployed.

Staff collection records use responsive cards. Businesses open `/staff/businesses/:id`, with Profile, Catalogue/Fleet, Enquiries, Billing and History tabs. Listings, enquiries and ride records have dedicated routes. Profile navigation guards unsaved edits. Listings default to all statuses. Audit and directory filters persist in URLs and clear pagination when changed. Business metadata remains separate from item inventory; Services discovery is synchronized on profile edits and publication. Mobility business service types and actual fleet categories have separate filters. Initial Mobility description/types are retained, and unambiguous legacy values were recovered without overwriting explicit edits. Kabaza is present in audit filtering.

Both applications expose 18 individual managed category-image slots. Services homepage categories browse businesses; Mobility vehicle categories browse the relevant fleet. Public storefront, existing provider, shop and vehicle URLs remain available.

Business deletion requires staff authorization, current version, exact business reference and a reason. Preview and execution block protected enquiry, payment/agreement, ride/approval, Auto Hub inventory and ownership-history links. Durable deletion receipts retain previous business/listing history. Physical photo keys are retained in a private table and excluded from cleanup. No owner/account reassignment or admin creation flow was added.

## Focused evidence

- Backend and frontend typechecks passed; changed frontend files passed ESLint and both design-policy checks passed.
- Both production frontend builds passed with a public-artifact secret/preview-marker scan. Backend generated Prisma and built on the actual server runtime.
- One focused PostgreSQL regression passed for edited categories/location, staff authorization, stale versions, exact-reference checks, enquiry blockers, audit receipts and photo-key retention. One focused storage configuration check passed. No broad automated suite was run.
- Local signed-in fixture review captured card grids at 390, 768 and 1440 widths without horizontal overflow; dedicated business switching showed exactly one profile editor, listing default was All, deletion dialogs loaded and category selectors exposed 18 slots each. A real local fixture business photo was uploaded and its preview loaded in the staff editor. Initial private preview harness role differences produced hydration warnings; these are recorded in the private evidence and are not represented as a clean production signed-in review.
- Live public checks: 23 page/contact/sitemap checks passed; public discovery is 200 and private endpoints remain 401. Both new public category grids are rendered.
- Live Vitsante matches its business categories and explicitly has zero structured catalogue items. Premier also matches oils/spare parts with zero structured items. Fosters Delivery has a nonempty supplied business description, `bike-operator` service type and one actual motorcycle listing. Hire, Kabaza and taxi inventory were not invented.
- Real production owner/staff sessions were not used to edit data or execute deletion. The owner can review the deployed signed-in screens without affecting these checks.

## Backups and rollback

Application archives: `/home/granqwip/grandline-backups/grid-discovery-20270102T142923Z/{backend,services,mobility}.tar.gz`.

Database custom-format dump is stored privately in the local implementation buffer under `grid-discovery-release-20270102/database-before.dump`; restore index verified, 592470 bytes, SHA-256 `f35263500f4c1de04141e5dd16249cd87759938768a9660c68f4eead23e4ed41`. Credentials are not included in this document.

Immediate prior application directories:

- `/home/granqwip/grandline-apps/backend.rollback-grid-discovery-20270102T144249Z`
- `/home/granqwip/grandline-apps/services.rollback-grid-discovery-20270102T144414Z`
- `/home/granqwip/grandline-apps/mobility.rollback-grid-discovery-20270102T144414Z`

An application rollback can atomically restore its prior directory and touch `tmp/restart.txt` through the existing Passenger deployment procedure. Keep the live R2 environment and Worker bindings: the exact production R2 source configuration from 1 January was preserved in this release. Do not restore obsolete Supabase Storage settings. The additive audit/retention tables can remain during rollback. If any business deletion has occurred after release, keep the new retained-photo cleanup guards when rolling back the backend; an older cleanup worker does not know those retained keys. A database restore is a separate recovery operation and must account for writes after the backup.

Private build logs, artifact hashes, migration counts, screenshots and verification JSON are under `.grandline-implementation-buffer/grid-discovery-release-20270102` and `grid-review`. Backend release work used an isolated worktree to preserve unrelated original workspace edits.
