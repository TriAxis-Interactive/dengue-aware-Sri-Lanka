# Non-ML Product Loop Implementation Plan

> **For agentic workers:** Implement task-by-task. Do not commit unless the user asks.

**Goal:** Finish hub, auth, alerts, persistence, web, and mobile work that does not wait on dengue-ml completion.

**Architecture:** Shared OpenAPI remains the contract. Backend is the hub. Web and mobile call only public backend routes. JSON stores remain the local default; Postgres is opt-in. ML training and weekly cron stay out of scope.

**Tech Stack:** FastAPI, PyJWT or equivalent, Postgres/SQLAlchemy or psycopg, Next.js, Expo, GitHub Actions.

**Spec:** `dengue-shared/docs/superpowers/specs/2026-12-16-non-ml-product-loop-design.md`

## Global Constraints

- Work on each nested repo’s `main`.
- Do not invent API fields outside the tagged OpenAPI.
- Keep `GET /media/reports/{reportId}/photo` unauthenticated.
- Keep `/internal/ml/*` on `serviceAuth` only.
- Do not commit secrets.
- Do not implement weekly ML ingest, walk-forward, or ML photo-fetch changes.
- Backend validation errors stay HTTP 400 `validation_error`.
- Do not commit unless the user asks.

## Review Focus

- Login with a missing password returns 400, not a token.
- Citizen JWT on `GET /forecasts` returns 403.
- Officer JWT on `/internal/ml/forecasts` returns 401/403; service token still works.
- Live web alerts render backend `critical`/`warning` rows; mock mode still shows demo alerts without login.
- Offline queue still submits after the original camera cache URI is gone, using the durable copied photo.

---

### Task 1: Tag v0.1.1 and pin consumers to it

**Files:**
- Modify: `dengue-backend/README.md`, `dengue-web/README.md`, `dengue-mobile/README.md`, `dengue-ml/README.md`, `dengue-backend/app/main.py`
- Test: none beyond `git tag` / README pin text

**Interfaces:**
- Consumes: current shared `main` at OpenAPI `0.1.1`
- Produces: git tag `v0.1.1` on dengue-shared; consumer docs pin `v0.1.1`

- [ ] **Step 1: Confirm shared main is clean and OpenAPI version is 0.1.1**
- [ ] **Step 2: Create annotated tag `v0.1.1` and push it**
- [ ] **Step 3: Update consumer README pins and backend OpenAPI description from v0.1.0 to v0.1.1**
- [ ] **Step 4: Verify `git ls-remote --tags origin` shows `v0.1.1`**

---

### Task 2: OpenAPI 0.1.2 login contract

**Files:**
- Modify: `dengue-shared/openapi/openapi.yaml`, `dengue-shared/README.md`, `dengue-shared/CONTRIBUTING.md`, `dengue-shared/docs/integration.md`
- Create: `dengue-shared/docs/decisions/013-openapi-v0.1.2-login.md`, `dengue-shared/schemas/auth-login.schema.json`
- Test: YAML parse asserts `POST /auth/login` and version `0.1.2`

**Interfaces:**
- Consumes: v0.1.1 paths
- Produces: `LoginRequest {username, password}`, `LoginResponse {accessToken, tokenType, role, expiresIn}`

- [ ] **Step 1: Write a failing parse check that `info.version == "0.1.2"` and `/auth/login` exists**
- [ ] **Step 2: Add login path/schemas, bump version, document ADR 013**
- [ ] **Step 3: Re-run the parse check and expect pass**
- [ ] **Step 4: Tag and push `v0.1.2` after the contract lands on shared main**
- [ ] **Step 5: Update backend/web/mobile/ML pins from `v0.1.1` to `v0.1.2`**

---

### Task 3: Backend login and JWT enforcement

**Files:**
- Modify: `dengue-backend/requirements.txt`, `app/core/config.py`, `app/core/security.py`, `app/api/deps.py`, `app/main.py`, public routers, `.env.example`, `README.md`
- Create: `app/api/endpoints/auth.py`, `app/models/auth.py`, `tests/test_auth.py`
- Test: `tests/test_auth.py`

**Interfaces:**
- Consumes: `JWT_SECRET`, `JWT_ALGORITHM`, `OFFICER_*`, `CITIZEN_*`
- Produces: `create_access_token(sub, role) -> str`, `require_user_auth`, `require_officer_auth`

- [ ] **Step 1: Write failing tests**
  - `test_login_officer_returns_bearer_token`
  - `test_login_missing_password_returns_400`
  - `test_forecasts_without_token_returns_401`
  - `test_citizen_forecasts_returns_403`
  - `test_citizen_can_post_report`
  - `test_media_photo_still_unauthenticated`
  - `test_internal_ml_rejects_officer_jwt`
- [ ] **Step 2: Run `pytest tests/test_auth.py -q` and confirm FAIL**
- [ ] **Step 3: Implement login + deps and protect public routers per the spec table**
- [ ] **Step 4: Update existing backend tests to send officer/citizen tokens where routes are now protected**
- [ ] **Step 5: Run full `pytest -q` and expect PASS**

---

### Task 4: Web and mobile login

**Files:**
- Modify: `dengue-web/lib/api.ts`, `dengue-web/app/layout.tsx`, `dengue-web/.env.example`, `dengue-web/README.md`
- Create: `dengue-web/app/login/page.tsx`
- Modify: `dengue-mobile/src/services/api.ts`, `dengue-mobile/App.tsx`, `dengue-mobile/.env.example`, `dengue-mobile/README.md`
- Create: `dengue-mobile/src/screens/LoginScreen.tsx`, `dengue-mobile/src/services/auth.ts`
- Test: `dengue-mobile/tests/api.test.ts`; web typecheck

**Interfaces:**
- Consumes: `POST /auth/login`
- Produces: stored access token; live requests send `Authorization: Bearer`

- [ ] **Step 1: Write failing mobile test that login stores token and later requests send it**
- [ ] **Step 2: Implement mobile citizen login; stop calling `GET /forecasts`**
- [ ] **Step 3: Implement web officer login; require it only when `NEXT_PUBLIC_USE_MOCK_DATA=false`**
- [ ] **Step 4: Run mobile tests and `npm run typecheck` in web**
- [ ] **Step 5: Browser-check live login redirect and mock dashboard without login**

---

### Task 5: Live alerts from forecasts

**Files:**
- Modify: `dengue-backend/app/api/endpoints/alerts.py`, forecast ingest path, `tests/test_alerts_and_delivery.py`
- Create: `dengue-backend/app/services/alert_service.py`, `tests/test_alerts_from_forecasts.py`
- Modify: `dengue-web/lib/api.ts`, alerts adapter if needed
- Test: backend alert tests; web live mapping test if a runner is added in Task 7

**Interfaces:**
- Consumes: latest `ForecastBatch`
- Produces: `alert_service.rebuild_from_forecasts()` and filtered `GET /alerts`

- [ ] **Step 1: Write failing test that ingesting a `very_high` forecast makes `GET /alerts` return one `critical` item**
- [ ] **Step 2: Implement rebuild-on-ingest and filtered list**
- [ ] **Step 3: Bind web live `fetchAlerts` to `GET /alerts`; keep mock alerts in mock mode**
- [ ] **Step 4: Run backend tests and browser-check live alerts page**

---

### Task 6: Postgres, Docker, CI

**Files:**
- Modify: `dengue-backend/requirements.txt`, `app/core/config.py`, hub services, `.env.example`, `Dockerfile`, `README.md`
- Create: `dengue-backend/app/services/db.py`, `.github/workflows/ci.yml` in backend, web, and mobile
- Test: `tests/test_postgres_store.py` skipped unless `DATABASE_URL` is set; JSON tests still pass with URL unset

**Interfaces:**
- Consumes: `DATABASE_URL` optional
- Produces: same service method signatures; Docker image starts uvicorn

- [ ] **Step 1: Write failing test that JSON mode still persists reports after restart with `DATABASE_URL` unset**
- [ ] **Step 2: Add Postgres adapter used only when `DATABASE_URL` is set**
- [ ] **Step 3: Fill Dockerfile and add CI workflows**
- [ ] **Step 4: Run backend pytest; `docker build` if Docker is available**

---

### Task 7: Web district alignment and tests

**Files:**
- Modify: `dengue-web/lib/mock-data.ts`, report/forecast pages, filters, maps
- Create: `dengue-web` test script and adapter tests
- Test: district id `COL` rather than `colombo` in mock reports/forecasts

**Interfaces:**
- Consumes: `DISTRICT_META[].code`
- Produces: UI `districtId` values equal to OpenAPI district codes

- [ ] **Step 1: Write failing test that mock Colombo report `districtId` is `COL`**
- [ ] **Step 2: Convert mock ids, filters, and links to district codes**
- [ ] **Step 3: Add `npm test` and run it plus typecheck**
- [ ] **Step 4: Browser-check reports filter and forecast link**

---

### Task 8: Mobile README, assets, durable queue, notifications

**Files:**
- Modify: `dengue-mobile/README.md`, `app.json`, `src/services/offlineQueue.ts`, `src/services/offlineQueueCore.ts`, `package.json`
- Create: `assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash.png`, `src/services/notifications.ts`, queue durability tests
- Test: `tests/offlineQueue.test.ts`

**Interfaces:**
- Consumes: captured photo URI
- Produces: durable file URI stored on `QueuedReport.payload.photo.uri`

- [ ] **Step 1: Write failing test that enqueue copies the photo and flush still finds the durable URI**
- [ ] **Step 2: Copy queued photos into document storage**
- [ ] **Step 3: Add local notifications for queued / synced / failed**
- [ ] **Step 4: Add icon/splash assets and rewrite README**
- [ ] **Step 5: Run mobile tests**

---

### Task 9: Verify backend-only photo serving

**Files:**
- Test: `dengue-backend/tests/test_s3_photos.py`, `tests/test_alerts_and_delivery.py`

**Interfaces:**
- Consumes: existing media route
- Produces: verification evidence only

- [ ] **Step 1: Run S3/media tests**
- [ ] **Step 2: Confirm pending CNN jobs expose HTTP `photoUrl` and no `s3Key`**
- [ ] **Step 3: Fix only if verification fails**
