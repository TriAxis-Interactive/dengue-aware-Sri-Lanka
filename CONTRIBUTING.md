# Contributing & collaboration guide

Instructions for working across the Dengue Early-Warning repos before and during teamwork.
**Do not change contracts or shared file layouts without following this guide.**

## People

| GitHub | Primary repos | Also touches |
|--------|---------------|--------------|
| **ashmax77** | `dengue-ml`, ML side of `dengue-backend` | Contract changes in `dengue-shared` (with review) |
| **ssg1113** | `dengue-web`, `dengue-mobile`, public/UI side of `dengue-backend` | Pins `dengue-shared`; does not invent API fields |

Detailed backend file ownership: see `dengue-backend/README.md`.

## Current status (scaffold)

Most application files are **intentional empty stubs**. That is expected.

- Do **not** delete the folder tree to “clean up.”
- Do **not** rewrite OpenAPI casually to match a UI mock.
- Implement behind your ownership lines; keep shapes aligned with `openapi/openapi.yaml` **v0.1.0** (bump version when the contract changes).

## Before you start coding in a consumer repo

1. Read this file and [`docs/integration.md`](docs/integration.md).
2. Pin a **tag or commit SHA** of `dengue-shared` (do not float on `main` for long).
3. Use only **public** API paths from web/mobile; use only **`/internal/ml/*`** from ML.
4. Copy `.env.example` → `.env` locally. Never commit `.env` or real secrets.
5. Prefer a short-lived branch; open a PR into `main`.

## Branch naming

| Area | Pattern | Example |
|------|---------|---------|
| ML / internal backend | `backend/ml-<topic>` | `backend/ml-cnn-ingest` |
| Public / UI backend | `backend/public-<topic>` | `backend/public-reports-api` |
| Web | `web/<topic>` | `web/forecast-map` |
| Mobile | `mobile/<topic>` | `mobile/camera-report` |
| Shared contract | `shared/contract-<topic>` | `shared/contract-alert-fields` |
| ML training | `ml/<topic>` | `ml/lgbm-baseline` |

## Contract change rules (`dengue-shared`)

1. Propose the OpenAPI / constants / schema change in a PR.
2. Bump `info.version` in `openapi/openapi.yaml` when the public or internal contract changes.
3. Update matching `constants/*`, `schemas/*`, and `packages/*` enums in the **same** change when values change.
4. Tag a release (e.g. `v0.1.1`) after merge.
5. **Then** backend implements; **then** web/mobile bump pin and regenerate clients.

**Do not** add response fields only in the UI. **Do not** have ML post JSON that is not described under `/internal/ml/*`.

## Recommended pin method (until tooling exists)

Keep it simple and reversible:

1. Note the `dengue-shared` git tag (or SHA) in each consumer README under “Pinned contract.”
2. For TypeScript apps: copy or codegen from that tag’s `openapi/openapi.yaml` into the app (or depend on `packages/ts` for enums only).
3. For Python ML/backend: depend on enums from `packages/python` or duplicate only what OpenAPI already defines — do not invent parallel enums.

When the team is ready, switch to a single codegen script; the OpenAPI file remains the source of truth.

## Auth roles (intended — implement later in backend)

| Role | Used by | Auth scheme | May call |
|------|---------|-------------|---------|
| Citizen | `dengue-mobile` | `bearerAuth` (user JWT) | `POST/GET /reports`, `GET /alerts`, health |
| Officer | `dengue-web` | `bearerAuth` (user JWT) | Forecasts, reports, CNN read, alerts, health |
| ML service | `dengue-ml` | `serviceAuth` | `/internal/ml/*` only |

Web and mobile never receive service tokens. ML never uses citizen/officer JWTs for internal routes.

## Secrets & privacy

- **Never commit:** `.env`, cloud keys, JWT secrets, real citizen photos, full surveillance datasets, trained weight files.
- Photos live in **S3** via backend only.
- If you need fixtures: tiny anonymized samples under paths already meant for samples (e.g. `dengue-ml/data/sample`), not production extracts.

## Files that need a heads-up before editing (`dengue-backend`)

Coordinate with the other person before changing:

- `app/main.py`
- `app/api/deps.py`
- `app/core/config.py`
- `app/core/security.py`
- `requirements.txt` / `Dockerfile`
- Any future DB migration

## Handoff checklist (owner: ashmax77 before inviting collaborator)

- [ ] Teammate has GitHub access to all five repos
- [ ] Each repo README states owner + scaffold status
- [ ] `dengue-backend/README.md` ownership table is agreed
- [ ] `.gitignore` ignores `.env`, deps, artifacts (see each repo)
- [ ] `.env.example` lists placeholder variable names (no real secrets)
- [ ] This `CONTRIBUTING.md` and `docs/integration.md` are readable
- [ ] OpenAPI `v0.1.0` is the agreed starting contract (or a newer tagged version)
- [ ] Branch protection on `main` enabled if possible (GitHub settings — outside this repo)

## What not to break

- Do not restructure folders just for preference.
- Do not empty or replace `openapi/openapi.yaml` without a versioned PR.
- Do not point web/mobile at S3 or `dengue-ml` directly.
- Do not merge long-lived branches that both edit `main.py` / `config.py` without rebasing often.
