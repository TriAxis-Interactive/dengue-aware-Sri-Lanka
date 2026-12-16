# ADR 012 — OpenAPI v0.1.1 adds HITL review and backend media

- **Status:** Accepted
- **Date:** 2026-12-16
- **Owner:** contract + consumers

## Context

ADR 008 locked OpenAPI `v0.1.0`. Since then `dengue-backend` implemented HITL CNN review, review export, backend-mediated photo bytes, and report fields `needsReview` / `cnnReview`. Those paths ran outside the pin (ADR 005 already said the contract should bump when HITL landed). Consumers must not treat floating `main` as the official surface.

## Decision

1. Bump OpenAPI `info.version` to **`0.1.1`** (additive; `v0.1.0` shapes stay valid).
2. Add official paths:
   - `POST /reports/{reportId}/cnn-review`
   - `GET /internal/ml/cnn-reviews/export`
   - `GET /media/reports/{reportId}/photo`
3. Add report fields `needsReview` and `cnnReview`, plus list filter `needsReview`.
4. `photoUrl` remains a backend HTTP media URL, never a raw S3 URL.
5. Tag **`v0.1.1`** after this lands on `main`. Until that tag exists, consumers may keep pin `v0.1.0` for the old surface, or pin the bump commit SHA.
6. ADR 008 still applies: mock-only web routes and `critical` risk stay out of the contract.

## Alternatives considered

| Option | Why not |
|--------|---------|
| Silently extend `v0.1.0` | Breaks the lock; consumers cannot tell which pin they have |
| Jump to `v0.2.0` | No breaking removals; additive bump is enough |
| Leave HITL/media undocumented | Backend already serves them; contract drift continues |

## Consequences

- After tag `v0.1.1`, backend/web/mobile/ML pin that tag (or a newer tagged release).
- Media GET stays unauthenticated in this bump, matching the current backend download path used by image tags and ML.
- JWT enforcement on public routes is unchanged and still later work.

## Related

- Pin lock: [`008-lock-openapi-v0.1.0-web-aligns.md`](008-lock-openapi-v0.1.0-web-aligns.md)
- HITL: [`005-cnn-human-in-the-loop.md`](005-cnn-human-in-the-loop.md)
