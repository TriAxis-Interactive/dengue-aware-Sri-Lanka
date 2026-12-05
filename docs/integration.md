# Integration guide

## Contract source of truth

- OpenAPI: `openapi/openapi.yaml` (version in `info.version`)
- Constants: `constants/*.json`
- JSON Schemas: `schemas/*.schema.json` (mirrors key OpenAPI components)

Pin a **git tag or commit SHA** of `dengue-shared` in each consumer. Do not track `main` loosely.

## Who calls what

| From | To | Via |
|------|----|-----|
| `dengue-mobile` | `dengue-backend` | Public paths (`/reports`, `/alerts`, …) |
| `dengue-web` | `dengue-backend` | Public paths (`/forecasts`, `/reports`, `/alerts`, …) |
| `dengue-ml` | `dengue-backend` | Internal paths (`/internal/ml/*`) with service auth |
| `dengue-backend` | S3 | Photo storage (not part of this OpenAPI file) |

Clients never talk to S3 or `dengue-ml` directly.

## Suggested update order

1. Change `openapi/openapi.yaml` (+ constants/schemas if enums change).
2. Tag a release in `dengue-shared` (e.g. `v0.1.0`).
3. Implement and deploy `dengue-backend`.
4. Bump the pinned version in web/mobile, regenerate clients, ship.
5. Point `dengue-ml` at the same tag for internal payload shapes.

## Client generation

- Web / mobile: generate TypeScript (or platform) clients from the tagged OpenAPI file.
- Backend: implement routes and Pydantic/models to match the same file.
- Prefer codegen over hand-copied types.

## Auth

- `bearerAuth` — end users (web, mobile).
- `serviceAuth` — `dengue-ml` → backend internal endpoints.
