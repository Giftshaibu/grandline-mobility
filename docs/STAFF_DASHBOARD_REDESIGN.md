# Staff dashboard redesign audit — 30 November 2026

## Reference and implementation boundary
Auto Hub source: `../grandline-auto-hub/src/features/staff/components/staff-workspace.tsx`.
Reference uses a 14rem desktop rail (4rem collapsed), 1024px desktop breakpoint, 1.75rem grid gap, sticky top 6rem, black ink rail, red selected rows, minimum 44px controls, and mobile menu/filter Sheets. Container: 84rem maximum with 1rem/2rem gutters. Archivo headings and Inter body are already installed in both targets. Exact semantic values come from `@grandline/ui/src/tokens.css`: ink oklch(0.16 0.005 285), brand oklch(0.56 0.216 27.5), background oklch(0.99 0.002 96), border oklch(0.9 0.004 285), radius .375rem. Existing Hugeicons are reused. No new theme, dependencies, or Auto Hub changes.

Auto Hub uses Radix Sheet internally; standalone targets have no exported Sheet or Radix dependency. Port the visual shell locally and use the targets' existing native-dialog Sheet pattern for browser focus containment, Escape, and focus return. Retain their shared public header/logo. Authenticated reference screenshots are unavailable without an authorized test session; source-derived parity must not be represented as authenticated visual verification. Browser screenshots will use isolated synthetic test fixtures only.

## Route and capability map
| Existing capability | Destination | Contract / permission |
|---|---|---|
| /staff provider application queue, review, publication, fee exemptions | Providers; selected application detail | /staff/{product}/applications; existing org:admin and backend checks |
| Private listing photos, editing, deletion and audit | Provider detail | Existing editor, signed media, reason/version checks, protected delete component |
| Business billing | Provider detail | Existing BusinessBillingPanel and staff authorization |
| Product enquiries | Requests (Services), Bookings → Marketplace enquiries (Mobility) | /staff/product-enquiries; read/contact only; no status or total |
| Site images | Settings | Existing SiteImagesPanel, independent placements and versions |
| Notification delivery/retry | Settings | Existing operations API and required retry reason |
| Mobility /staff-rides | Bookings → Ride coordination; old route remains valid | Existing rides, quote, status and assignment APIs; liveRides flag |

No customer-directory, staff-invitation, global category-editing, general hire/logistics booking lifecycle, appointments, repair jobs, or aggregate staff totals are assumed. Do not invent these or add APIs. Ride records currently represent bike/taxi coordination, not every mobility enquiry. Application approval, publication, billing, and booking availability remain separate.

## Data and interaction contract
Validated URL state: section, view, supported status, UUID record, bounded cursor and current-page search. Opening details retains filters; reload fetches selected record independently. Pagination uses existing server cursors; local search explicitly covers only the loaded page. Requests use fresh token providers. Errors never render as empty success; mutations retain server version/reason checks and refresh affected queues. Preserve all upload progress, retry and partial-success behaviour.

## Baseline and delivery
Existing deployment edits in docs/CURRENT_STATE.md, scripts/build.mjs and untracked deploy/ are outside feature commits. Baseline typechecks and full tests started before implementation; exact results recorded in final verification. No push, production actions, backend edits or schema changes authorized. Commit audit, shell, workflows and verification separately. Rollback by reverting these local feature commits in reverse order; no data rollback needed.

## Implemented behaviour
- /staff defaults to Overview. Supported search keys are section, view, status, record (UUID), cursor (maximum 1000 characters), and q (maximum 120 characters). Invalid values fall back safely. Section changes clear unrelated filters; record changes retain list filters. Pagination replaces the current page; First page and browser history provide recovery. Search is submitted explicitly and labels its bounded scope.
- Overview uses pending-provider and latest-enquiry previews, not invented aggregate metrics. Enquiry details are limited to records in the latest server window; an older/missing link explicitly offers return/refresh rather than claiming a global lookup API exists.
- Providers keeps review, editing, private photo viewing/retry, force publication, exemption revocation, protected deletion, audit history and expandable billing. Review status and publication are displayed separately. Listing editor departure warns before discarding changes; protected mutations retain required reasons and expected versions.
- Mobility retains all existing bike/taxi request, quote, assignment, start, completion and cancellation operations. /staff-rides uses the same authenticated shell with the coordination view selected. This does not introduce hire/logistics booking lifecycles. Cancellation requires confirmation. Ride details display existing assignment and event history.
- Settings contains site images and notification delivery/retry. Non-admins cannot mount the workspace. Queries use account/organization scope keys, current token providers, no automatic failure retries, and no focus-triggered detail replacement while editing. Server permissions remain authoritative.

## Changed source ownership
The existing staff route and staff-applications component own the workspace. staff-shell and staff-navigation own the local Auto Hub shell port and URL interactions. staff-inbox owns bounded overview/enquiry queries; staff-search owns validation/labels. Mobility staff-rides retains the original operational actions. auth-session adds a cache scope identifier without changing authentication or roles. notification-center uses current token providers. No public marketplace component, backend, shared-UI archive, dependency manifest, lockfile or deployment configuration was changed by the feature.

## Screenshot evidence and limitations
See dashboard-screenshots/ for before captures at 1440/390px, and new overview, providers, provider detail and enquiry views at 1440/1024/768/390px. Mobility also includes its coordination view at 390px. These are source-rendered local fixtures with a labelled minimal header, isolated authentication stub and synthetic API responses; they are not production screenshots. Auto Hub source was inspected directly, but no authorized authenticated Auto Hub session was available for reference screenshots. Public header behaviour is checked separately using local production builds.

## Release and rollback
Local commits only. Do not push or deploy without new authorization. No migration or data backup/restore operation is needed for this frontend change. After authorization, deploy the verified frontend artifacts using the established Namecheap workflow. Roll back by deploying the previous frontend artifacts or reverting only the redesign commits, preserving the existing deployment work and all database/storage records.
