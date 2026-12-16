# ADR 013 — OpenAPI v0.1.2 adds citizen/officer login

- **Status:** Accepted
- **Date:** 2026-12-16
- **Owner:** contract + consumers

## Context

OpenAPI already declared `bearerAuth` for web and mobile, but no login path existed. Public routes were left unauthenticated for local verify. JWT enforcement needs a tagged way to obtain a token.

## Decision

1. Bump OpenAPI `info.version` to **`0.1.2`** (additive).
2. Add `POST /auth/login` with `security: []`.
3. Request body: `username`, `password`. Response: `accessToken`, `tokenType` (`Bearer`), `role` (`citizen` | `officer`), `expiresIn` seconds.
4. Citizen JWTs may call reports, report CNN reads, and alerts. Forecasts and HITL review stay officer-only.
5. `GET /media/reports/{reportId}/photo` stays unauthenticated.
6. Tag **`v0.1.2`** after this lands on `main`.

## Alternatives considered

| Option | Why not |
|--------|---------|
| Keep unauthenticated public routes | Contract already requires bearerAuth |
| Login only in backend/apps | Consumers must not invent API fields |
| Officer-only login | Mobile citizens need a token for report submit |

## Consequences

- After tag `v0.1.2`, backend implements login and JWT checks; web/mobile pin that tag.
- Local users are seeded from environment variables, not a production directory.

## Related

- HITL/media bump: [`012-openapi-v0.1.1-hitl-media.md`](012-openapi-v0.1.1-hitl-media.md)
- Auth roles: [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md)
