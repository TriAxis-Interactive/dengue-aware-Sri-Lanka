# Demo-complete live web design

Date: 2026-12-18

## Intent

Make dengue-web **live mode** demo-complete without waiting for `dengue-ml` to finish weekly training, walk-forward, or production cron. Officers should be able to open the live dashboard, see a populated breeding map, and persist report and alert triage through the backend hub.

The user chose approach 3: tag a slim OpenAPI `0.1.3`, then implement backend and web behind that tag. Mock-shaped fields such as `larvalIndex` and habitat survey zones stay out of the contract.

## Goals

- Live breeding maps load hub data from existing report locations, CNN labels, and report status.
- Officers persist report status and alert triage through tagged public APIs.
- An empty local hub can be filled with a synthetic demo seed so forecasts, CNN, reports, and alerts appear without dengue-ml.
- Consumers pin tag `v0.1.3`, not floating `main`.
- Mock mode (`NEXT_PUBLIC_USE_MOCK_DATA` not `"false"`) keeps the current in-browser demo, including mock breeding areas and mock PATCHes, with no login.

## Non-goals

- A new `GET /maps/breeding-areas` entity, larval index, habitat type, or PHI inspection survey.
- Promoting UI report statuses (`verified`, `action_dispatched`) or alert categories into OpenAPI.
- `GET /dashboard/summary` as a public route. Live dashboard summary stays derived from forecasts.
- Completing dengue-ml, weekly cron, walk-forward, or S3 photo fetch from ML.
- Production user directory, OAuth, or refresh tokens.
- Remote push delivery.
- Editing dengue-ml except README/pin text for `v0.1.3`.

## Constraints

- Nested repos: `dengue-shared`, `dengue-backend`, `dengue-web`, `dengue-mobile`, `dengue-ml`. Work on each repo’s `main`.
- Contract rule: change OpenAPI, tag, then consumers implement and pin.
- Do not invent API fields in a consumer repo. Do not rewrite OpenAPI to match the current web mock.
- `GET /media/reports/{reportId}/photo` stays unauthenticated.
- `/internal/ml/*` keeps `serviceAuth`. User JWTs must not open those routes. Service tokens must not open officer/citizen routes.
- Citizen JWTs cannot read forecasts. Citizen JWTs cannot PATCH report or alert status.
- HITL `POST /reports/{id}/cnn-review` remains the CNN label-correction path and stays officer-only.
- Do not commit secrets, real citizen photos, or production surveillance extracts.
- Existing backend tests map FastAPI validation errors to HTTP 400 `validation_error`.
- Postgres remains optional via `DATABASE_URL`; JSON hub remains the local default. Public shapes stay the same in both stores.
- Demo seed photos go through backend media storage. Clients never receive raw S3 URLs.

## Approaches considered

### Chosen: slim OpenAPI `0.1.3` plus report-backed maps and a demo seed

- Add officer PATCH routes and alert triage fields that the hub can actually persist.
- Drive the live breeding map from `GET /reports`.
- Seed synthetic hub data so live mode is populated without ML.

This matches the user choice. It keeps ADR 008’s rule: do not lock mock-only map helpers or invented survey fields.

### Rejected: keep client mock in live for maps and PATCHes

Triage would not survive refresh or a second browser. That fails demo-complete live mode.

### Rejected: promote current mock breeding-area and triage enums into OpenAPI

`larvalIndex`, habitat types, `action_dispatched`, and similar UI fields have no hub source. ADR 008 already refused locking those mock shapes.

## Design

### 1. Contract bump (`0.1.3`)

Bump `openapi/openapi.yaml` `info.version` to `0.1.3`. Update matching `schemas/alert.schema.json`, `packages/ts`, `packages/python` constants if enums change, README/CONTRIBUTING pin text, and ADR 014. Tag `v0.1.3` after shared `main` has the bump.

Add:

- `PATCH /reports/{reportId}` — officer JWT. Body: `{ "status": ReportStatus }`. Response: `Report`. Allowed body values: `analyzing`, `analyzed`, `rejected`, `closed`. Pipeline-owned values `submitted` and `queued` are not writable here and return 400.
- `PATCH /alerts/{alertId}` — officer JWT. Body: `{ "status": AlertStatus }`. Response: `Alert`. `AlertStatus` is `active` | `acknowledged` | `resolved`.
- `Alert.status` required on responses. Optional nullable `acknowledgedAt` and `resolvedAt` date-times.

Keep `GET /alerts` district/level/pagination filters. A `status` query filter is optional; web may keep filtering client-side.

Do not add `/maps/breeding-areas`, report notes, `assignedUnit`, or habitat fields.

Auth for the new routes:

| Route | Auth |
|-------|------|
| `PATCH /reports/{reportId}` | officer JWT |
| `PATCH /alerts/{alertId}` | officer JWT |
| existing public GETs | unchanged from `v0.1.2` |
| `/internal/ml/*` | `serviceAuth` only |

Missing/invalid JWT → 401. Citizen JWT on PATCH → 403. Unknown id → 404. Invalid status → 400 `validation_error`.

### 2. Backend persistence and alert rebuild

Reports: officer PATCH updates `status` and `updatedAt`. CNN ingest may still move a report to `analyzing` / `analyzed` as today. Officer writes win until the next officer PATCH; a later CNN result may set `analyzed` only if the report is not already `rejected` or `closed`.

Alerts: persist `status`, `acknowledgedAt`, `resolvedAt` in JSON and Postgres alert payloads. Stored alerts that predate this bump load as `status=active` with null timestamps.

When a forecast batch is ingested, rebuild alerts from that batch as today (`very_high` → `critical`, `high` → `warning`). Match the previous alert **by id**. If the same id still exists after rebuild, copy the previous `status` and timestamps onto the new row. Alerts that disappear are dropped. Demo seed uses a **fixed** `generatedAt` so rebuild ids stay stable across restarts.

Alert id stays `uuid5(district:horizonDays:generatedAt)` as in the current alert service.

### 3. Demo seed without dengue-ml

Add a backend seeder used two ways:

- CLI such as `python -m scripts.seed_demo`
- Optional startup when `DENGUE_SEED_DEMO=true` **and** the reports store is empty

Default `DENGUE_SEED_DEMO` is off. Document the flag in `.env.example` with a placeholder. The seeder writes only synthetic records:

- A handful of reports across distinct `DistrictCode`s, with Sri Lanka coordinates, placeholder PNG/JPEG bytes stored through the existing photo path, and backend `photoUrl` media links.
- CNN results for those reports via the same ingest path as `POST /internal/ml/cnn-results` (in-process is fine; do not give the seeder a user JWT to `/internal/ml/*` over HTTP unless it uses the service token).
- One forecast batch covering enough districts and horizons that live forecasts and derived alerts are non-empty. Include at least one `high` and one `very_high` district so warning and critical alerts appear.

Re-running the seeder when reports already exist is a no-op. Do not auto-seed when `DATABASE_URL` points at a non-empty production store unless the reports store is empty.

### 4. Web live adapters and maps

Live `NEXT_PUBLIC_USE_MOCK_DATA=false`:

- Stop calling `getMockBreedingAreas`. Load reports with existing `fetchReports` / `useReports`.
- Map each report onto the breeding-map view model: lat/lng from the report, a fixed small radius (builder picks one value in 40–120 m), risk from CNN (`breeding_likely` high confidence → `high` or `very_high`; `uncertain` → `moderate`; otherwise `low`), status from report status (`rejected`/`closed` → cleared; otherwise active). Drop habitat and larval filters on the live map. Keep district and CNN/status filters.
- `/maps/breeding`, the maps hub breeding tab, and the district forecast page breeding list all use this live mapping.
- `updateReportStatus` and `updateAlertStatus` call the new PATCHes and send the officer bearer token.
- Live report adapter: `analyzed` → UI `verified`; `analyzing` → `under_review`; `rejected` → `dismissed`; `closed` → `resolved`; `submitted`/`queued` → `pending`.
- Live alert adapter: read OpenAPI `status` instead of hard-coding `active`. Map `acknowledgedAt` / `resolvedAt` when present.

Live triage panel button mapping:

| UI action | PATCH status |
|-----------|----------------|
| Under Review | `analyzing` |
| Verify Hazard | `analyzed` |
| Mark Resolved | `closed` |
| Dismiss | `rejected` |

Live UI hides Dispatch PHI. Assigned-unit text stays local-only if the control remains; it is not sent to the API.

Alert page acknowledge / resolve / reactivate call `acknowledged` / `resolved` / `active`.

Mock mode keeps current mock breeding areas, mock PATCHes, and the Dispatch PHI button.

Add web tests for live report-status mapping, live alert-status mapping, and report-to-map-point mapping.

### 5. Pins and docs

After `v0.1.3` is tagged:

- `dengue-backend` implements the new routes, seed, and rebuild preservation, then pins `v0.1.3`.
- `dengue-web` implements live maps/PATCHes and pins `v0.1.3`.
- `dengue-mobile` pins `v0.1.3`. Extra alert fields are additive; mobile continues to list alerts. No mobile PATCH UI in this pass.
- `dengue-ml` README/pin text only.

Update shared README, CONTRIBUTING, ADR 008 amendment, and the decisions index.

## Decisions after design conversation

- Live breeding maps use citizen reports, not a new breeding-area resource.
- Live triage uses OpenAPI `ReportStatus` and `AlertStatus`, not mock enums.
- Demo seed is synthetic hub data behind the real API, not a return to client mock in live mode.

## Left to the builder

- Exact seed district list, copy, and placeholder image bytes, as long as media URLs stay backend-mediated and coordinates fall in the named districts.
- Exact fixed map radius within 40–120 m.
- Whether `GET /alerts?status=` is added, as long as live web can show acknowledged and resolved alerts.
- CLI module name, as long as README documents how to seed.
- Postgres JSON payload shape, as long as new alert fields round-trip.
- CI job wiring for the new backend and web tests.

## Order

1. Shared OpenAPI `0.1.3`, schemas, packages, ADR 014, then tag `v0.1.3`.
2. Backend PATCH routes, alert field persistence, rebuild preservation, demo seed, tests, pin `v0.1.3`.
3. Web live maps, PATCH clients, adapters, triage UI, tests, pin `v0.1.3`.
4. Mobile and ML pin text only.

Do not implement backend or web against untagged shared `main`. Do not start consumer work until `v0.1.3` exists.
