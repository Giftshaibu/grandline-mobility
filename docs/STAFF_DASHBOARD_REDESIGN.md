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
