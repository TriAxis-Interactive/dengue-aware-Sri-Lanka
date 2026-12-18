# ADR 014 — OpenAPI v0.1.3 adds officer report and alert triage

- **Status:** Accepted
- **Date:** 2026-12-18
- **Owner:** contract + consumers

## Context

Live dengue-web still kept breeding maps and status PATCHes on client mock data (ADR 008). Those leftovers were a missing contract, not a dengue-ml gap. Promoting mock breeding-area survey fields would lock UI-only shapes.

## Decision

1. Bump OpenAPI `info.version` to **`0.1.3`** (additive).
2. Add officer `PATCH /reports/{reportId}` with body `{ "status": analyzing | analyzed | rejected | closed }`.
3. Add `Alert.status` (`active` | `acknowledged` | `resolved`) plus optional `acknowledgedAt` / `resolvedAt`.
4. Add officer `PATCH /alerts/{alertId}` with body `{ "status": AlertStatus }`.
5. Do **not** add `GET /maps/breeding-areas`, larval index, habitat survey fields, or UI statuses such as `verified`.
6. Live breeding maps use existing `GET /reports` locations, CNN labels, and report status.
7. Tag **`v0.1.3`** after this lands on `main`.

## Alternatives considered

| Option | Why not |
|--------|---------|
| Keep live PATCHes as client mock | Triage would not persist |
| Promote mock breeding-area and UI enums | ADR 008 already refused locking mock shapes |
| Wait for dengue-ml | Maps and triage do not need a finished ML product |

## Consequences

- After tag `v0.1.3`, backend implements the PATCH routes; web pins that tag and stops live 501s.
- Citizen JWTs cannot PATCH report or alert status.
- Mock web mode may keep in-browser breeding areas and Dispatch PHI.

## Related

- Pin lock: [`008-lock-openapi-v0.1.0-web-aligns.md`](008-lock-openapi-v0.1.0-web-aligns.md)
- Login bump: [`013-openapi-v0.1.2-login.md`](013-openapi-v0.1.2-login.md)
