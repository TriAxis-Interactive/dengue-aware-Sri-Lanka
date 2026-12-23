# Non-ML product loop design

Date: 2026-12-16

## Intent

Finish the product work that does not wait on `dengue-ml` completing weekly training, walk-forward, or production cron. Backend stays the hub. Web and mobile keep talking only to the backend. Shared OpenAPI stays the contract.

The user asked to implement, in order:

1. Tag `v0.1.1` and pin consumers
2. JWT and login
3. Live alerts
4. Postgres, Docker, CI
5. Web district alignment and tests
6. Mobile README, assets, notifications, durable queued photos
7. Backend-only photo serving (already in place; verify only)

Login requires a contract bump. The user chose OpenAPI `0.1.2` with `POST /auth/login`.

## Goals

- Consumers pin a tagged contract, not floating `main`.
- Officers and citizens can log in and call protected public routes with a JWT.
- Web alerts bind to live `GET /alerts` instead of mock data.
- Hub stores can use Postgres when configured, with JSON remaining the local default.
- Backend is container-runnable and the app repos have CI.
- Web district identifiers match OpenAPI `DistrictCode` values such as `COL`.
- Mobile docs, icons, queued-photo durability, and local notifications match the implemented app.

## Non-goals

- Weekly ML ingest, walk-forward on `dengue-ml` `main`, the [forecast holdout](../../decisions/009-walk-forward-holdout-protocol.md), or stopping ML S3 photo fetch.
- Mock-only web routes: `/dashboard/summary`, `/maps/breeding-areas`, report/alert status PATCHes.
- Production user directory, password reset, OAuth, or refresh-token rotation.
- Remote push delivery (FCM/APNs). Notifications in this pass are local device notifications.
- Replacing S3 photo storage.

## Constraints

- Nested repos: `dengue-shared`, `dengue-backend`, `dengue-web`, `dengue-mobile`, `dengue-ml`. Work on each repo’s `main`.
- Contract rule: change OpenAPI, tag, then consumers implement and pin.
- `GET /media/reports/{reportId}/photo` stays unauthenticated so image tags and ML can download `photoUrl`.
- `/internal/ml/*` keeps `serviceAuth`. User JWTs must not open those routes. Service tokens must not open officer/citizen routes.
- Do not commit secrets. `.env.example` gets placeholder names only.
- Do not edit `dengue-ml` except README/pin text needed to consume the tagged contract.
- Existing backend tests map FastAPI validation errors to HTTP 400 `validation_error`.

## Approaches considered

### Login contract

- **Chosen:** bump shared OpenAPI to `0.1.2` with `POST /auth/login`, tag `v0.1.2`, then implement backend and app login.
- Backend-only login without a contract change: rejected because consumers must not invent API fields.
- Env-seeded tokens with no login screens: rejected because the user asked for JWT and login together.

### Alert producer

- **Chosen:** derive alerts from the latest stored forecast batch. No new public write API.
- Manual alert CRUD: rejected; not in the current OpenAPI and not requested.
- Keep mock alerts until ML cron exists: rejected; forecasts already land on the backend after a manual publish.

### Persistence

- **Chosen:** Postgres when `DATABASE_URL` is set; JSON files otherwise. Public response shapes stay the same.
- Postgres-only: rejected because local/dev currently runs without a database.

### Notifications

- **Chosen:** local notifications for queue/sync events via Expo.
- Remote push: deferred; needs device tokens and a backend producer.

## Design

### 1. Tag `v0.1.1` and pin consumers

Tag current `dengue-shared` `main` as `v0.1.1` and push the tag. Update pin text in backend, web, mobile, and ML READMEs from `v0.1.0` to `v0.1.1` where they describe the HITL/media surface. After login work, the live pin becomes `v0.1.2`.

### 2. JWT and login (`0.1.2`)

OpenAPI `0.1.2` adds:

- `POST /auth/login` with `security: []`
- request: `{ "username": string, "password": string }`
- response: `{ "accessToken": string, "tokenType": "Bearer", "role": "citizen" | "officer", "expiresIn": integer }`

Local users come from env placeholders:

- `OFFICER_USERNAME` / `OFFICER_PASSWORD`
- `CITIZEN_USERNAME` / `CITIZEN_PASSWORD`

JWT uses existing `JWT_SECRET` and `JWT_ALGORITHM`. Claims: `sub`, `role`, `exp`. Default lifetime: 12 hours.

Public route access:

| Route | Auth |
|-------|------|
| `GET /health`, `GET /ready`, `GET /media/reports/{id}/photo`, `POST /auth/login` | none |
| `POST /reports`, `GET /reports`, `GET /reports/{id}`, `GET /reports/{id}/cnn`, `GET /alerts` | citizen or officer JWT |
| `GET /forecasts`, `GET /forecasts/{districtCode}`, `POST /reports/{id}/cnn-review` | officer JWT |
| `/internal/ml/*` | `serviceAuth` only |

Citizen JWTs cannot read forecasts. Mobile home must stop calling forecast routes and keep report/status UI.

Web gets an officer login page. When live backend mode is on (`NEXT_PUBLIC_USE_MOCK_DATA=false`), unauthenticated dashboard routes redirect to login. Mock mode stays reachable without login so the demo UI does not need a running API. Token stays in `localStorage` key `dengue_auth_token` and is sent as `Authorization: Bearer` in live mode.

Mobile gets a citizen login screen before the reporting flow. Token is stored in AsyncStorage and attached by the existing API helper.

Failed login returns 401. Missing/invalid JWT on a protected route returns 401. Wrong role returns 403.

### 3. Live alerts

When a forecast batch is ingested, rebuild the alert list from that batch:

- `riskLevel=very_high` → alert `level=critical`
- `riskLevel=high` → alert `level=warning`
- other risk levels produce no alert

Each alert uses a stable id derived from district + horizon + generatedAt, `districtCode`, title/message naming the district and horizon, and `createdAt` from the forecast `generatedAt`. `GET /alerts` reads this store, with existing district/level/pagination filters.

Web live mode (`NEXT_PUBLIC_USE_MOCK_DATA=false`) calls `GET /alerts` and maps OpenAPI alert levels onto the existing alerts page. Mock mode keeps demo alerts.

### 4. Postgres, Docker, CI

- Add `DATABASE_URL`. Empty → current JSON hub. Set → Postgres tables for reports, CNN pending/results, forecasts, HITL reviews, and alerts.
- Keep photo bytes in S3 or `UPLOAD_DIR`; Postgres stores metadata and `photoUrl`.
- Fill `dengue-backend/Dockerfile` for the FastAPI app.
- Add GitHub Actions: backend pytest, web typecheck, mobile unit tests. No deploy job in this pass.

### 5. Web district alignment and tests

Live and mock UI paths use OpenAPI district codes (`COL`, `GAM`, …) as ids. Display names stay human-readable. Forecast links from a report use the same code. Add web tests for district-code adapters and live alert mapping. Existing mock-only breeding/status APIs stay mock.

### 6. Mobile README, assets, notifications, durable queued photos

- Rewrite README to the implemented capture/submit/history/offline behavior and the current contract pin.
- Add `assets/icon.png`, adaptive icon, and splash image; point `app.json` at them.
- On enqueue, copy the photo into app document storage and persist that durable URI. Flush reads the durable file.
- Local notifications: queued while offline, and sync succeeded or failed.

### 7. Backend-only photo serving

Verify `photoUrl` remains a backend HTTP media URL, pending jobs omit `s3Key`, and media GET serves S3 or local bytes. No feature work unless verification fails.

## Decisions after builder check

- Citizen mobile may not call forecast routes. Forecasts stay officer-only.
- Web mock mode does not require login. Live mode does.

## Left to the builder

- Exact Postgres schema/migration tool, as long as API shapes stay unchanged.
- Exact alert title/message copy, as long as level, district, and horizon are present.
- Icon artwork, as long as it is original project branding and referenced by Expo config.
- CI runner OS and action versions.
- How mobile home looks after forecast reads are removed, as long as it no longer calls `GET /forecasts`.

## Order

Implement in the user-listed order. Do not start JWT until `v0.1.1` is tagged. Do not implement login clients until `0.1.2` is on shared `main` and tagged `v0.1.2`. Verify photo serving last.
