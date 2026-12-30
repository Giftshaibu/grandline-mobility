# Business storefronts and workspaces — 30 December 2026

Objective: business → catalogue → item browsing and management, following Auto Hub design rules. Production deployment and repository pushes are authorized by the owner.

Completed: public business browsing/storefronts, individual fleet vehicles and transport offerings, structured specifications and inherited consented contact buttons; Save/Compare; owner profile, photos, catalogue, enquiries, billing and notifications; staff business/listing controls, typed editing and filtered audit history. Public snapshots stay live during item draft edits. Business and item photos are separate.

Verification: Services 117 and Mobility 114 full regression tests; 20 focused tests per app; an additional Mobility SSR test; 21 PostgreSQL regressions; typechecks, lint, design-policy checks and Node production builds passed. Final mobile/tablet/desktop visual comparison remains pending after browser timeouts. HTTP checks verify storefronts, contacts, staff isolation and audit filters.

Working set: business/dashboard/catalogue/profile/photo components, staff components, item forms and drafts, public business/item routes, contracts, shared UI 0.11.1 and backend business-management/publication modules. Preserve existing listing URLs, photos, review/publication/billing states, notifications, enquiry behaviour and operational ride controls.

Deployment: Namecheap Passenger Node runtime, preserving live configuration. Backend additive catalogue/workspace migrations must precede the new frontends. Do not deploy the private local preview harness. Production release manifest and private business-workspaces-release-20261230 evidence record source commits and rollback locations. No Auto Hub application deployment is included; its repository supplies the shared library.

Branch: design/mirror-auto-hub. Release complete: source branches and main pushed; Services, Mobility and backend deployed. All 21 live public page/contact/sitemap checks passed, plus API and private endpoint access checks. Existing photo/publication/business counts preserved. Rollback copies and RELEASE.json are retained in the private release evidence directory. Final responsive visual comparison remains pending.
