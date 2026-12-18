# ADR 008 — Lock OpenAPI v0.1.0; web aligns to the contract

- **Status:** Accepted
- **Date:** 2026-12-10
- **Owner:** contract + web alignment

## Context

Phase A of product integration required a frozen contract tag. `dengue-web` currently uses mock-only paths and enums that are **not** in `openapi/openapi.yaml`, including:

- `GET /dashboard/summary`
- `GET /maps/breeding-areas` (and similar map helpers)
- `PATCH /reports/{id}/status`, `PATCH /alerts/{id}/status`
- UI `riskLevel: "critical"` (OpenAPI `RiskLevel` is `low | moderate | high | very_high`)

Two options were considered: promote those shapes into OpenAPI (bump to `v0.1.1`), or lock the existing contract and make the UI conform later.

## Decision

1. **Lock the current OpenAPI / constants / schemas / packages surface as git tag `v0.1.0`.** Do not absorb mock-only web routes or a `critical` risk level into the contract for this tag.
2. **`dengue-web` (and any other UI) must align to OpenAPI** when going live: map or remove non-contract calls; use `very_high` (not `critical`) for forecast risk.
3. **Any new public path or enum** requires a shared contract PR + version bump + new tag **before** backend/web implement it (see `CONTRIBUTING.md`).

## Alternatives considered

| Option | Why not now |
|--------|-------------|
| Extend OpenAPI with dashboard/maps/PATCH + `critical` | Locks mock-shaped APIs; slows the forecast pipe; violates “don’t invent API only in the UI” |
| Leave untagged and pin floating `main` | Consumers drift; no release boundary |

## Consequences

- Consumers pin **`v0.1.0`** of this repo (`dengue-aware-Sri-Lanka` / dengue-shared).
- Live web work is a client alignment task, not a contract expansion, until a deliberate `v0.1.x` ADR says otherwise.
- Backend implements only paths present in the tagged OpenAPI for Phase B forecast + later phases.

## Amendment (2026-12-16)

`v0.1.0` remains the historical lock. HITL review, media photo bytes, `needsReview`, and `cnnReview` are added in OpenAPI **`0.1.1`** ([ADR 012](012-openapi-v0.1.1-hitl-media.md)). Mock-only web routes stay out.

## Amendment (2026-12-18)

OpenAPI **`0.1.3`** ([ADR 014](014-openapi-v0.1.3-triage.md)) adds officer report/alert status PATCH and alert triage fields. Mock `GET /maps/breeding-areas` stays out; live breeding maps use `GET /reports`.

## Related

- Integration order: [`../integration.md`](../integration.md)
- Contributing / contract rules: [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md)
- HITL/media bump: [`012-openapi-v0.1.1-hitl-media.md`](012-openapi-v0.1.1-hitl-media.md)
