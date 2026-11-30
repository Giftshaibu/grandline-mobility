# Shared image pipeline handover

30 November 2026: local implementation only. No production release is authorized.

This app consumes the exact @grandline/ui 0.9.2 archive shared with Auto Hub. Application media now uses sequential worker-capable preparation, 30 MiB original / 5 MiB prepared limits, truthful progress, cancellation, stable retry identities and per-file retries. Confirmed slots are preserved. Existing form values, eight-photo limits, application routes, permissions, business association and publication rules remain.

Backend IMAGE_PROCESSING_ENABLED defaults false. Read sibling grandline-backend/docs/image-pipeline.md for both additive migrations, native Sharp requirements, deployment order and rollback. Read sibling grandline-auto-hub/docs/image-upload-results.md for measurements, local desktop/mobile checks and verification. No frontend-only migration or new hosting service is required.

Keep unrelated scripts/build.mjs and deploy/ work separate. Actual Namecheap smoke conversion and signed-in controlled uploads need separate release approval; local Node-preset builds do not authorize deployment.
