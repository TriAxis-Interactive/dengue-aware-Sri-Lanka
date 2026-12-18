# Demo-Complete Live Web Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make dengue-web live mode demo-complete: report-backed breeding maps, persisted officer triage, and a synthetic hub seed, without waiting on dengue-ml.

**Architecture:** Bump and tag OpenAPI `0.1.3` first. Backend implements officer PATCH routes, alert triage fields, CNN/status persistence, and an optional demo seed. Web live mode maps `GET /reports` onto the breeding map and calls the new PATCHes. Mock mode stays in-browser. Mobile and ML only bump the pin.

**Tech Stack:** OpenAPI 3, FastAPI, pytest, Next.js, Node test runner, GitHub Actions.

**Spec:** `dengue-shared/docs/superpowers/specs/2026-12-18-demo-complete-live-web-design.md`

## Global Constraints

- Nested repos on each repo’s `main`: `dengue-shared`, `dengue-backend`, `dengue-web`, `dengue-mobile`, `dengue-ml`.
- Contract rule: change OpenAPI, tag `v0.1.3`, then consumers implement and pin. Do not implement backend or web against untagged shared `main`.
- Do not invent API fields in a consumer repo. Do not add `/maps/breeding-areas`, `larvalIndex`, habitat survey fields, `assignedUnit`, or UI statuses `verified` / `action_dispatched` to OpenAPI.
- `GET /media/reports/{reportId}/photo` stays unauthenticated.
- `/internal/ml/*` stays `serviceAuth` only. User JWTs must not open those routes. Service tokens must not open officer/citizen routes.
- Citizen JWTs cannot read forecasts and cannot PATCH report or alert status.
- HITL `POST /reports/{id}/cnn-review` stays officer-only.
- Demo seed photos go through backend media storage. Clients never receive raw S3 URLs.
- Postgres remains optional via `DATABASE_URL`; JSON hub remains the local default. Public shapes stay the same in both stores.
- Backend validation errors stay HTTP 400 `validation_error`.
- Do not commit secrets, real citizen photos, or production surveillance extracts.
- Do not edit dengue-ml except README/pin text for `v0.1.3`.
- Do not commit unless the user asks.
- Tag/push of `v0.1.3` happens only after shared `main` has the contract; pushing remotes needs explicit user authorization if the environment blocks it.

## Review Focus

- Citizen JWT on `PATCH /reports/{id}` or `PATCH /alerts/{id}` returns 403; missing JWT returns 401.
- Officer PATCH with `status` `submitted` or `queued` returns 400 `validation_error`.
- After an officer acknowledges an alert, re-ingesting the same forecast `generatedAt` keeps that alert `acknowledged`.
- After an officer sets a report to `closed`, a later CNN result leaves the report `closed`.
- Re-running the demo seed when reports already exist is a no-op; live breeding map plots seeded report coordinates; mock mode still shows mock breeding areas without login.

---

## File structure

**dengue-shared**
- Modify: `openapi/openapi.yaml` — version `0.1.3`, PATCH paths, `Alert.status` / timestamps, request schemas.
- Modify: `schemas/alert.schema.json` — required `status`, optional timestamps.
- Create: `schemas/report-status-patch.schema.json`, `schemas/alert-status-patch.schema.json`.
- Modify: `packages/ts/src/index.ts`, `packages/python/dengue_shared/constants.py` — `ALERT_STATUSES`.
- Create: `docs/decisions/014-openapi-v0.1.3-triage.md`, `scripts/check_openapi_013.py`.
- Modify: `README.md`, `CONTRIBUTING.md`, `docs/integration.md`, `docs/decisions/README.md`, `docs/decisions/008-lock-openapi-v0.1.0-web-aligns.md`.

**dengue-backend**
- Modify: `app/models/alert.py`, `app/models/report.py` (request models), `app/services/alert_service.py`, `app/services/report_service.py`, `app/services/cnn_service.py`, `app/api/endpoints/reports.py`, `app/api/endpoints/alerts.py`, `app/main.py`, `app/core/config.py`, `.env.example`, `README.md`.
- Create: `app/services/demo_seed.py`, `scripts/seed_demo.py`, `tests/test_triage.py`, `tests/test_demo_seed.py`.
- Modify: `tests/test_alerts_from_forecasts.py` if alert JSON assertions need `status`.

**dengue-web**
- Create: `lib/report-map.ts`, `tests/report-adapter.test.ts`, `tests/report-map.test.ts`.
- Modify: `lib/report-adapter.ts`, `lib/alert-adapter.ts`, `lib/api.ts`, `types/openapi.ts` if present, `components/maps/BreedingAreasMap.tsx`, `components/reports/ReportStatusPanel.tsx`, `app/maps/breeding/page.tsx`, `app/maps/page.tsx`, `app/forecast/[district]/page.tsx`, `package.json`, `.github/workflows/ci.yml`, `README.md`, `tests/alert-adapter.test.ts`.

**dengue-mobile / dengue-ml**
- Modify: README pin text only.

---

### Task 1: OpenAPI 0.1.3 triage contract

**Files:**
- Create: `dengue-shared/scripts/check_openapi_013.py`, `dengue-shared/docs/decisions/014-openapi-v0.1.3-triage.md`, `dengue-shared/schemas/report-status-patch.schema.json`, `dengue-shared/schemas/alert-status-patch.schema.json`
- Modify: `dengue-shared/openapi/openapi.yaml`, `dengue-shared/schemas/alert.schema.json`, `dengue-shared/packages/ts/src/index.ts`, `dengue-shared/packages/python/dengue_shared/constants.py`, `dengue-shared/README.md`, `dengue-shared/CONTRIBUTING.md`, `dengue-shared/docs/integration.md`, `dengue-shared/docs/decisions/README.md`, `dengue-shared/docs/decisions/008-lock-openapi-v0.1.0-web-aligns.md`

**Interfaces:**
- Consumes: OpenAPI `0.1.2` paths and `Alert` / `Report` schemas
- Produces: `info.version == "0.1.3"`; `PATCH /reports/{reportId}` body `{status: analyzing|analyzed|rejected|closed}`; `PATCH /alerts/{alertId}` body `{status: active|acknowledged|resolved}`; `Alert.status` required; optional nullable `acknowledgedAt`, `resolvedAt`; `ALERT_STATUSES = ("active", "acknowledged", "resolved")`

- [ ] **Step 1: Write the failing contract check**

Create `dengue-shared/scripts/check_openapi_013.py` that loads `openapi/openapi.yaml` and asserts:

```python
assert DOC["info"]["version"] == "0.1.3"
report_patch = DOC["paths"]["/reports/{reportId}"]["patch"]
assert report_patch["operationId"] == "updateReportStatus"
alert_patch = DOC["paths"]["/alerts/{alertId}"]["patch"]
assert alert_patch["operationId"] == "updateAlertStatus"
alert = DOC["components"]["schemas"]["Alert"]
assert "status" in alert["required"]
assert "/maps/breeding-areas" not in DOC["paths"]
```

- [ ] **Step 2: Run the check and confirm it fails**

Run from `dengue-shared`: `python scripts/check_openapi_013.py`  
Expected: FAIL on version `0.1.2` or missing PATCH path.

- [ ] **Step 3: Implement the contract bump**

In `openapi/openapi.yaml`:
- Set `info.version` to `0.1.3`.
- Add `patch` on `/reports/{reportId}` with officer bearerAuth (same as other protected routes), request schema `ReportStatusPatch` `{status}` required, response `Report`. Document 400/401/403/404.
- Add path `/alerts/{alertId}` with `patch`, `AlertIdPath` UUID param, request schema `AlertStatusPatch`, response `Alert`.
- Add schemas `AlertStatus` enum `active|acknowledged|resolved`, `ReportStatusPatch` whose `status` enum is only `analyzing|analyzed|rejected|closed`, `AlertStatusPatch`.
- Add `status` to `Alert.required` and properties; add nullable `acknowledgedAt` and `resolvedAt`.
- Do not add breeding-area paths.

Mirror alert fields in `schemas/alert.schema.json` (`additionalProperties: false`). Add the two patch schemas. Export `ALERT_STATUSES` from both packages. Write ADR 014. Update pin docs to say consumers pin `v0.1.3` after the tag exists; until then shared `main` is the bump, not a consumer pin. Amend ADR 008: mock breeding-area routes stay out; report-backed maps use `GET /reports`.

- [ ] **Step 4: Re-run the check**

Run: `python scripts/check_openapi_013.py`  
Expected: prints `ok`.

- [ ] **Step 5: Commit only if the user asks**

---

### Task 2: Tag v0.1.3

**Files:**
- Modify: none beyond the tag on shared `main`

**Interfaces:**
- Consumes: Task 1 contract on dengue-shared `main`
- Produces: annotated git tag `v0.1.3` pointing at that commit

- [ ] **Step 1: Confirm shared `main` OpenAPI version is `0.1.3` and `python scripts/check_openapi_013.py` prints `ok`**
- [ ] **Step 2: Create annotated tag `v0.1.3` on dengue-shared**
- [ ] **Step 3: Push the tag only if the user authorizes the remote update**
- [ ] **Step 4: Verify `git rev-parse v0.1.3^{commit}` resolves; do not start Task 3 until the tag exists locally**

---

### Task 3: Backend report status PATCH and CNN persistence

**Files:**
- Modify: `dengue-backend/app/models/report.py`, `dengue-backend/app/services/report_service.py`, `dengue-backend/app/services/cnn_service.py`, `dengue-backend/app/api/endpoints/reports.py`, `dengue-backend/app/main.py`
- Test: `dengue-backend/tests/test_triage.py`, existing `dengue-backend/tests/test_cnn.py` / `tests/test_reports.py` if GET status assertions change

**Interfaces:**
- Consumes: tagged `PATCH /reports/{reportId}`; `OfficerAuth`; `report_service.get_report`
- Produces: `OFFICER_WRITABLE_REPORT_STATUSES = {analyzing, analyzed, rejected, closed}`; `ReportStatusPatch(status: ReportStatus)`; `report_service.update_status(report_id: UUID, status: ReportStatus) -> Report | None`; `report_service.apply_cnn_status(report_id: UUID) -> None` that sets stored status to `analyzed` only when current status is not `rejected` or `closed`

- [ ] **Step 1: Write failing tests in `tests/test_triage.py`**

Use the existing `_png()` pattern from `tests/test_auth.py` to create a citizen report, then:

```python
def test_officer_patch_report_status_analyzed(client, citizen_headers, officer_headers):
    created = client.post("/v1/reports", headers=citizen_headers, data={"latitude": "6.9271", "longitude": "79.8612", "districtCode": "COL"}, files={"photo": ("a.png", _png(), "image/png")})
    report_id = created.json()["id"]
    response = client.patch(f"/v1/reports/{report_id}", headers=officer_headers, json={"status": "analyzed"})
    assert response.status_code == 200
    assert response.json()["status"] == "analyzed"

def test_citizen_patch_report_returns_403(...):
    ...
    assert response.status_code == 403

def test_patch_report_without_token_returns_401(...):
    assert response.status_code == 401

def test_patch_report_queued_status_returns_400(...):
    response = client.patch(..., json={"status": "queued"})
    assert response.status_code == 400
    assert response.json()["code"] == "validation_error"

def test_cnn_result_does_not_reopen_closed_report(client, citizen_headers, officer_headers, auth_headers):
    # create, officer PATCH closed, POST /internal/ml/cnn-results for that id, GET report status == "closed"
```

- [ ] **Step 2: Run `pytest tests/test_triage.py -q` and confirm FAIL** (404 on PATCH or assertion error)

- [ ] **Step 3: Implement report PATCH and stored CNN status**

Add `ReportStatusPatch`. Implement `update_status`:  load report, if missing return None, set `status` and `updatedAt`, persist. Endpoint: `OfficerAuth`, 404 if missing, 400 if status not in the writable set, else return the report including CNN/HITL overlay from `get_report`.

Change `get_report` so it still attaches `cnn` / `cnnReview` / `needsReview` but does **not** overwrite stored `rejected` or `closed`. Stored status is the source of truth for GET.

On `cnn_service.accept_results`, after storing each result, call `report_service.apply_cnn_status(report_id)` so queued reports become `analyzed` unless already `rejected` or `closed`.

Bump FastAPI `app.version` / description to `0.1.3` in `app/main.py`.

- [ ] **Step 4: Run `pytest tests/test_triage.py tests/test_cnn.py tests/test_reports.py tests/test_auth.py -q`**  
Expected: PASS. Fix any GET-report assertions that still assume read-time status overlay from `queued` to `analyzed` without CNN ingest persisting it.

- [ ] **Step 5: Commit only if the user asks**

---

### Task 4: Backend alert status PATCH and rebuild preservation

**Files:**
- Modify: `dengue-backend/app/models/alert.py`, `dengue-backend/app/services/alert_service.py`, `dengue-backend/app/api/endpoints/alerts.py`, `dengue-backend/tests/test_alerts_from_forecasts.py`
- Test: `dengue-backend/tests/test_triage.py`

**Interfaces:**
- Consumes: Task 3 test file; `alert_service.rebuild_from_forecasts`; forecast ingest
- Produces: `AlertStatus` enum; `Alert.status` default `active`; `Alert.acknowledgedAt` / `resolvedAt` optional; `AlertStatusPatch`; `alert_service.update_status(alert_id: UUID, status: AlertStatus) -> Alert | None`; `rebuild_from_forecasts` copies previous `status` and timestamps when the rebuilt alert id matches

- [ ] **Step 1: Add failing tests to `tests/test_triage.py`**

```python
def test_forecast_alert_defaults_to_active(client, auth_headers, officer_headers):
    # ingest one very_high COL 14-day forecast with generatedAt 2026-12-10T06:00:00Z
    alert = client.get("/v1/alerts", headers=officer_headers).json()["items"][0]
    assert alert["status"] == "active"
    assert alert["acknowledgedAt"] is None

def test_officer_can_acknowledge_alert(...):
    patched = client.patch(f"/v1/alerts/{alert_id}", headers=officer_headers, json={"status": "acknowledged"})
    assert patched.status_code == 200
    assert patched.json()["status"] == "acknowledged"
    assert patched.json()["acknowledgedAt"]

def test_citizen_patch_alert_returns_403(...):
    assert response.status_code == 403

def test_rebuild_preserves_acknowledged_status(...):
    # acknowledge, re-POST the same forecast batch (same generatedAt), GET alerts, same id still acknowledged
```

Also update `test_very_high_forecast_creates_critical_alert` to expect `status == "active"`.

- [ ] **Step 2: Run `pytest tests/test_triage.py tests/test_alerts_from_forecasts.py -q` and confirm FAIL**

- [ ] **Step 3: Implement alert fields, PATCH, and rebuild copy**

`AlertStatusPatch` only allows `active|acknowledged|resolved`.  
`update_status`: set `acknowledgedAt` to now when status becomes `acknowledged`; set `resolvedAt` to now when status becomes `resolved`; clear the other timestamp when returning to `active`.  
Load old JSON rows missing `status` as `active`.  
`rebuild_from_forecasts`: build new list as today, then for each new alert if an old alert has the same `id`, copy `status`, `acknowledgedAt`, `resolvedAt`. Persist JSON and Postgres through the existing alerts payload.  
Do not add `GET /alerts?status=`. Web keeps client-side status filtering.  
PATCH `/alerts/{alertId}` uses `OfficerAuth`.

- [ ] **Step 4: Run `pytest tests/test_triage.py tests/test_alerts_from_forecasts.py tests/test_alerts_and_delivery.py -q`**  
Expected: PASS

- [ ] **Step 5: Commit only if the user asks**

---

### Task 5: Demo seed without dengue-ml

**Files:**
- Create: `dengue-backend/app/services/demo_seed.py`, `dengue-backend/scripts/seed_demo.py`, `dengue-backend/scripts/__init__.py` if the package import needs it, `dengue-backend/tests/test_demo_seed.py`
- Modify: `dengue-backend/app/core/config.py`, `dengue-backend/app/main.py` lifespan, `dengue-backend/.env.example`, `dengue-backend/README.md`, `dengue-backend/tests/conftest.py` (`DENGUE_SEED_DEMO` off)

**Interfaces:**
- Consumes: `report_service.create_report`, `cnn_service.accept_results`, forecast ingest / `forecasting_service` store + `alert_service.rebuild_from_forecasts`
- Produces: `seed_demo_hub() -> bool` returning `False` when reports already exist and `True` when it wrote seed data; CLI `python -m scripts.seed_demo`; setting `seed_demo: bool` from `DENGUE_SEED_DEMO` default `false`

Locked seed values:
- Reports: `COL` 6.9271,79.8612; `GAM` 6.9990,79.9500; `KAL` 6.5854,79.9607; `KAN` 7.2906,80.6337. Placeholder 32×32 PNG. Notes name the district. `photoUrl` is the backend media URL.
- CNN `modelVersion` `demo-seed-cnn`: COL `breeding_likely` 0.85; GAM `uncertain` 0.55; KAL `breeding_unlikely` 0.70; KAN `breeding_likely` 0.40.
- Forecast batch `modelVersion` `demo-seed-forecast`, **fixed** `generatedAt` `2026-12-18T06:00:00Z`, all 25 `DistrictCode`s at `horizonDays` 14: `COL` `very_high`, `GAM` `high`, remaining districts `moderate`. Incidence can be `10.0` except COL `90.0` and GAM `50.0`.
- After forecast store, call `alert_service.rebuild_from_forecasts()`.

- [ ] **Step 1: Write failing tests in `tests/test_demo_seed.py`**

```python
def test_seed_demo_populates_empty_hub(client, officer_headers):
    from app.services.demo_seed import seed_demo_hub
    assert seed_demo_hub() is True
    reports = client.get("/v1/reports", headers=officer_headers).json()["items"]
    assert len(reports) == 4
    assert {r["districtCode"] for r in reports} == {"COL", "GAM", "KAL", "KAN"}
    assert all("/media/reports/" in (r["photoUrl"] or "") for r in reports)
    forecasts = client.get("/v1/forecasts?horizonDays=14", headers=officer_headers).json()["items"]
    assert any(f["districtCode"] == "COL" and f["riskLevel"] == "very_high" for f in forecasts)
    alerts = client.get("/v1/alerts", headers=officer_headers).json()["items"]
    assert any(a["level"] == "critical" for a in alerts)
    assert any(a["level"] == "warning" for a in alerts)

def test_seed_demo_is_noop_when_reports_exist(...):
    assert seed_demo_hub() is True
    assert seed_demo_hub() is False
    assert client.get("/v1/reports", headers=officer_headers).json()["pagination"]["total"] == 4
```

- [ ] **Step 2: Run `pytest tests/test_demo_seed.py -q` and confirm FAIL** (import or empty hub)

- [ ] **Step 3: Implement seeder, CLI, and optional startup**

`seed_demo_hub` runs in-process (no user JWT on `/internal/ml/*`). Create reports through `report_service.create_report`. Submit CNN via `cnn_service.accept_results` then `apply_cnn_status`. Store the forecast batch the same way ingest does, then rebuild alerts.  
`scripts/seed_demo.py` calls `reload_hub_stores()` then `seed_demo_hub()` and prints whether it seeded.  
Lifespan: after `reload_hub_stores()`, if `get_settings().seed_demo` and reports store is empty, call `seed_demo_hub()`.  
`.env.example`: `DENGUE_SEED_DEMO=false`. README documents `python -m scripts.seed_demo` and the flag. Autouse fixture sets `DENGUE_SEED_DEMO` false so other tests stay empty-hub.

- [ ] **Step 4: Run `pytest tests/test_demo_seed.py tests/test_triage.py -q` then full `pytest -q`**  
Expected: PASS

- [ ] **Step 5: Pin `dengue-backend/README.md` to tag `v0.1.3`. Commit only if the user asks**

---

### Task 6: Web live maps, adapters, and triage PATCHes

**Files:**
- Create: `dengue-web/lib/report-map.ts`, `dengue-web/tests/report-adapter.test.ts`, `dengue-web/tests/report-map.test.ts`
- Modify: `dengue-web/lib/report-adapter.ts`, `dengue-web/lib/alert-adapter.ts`, `dengue-web/lib/api.ts`, `dengue-web/components/maps/BreedingAreasMap.tsx`, `dengue-web/components/reports/ReportStatusPanel.tsx`, `dengue-web/app/maps/breeding/page.tsx`, `dengue-web/app/maps/page.tsx`, `dengue-web/app/forecast/[district]/page.tsx`, `dengue-web/package.json`, `dengue-web/.github/workflows/ci.yml`, `dengue-web/tests/alert-adapter.test.ts`, `dengue-web/README.md`

**Interfaces:**
- Consumes: live `GET /reports`, `PATCH /reports/{id}`, `PATCH /alerts/{id}`; `isMockMode()`; `fetchReports`
- Produces: `STATUS_MAP.analyzed === "verified"`; `openApiAlertToAlert` copies `status`; `REPORT_MAP_RADIUS_METERS = 80`; `citizenReportToBreedingArea(report: CitizenReport): BreedingArea`; live `fetchBreedingAreas` uses reports; live `updateReportStatus` / `updateAlertStatus` PATCH the API

Status mapping for live PATCH bodies:
- UI `under_review` → `analyzing`
- UI `verified` → `analyzed`
- UI `resolved` → `closed`
- UI `dismissed` → `rejected`
- UI `pending` is not sent
- UI `action_dispatched` is mock-only

Map risk:
- `breeding_likely` and confidence `>= 0.7` → `very_high` if confidence `>= 0.85`, else `high`
- `uncertain` → `moderate`
- otherwise `low`
- report status `dismissed` or `resolved` → breeding status `cleared`; else `active`
- `radiusMeters` = `80`
- `habitatType` may be the dummy `"stagnant_water"`; live map hides habitat and larval filters when `liveFromReports` is true
- `larvalIndex` = `0` in live mapping; live UI does not show it

- [ ] **Step 1: Write failing web tests**

`tests/report-adapter.test.ts`:
```typescript
assert.equal(openApiReportToCitizenReport({ ...base, status: "analyzed" }).status, "verified");
assert.equal(openApiReportToCitizenReport({ ...base, status: "analyzing" }).status, "under_review");
```

`tests/alert-adapter.test.ts` add:
```typescript
const acked = openApiAlertToAlert({ id: "a-3", level: "warning", title: "t", message: "m", createdAt: "2026-12-18T06:00:00Z", status: "acknowledged", acknowledgedAt: "2026-12-18T07:00:00Z" });
assert.equal(acked.status, "acknowledged");
```
Existing tests that omit `status` must still map to `active`.

`tests/report-map.test.ts`:
```typescript
const area = citizenReportToBreedingArea(report);
assert.equal(area.lat, report.lat);
assert.equal(area.radiusMeters, 80);
assert.equal(area.districtId, "COL");
```

Add the new test files to `package.json` `npm test` and keep CI running `npm test`.

- [ ] **Step 2: Run `npm test` in dengue-web and confirm FAIL**

- [ ] **Step 3: Implement adapters, live API, map, and triage UI**

`fetchBreedingAreas`: mock path unchanged. Live path: `fetchReports({ districtId })`, map with `citizenReportToBreedingArea`, then filter by `params.status` using breeding status `active|cleared` if provided.  
`updateReportStatus` live: map UI status to OpenAPI and `PATCH /reports/{id}` with `{status}`; re-fetch or adapt the returned OpenAPI report.  
`updateAlertStatus` live: `PATCH /alerts/{id}` with OpenAPI alert status (`acknowledged` / `resolved` / `active`).  
`OpenApiAlert` type gains `status`, `acknowledgedAt`, `resolvedAt`. Missing status → `active`.  
`ReportStatusPanel`: when `!isMockMode()`, hide Dispatch PHI; Under Review / Verify / Resolve / Dismiss send the mapped statuses. Do not send `assignedUnit` or notes to the API.  
`BreedingAreasMap`: add optional `liveFromReports?: boolean`; when true, hide habitat select and larval copy. Breeding page, maps hub breeding tab, and district forecast breeding list pass `liveFromReports={!isMockMode()}`. Live breeding page stat cards: Active = not cleared; Cleared = cleared; hide or zero the “Under Treatment” mock card in live mode (show cleared/active only).  
README pin `v0.1.3`.

- [ ] **Step 4: Run `npm test` and `npm run typecheck` in dengue-web**  
Expected: PASS

- [ ] **Step 5: Browser-check live mode with backend seed**  
Start backend with `DENGUE_SEED_DEMO=true` on an empty hub. Web `NEXT_PUBLIC_USE_MOCK_DATA=false`. Officer login. Confirm `/maps/breeding` shows seeded report circles, report triage persists after reload, alert acknowledge persists after reload, mock mode still works without login. If browser tools are unavailable, curl the PATCHes and say what was not visually verified.

- [ ] **Step 6: Commit only if the user asks**

---

### Task 7: Mobile and ML pin text

**Files:**
- Modify: `dengue-mobile/README.md`, `dengue-ml/README.md`

**Interfaces:**
- Consumes: tag `v0.1.3`
- Produces: both READMEs cite `v0.1.3` instead of `v0.1.2`

- [ ] **Step 1: Update pin links and ADR 013/014 references in both READMEs**
- [ ] **Step 2: Confirm neither README still pins consumers to `v0.1.2` as the current contract**
- [ ] **Step 3: Commit only if the user asks**

---

## Self-review notes

- Spec contract, backend persistence, seed, web maps/PATCHes, mock-mode preservation, and pins each have a task.
- Builder leftovers locked here: radius `80`, no `GET /alerts?status=`, CLI `python -m scripts.seed_demo`, seed districts COL/GAM/KAL/KAN, fixed forecast timestamp `2026-12-18T06:00:00Z`.
- `get_report` must stop clobbering officer `closed`/`rejected`; CNN ingest persists `analyzed` instead of relying only on a read overlay.
- Commits stay gated on the user asking.
