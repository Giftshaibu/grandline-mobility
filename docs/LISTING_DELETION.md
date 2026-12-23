# Permanent staff listing deletion — 30 November 2026

## Behaviour
Delete listing is directly available on every staff listing card and detail page, irrespective of review/publication/archive state. It is separate from Archive, which remains available. The confirmation names the selected listing, warns about linked activity, requires a reason of at least three characters and exact reference, and waits for server confirmation. Failure retains inputs and does not remove the card. Successful deletion refreshes staff queries; the Auto Hub detail returns to its filtered queue.

Accounts, Clerk logins, shared sellers/business profiles, shared business participation/billing, and permanent staff audit records are retained. Shared media objects are retained when another record references them. The action deletes the selected listing and its exclusive records, not all listings belonging to that user.

## API and transaction
New org:admin-only DELETE /api/v1/staff/listings/:kind/:id accepts { reference, reason, deleteLinkedActivity: true }. Kinds: vehicle, part, services, mobility. The explicit boolean is required. The existing /staff/incomplete-listings endpoint and DeleteIncompleteListingButton export retain their original restrictions for old clients.

The new endpoint permits approved, published, delisted and archived records. It removes Auto catalogue records, listing-specific payments, vehicle requests/part enquiries, revisions and submission records. Services/Mobility remove the publication and its enquiries; Mobility also removes the selected application's resources and ride requests connected through their assignments, including quotes, assignments and request events. Other resources and accounts remain. Business billing is shared across application revisions and is retained.

Transaction-scoped locks and the existing deletion tombstone serialize duplicate requests. Reference mismatch aborts before deletion. Required storage unavailability rolls back the whole transaction. The immutable audit stores title, reference, actor, reason and time. Exclusive private/public objects enter the existing persisted cleanup queue only after references are removed; cleanup workers act after commit and retain failures for retry. No schema migration is required.

## Shared UI
Version 0.9.4 is distributed through each app's existing vendor archive and lockfile. The new DeleteListingButton uses fresh protected-request tokens with one authentication refresh. The legacy component remains compatible. No new infrastructure or hosting configuration.

## Verification
- Backend unit suite: 177 passed; backend typecheck/build passed.
- Disposable local PostgreSQL integration: 14 passed, no skips. Covers protected routes, missing scope confirmation, wrong references, published vehicle with payment/enquiry, archived spare part with enquiry, Services/Mobility publication/enquiries and ride activity, retained users/shared billing, idempotent concurrent retries, immutable audit, atomic rollback and shared media.
- Services focused frontend suites: 14 passed. Mobility: 15 passed. Both typechecks/lint passed. Auto Hub typecheck and affected lint passed.
- Mobile synthetic browser checks: published Delete visible, explicit activity warning, reason/reference gates, Escape/focus return, no overflow or page errors. Screenshots in Services/Mobility docs/deletion-screenshots.
- Namecheap node-server builds checked locally for all three frontends; no hosting or production configuration changed.

## Release boundary
Deletion-only code is pushed and deployed with user authorization. No live listings, payments, enquiries, rides, accounts or storage objects were deleted during deployment verification. See LISTING_DELETION_RELEASE_2026-11-30.md. The backend was deployed before the frontends and a verified backup was retained. Rollback preserves the immutable audit and existing schema; deleted records cannot be restored by reverting code. Restore data only from an authorized backup process. The pre-existing deployment edits remain outside feature commits.
