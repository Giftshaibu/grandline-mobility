# Mobility staff dashboard verification — 30 November 2026

## Automated checks
| Check | Services | Mobility |
|---|---:|---:|
| Baseline full suite | 78 passed / 17 files | 81 passed / 21 files |
| Redesigned full suite | 88 passed / 19 files | 93 passed / 23 files |
| Final focused dashboard + business workflow suite | 11 passed | 12 passed |
| Typecheck and lint | Passed | Passed |
| Namecheap node-server build | Passed | Passed |

Commands: `npm test -- --pool=threads`, `npm test -- --pool=threads tests/staff-dashboard.test.tsx tests/business-workspace.test.tsx`, `npm run typecheck`, `npm run lint`. The local build helper invokes the existing `scripts/build.mjs` with `NITRO_PRESET=node-server`, using the existing private runtime configuration without printing credentials. It does not deploy. Both complete final Node-preset builds passed.

The first concurrent Mobility full run passed 92/93; its unchanged image-viewer test exceeded the default five-second timeout during simultaneous builds and browser work. An isolated full rerun passed all 93 without changing the test or its timeout. Final focused reruns passed after the detail-recovery refinements. Existing Vite/Nitro plugin/configuration notices remain; no hosting configuration was changed.

## Coverage and visual evidence
New tests cover validated filters/direct links/cursors, browser history, bounded enquiry previews, honest error/empty separation, fresh-token providers, non-admin gating and settings relocation. Existing approval/payment tests now exercise the routed workspace and still reject publication when payment checks fail. Mobility tests exercise the expectedVersion/reason transition and preserve reason/state when a stale update fails. Existing upload, photo, billing and public discovery suites remain in the full run.

Browser fixture checks cover overview, provider lists/details and enquiries at 1440, 1024, 768 and 390px in both products: 32 screens without overflow, plus mobile Escape/focus-return/navigation checks in each app. The same source-based fixture captures before views at 1440/390px and Mobility coordination at 390px. See [screenshots](dashboard-screenshots/README.md). All fixture records are synthetic and authentication is isolated to the private local test harness; no bypass ships in application source.

Auto Hub's authenticated dashboard source and semantic tokens were inspected; an authorized signed-in Auto Hub screenshot session was unavailable. These screenshots therefore demonstrate source-derived shell consistency, not verified signed-in cross-app screenshot parity. They use a labelled minimal preview header; the actual public header remains unchanged.

Impeccable detector ran on staff-shell, staff-inbox, staff-applications and Mobility staff-rides: no regex findings. Its output explicitly states that TSX-only scanning omits parsed-page contrast and tiny-text rules. Manual rendered inspection supplemented this limited scan; do not interpret it as a comprehensive accessibility certification.

## Capability and release limits
No backend, production schema, database, storage, Clerk role, dependency, shared-UI archive, public marketplace or deployment configuration changes. No real staff mutations or production customer data were used for verification. Authoritative server permission/availability/payment rules are retained, not newly implemented or independently re-certified.

Enquiry status mutations, aggregate counts, generic hire/logistics bookings, appointments, customer directories and staff invitations lack the required existing contracts and remain omitted. Enquiry deep links can resolve only within the server's latest-result window; missing records offer explicit recovery. Provider/ride search is explicitly limited to the current server page.

Code checkpoint: `c7c712d` on `codex/unified-live-submissions`. The audit and feature slices are independently committed; screenshots and final handoff follow in a documentation commit. No push or deployment was performed. For rollback, revert only the redesign commits or restore the prior frontend artifacts after separately authorized release. Preserve the pre-existing deployment edits in CURRENT_STATE.md, scripts/build.mjs and deploy/.

## Final public-build smoke check
Local production-preset servers passed 16 page checks across both apps at 1440/390px: home, directory, listing form and anonymous /staff each returned HTTP 200 with no whole-page overflow. Public search opened and closed with Escape; first-visit welcome was dismissed using its existing Close welcome control. No browser page errors occurred, anonymous users did not mount a staff rail, and all POST/PUT/PATCH/DELETE browser traffic was blocked by the test harness. No signed-in actions or production writes were attempted. The initial harness attempt encountered the normal welcome dialog intercepting its search click; dismissing that existing dialog corrected the test without product changes.

Machine-readable browser results are included beside these notes. Private local fixture/smoke runners and build logs remain in the workspace implementation buffer; application regression tests are committed in tests/. Screenshots were refreshed against the final source after publication/refresh controls were added.
