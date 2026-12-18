# Integration guide

## Contract source of truth

- OpenAPI: `openapi/openapi.yaml` (version in `info.version`)
- Constants: `constants/*.json`
- JSON Schemas: `schemas/*.schema.json` (mirrors key OpenAPI components)
- Packages: `packages/ts` (`@dengue-aware/shared`) and `packages/python` (`dengue_shared`) for shared enums/types when codegen is not used yet

Pin a **git tag or commit SHA** of `dengue-shared` in each consumer. Do not track `main` loosely.

## Who calls what

| From | To | Via |
|------|----|-----|
| `dengue-mobile` | `dengue-backend` | Public paths (`/reports`, `/alerts`, …) |
| `dengue-web` | `dengue-backend` | Public paths (`/forecasts`, `/reports`, `/alerts`, …) |
| `dengue-ml` | `dengue-backend` | Internal paths (`/internal/ml/*`) with service auth |
| web / mobile / ML | `dengue-backend` | `GET /media/reports/{id}/photo` for `photoUrl` bytes |
| `dengue-backend` | S3 | Photo storage (bucket layout is not part of this OpenAPI file) |

Clients never talk to S3 or `dengue-ml` directly.

## Suggested update order

1. Change `openapi/openapi.yaml` (+ constants/schemas if enums change).
2. Tag a release in `dengue-shared` (e.g. `v0.1.3`).
3. Implement and deploy `dengue-backend`.
4. Bump the pinned version in web/mobile, regenerate clients, ship.
5. Point `dengue-ml` at the same tag for internal payload shapes.

## Client generation

- Web / mobile: generate TypeScript (or platform) clients from the tagged OpenAPI file.
- Backend: implement routes and Pydantic/models to match the same file.
- Prefer codegen over hand-copied types.
- Until codegen is wired: pin `packages/ts` or `packages/python` for enums/constants only (not full API clients).

## Auth

- `bearerAuth` — end users (web, mobile).
- `serviceAuth` — `dengue-ml` → backend internal endpoints.

Intended roles (citizen / officer / ML service): see [`../CONTRIBUTING.md`](../CONTRIBUTING.md).

## How to pin this repo (recommended)

Until automated packaging exists:

1. Tag releases on `dengue-shared` (`v0.1.0`, `v0.1.1`, …).
2. In each consumer, record the pinned tag under **Pinned contract** in that repo’s README.
3. Generate or copy clients from that tag’s `openapi/openapi.yaml`.
4. Use `packages/ts` or `packages/python` only for shared enums/constants — not as a substitute for the full API.

Do not track floating `main` of `dengue-shared` in production builds.

## Privacy & artifacts

- Citizen photos: S3 via backend only — never commit image binaries to git.
- ML weights and raw surveillance dumps: stay out of git; use ignored paths (`models/`, `data/raw/`, etc.).
- Sample data only in designated sample folders, anonymized.

## Collaboration pointer

Team ownership, branch names, and handoff checklist: [`../CONTRIBUTING.md`](../CONTRIBUTING.md).
