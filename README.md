# dengue-shared

Shared contracts and documentation for the Dengue Early-Warning multi-repo system.

This repository is the single place for stable cross-cutting agreements. Backend, web, mobile, and ML stay independent but stay in sync by pinning versions of what lives here.

## Architecture

### Repository responsibilities

| Repo | Responsibility |
|------|----------------|
| `dengue-shared` | OpenAPI, constants, schemas, shared TS/Python helpers — **contracts only** |
| `dengue-backend` | Public + internal APIs; auth; S3 photo storage; orchestration hub |
| `dengue-mobile` | Citizen app — capture breeding-site photos and submit reports |
| `dengue-web` | Authority dashboard — forecasts, maps, reports, CNN results, alerts |
| `dengue-ml` | Train/run forecasting + CNN; publish **results only** via backend |
| **S3** | Object storage for citizen photos (accessed only through backend) |

### Color legend

| Color | Component |
|-------|-----------|
| Teal | `dengue-mobile` |
| Blue | `dengue-web` |
| Amber | `dengue-backend` (hub) |
| Slate | S3 photo storage |
| Green | `dengue-ml` |
| Violet | `dengue-shared` (contracts) |
| Coral | Surveillance files / cron inputs |

### System overview

```mermaid
flowchart TB
  SHARED["dengue-shared<br/>OpenAPI · constants · schemas"]

  MOBILE["dengue-mobile<br/>Citizen reporting"]
  WEB["dengue-web<br/>Authority dashboard"]
  BACKEND["dengue-backend<br/>API · auth · orchestration"]
  S3["S3<br/>Citizen photos"]
  ML["dengue-ml<br/>Forecast + CNN"]
  SURV["CSV / XLSX / PDF<br/>+ cron updates"]

  MOBILE -.->|pin contract| SHARED
  WEB -.->|pin contract| SHARED
  BACKEND -.->|implements| SHARED
  ML -.->|pin contract| SHARED

  MOBILE <-->|public HTTP| BACKEND
  WEB <-->|public HTTP| BACKEND
  BACKEND <-->|upload · signed URL| S3
  BACKEND <-->|internal /ml/*| ML
  SURV -->|train / retrain| ML

  classDef mobile fill:#CCFBF1,stroke:#0F766E,color:#134E4A,stroke-width:2px
  classDef web fill:#DBEAFE,stroke:#1D4ED8,color:#1E3A8A,stroke-width:2px
  classDef backend fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:2px
  classDef s3 fill:#E2E8F0,stroke:#475569,color:#1E293B,stroke-width:2px
  classDef ml fill:#DCFCE7,stroke:#15803D,color:#14532D,stroke-width:2px
  classDef shared fill:#EDE9FE,stroke:#7C3AED,color:#4C1D95,stroke-width:2px
  classDef surv fill:#FFEDD5,stroke:#EA580C,color:#7C2D12,stroke-width:2px

  class MOBILE mobile
  class WEB web
  class BACKEND backend
  class S3 s3
  class ML ml
  class SHARED shared
  class SURV surv
```

### End-to-end data workflows

Four separate flows (read top → bottom in each). Amber backend is always the hub — clients never talk to S3 or ML directly.

#### 1. Citizen photo report

```mermaid
flowchart LR
  A["dengue-mobile<br/>Citizen takes photo"] --> B["POST /reports<br/>photo + geo"]
  B --> C["dengue-backend<br/>validate + store meta"]
  C --> D["S3<br/>save image"]
  C --> E["201 Report<br/>submitted / queued"]
  E --> A
  C --> F["dengue-web<br/>GET /reports"]

  classDef mobile fill:#CCFBF1,stroke:#0F766E,color:#134E4A,stroke-width:2px
  classDef web fill:#DBEAFE,stroke:#1D4ED8,color:#1E3A8A,stroke-width:2px
  classDef backend fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:2px
  classDef s3 fill:#E2E8F0,stroke:#475569,color:#1E293B,stroke-width:2px
  classDef step fill:#FFF7ED,stroke:#C2410C,color:#7C2D12,stroke-width:1px

  class A mobile
  class F web
  class C backend
  class D s3
  class B,E step
```

#### 2. CNN breeding-site analysis

```mermaid
flowchart LR
  A["dengue-ml<br/>poll pending jobs"] --> B["GET /internal/ml<br/>/photos/pending"]
  B --> C["dengue-backend"]
  C --> D["S3<br/>signed photo URL"]
  D --> C
  C --> A
  A --> E["CNN inference"]
  E --> F["POST /internal/ml<br/>/cnn-results"]
  F --> C
  C --> G["dengue-web<br/>GET .../cnn"]
  C --> H["dengue-mobile<br/>updated status"]

  classDef mobile fill:#CCFBF1,stroke:#0F766E,color:#134E4A,stroke-width:2px
  classDef web fill:#DBEAFE,stroke:#1D4ED8,color:#1E3A8A,stroke-width:2px
  classDef backend fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:2px
  classDef s3 fill:#E2E8F0,stroke:#475569,color:#1E293B,stroke-width:2px
  classDef ml fill:#DCFCE7,stroke:#15803D,color:#14532D,stroke-width:2px
  classDef step fill:#F0FDF4,stroke:#16A34A,color:#14532D,stroke-width:1px

  class A,E ml
  class C backend
  class D s3
  class G web
  class H mobile
  class B,F step
```

#### 3. Incidence forecasting

```mermaid
flowchart LR
  A["CSV / XLSX / PDF<br/>+ cron updates"] --> B["dengue-ml<br/>train / predict"]
  B --> C["POST /internal/ml<br/>/forecasts"]
  C --> D["dengue-backend<br/>store batch"]
  E["dengue-web<br/>dashboard"] --> F["GET /forecasts<br/>GET /forecasts/{district}"]
  F --> D
  D --> E

  classDef web fill:#DBEAFE,stroke:#1D4ED8,color:#1E3A8A,stroke-width:2px
  classDef backend fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:2px
  classDef ml fill:#DCFCE7,stroke:#15803D,color:#14532D,stroke-width:2px
  classDef surv fill:#FFEDD5,stroke:#EA580C,color:#7C2D12,stroke-width:2px
  classDef step fill:#EFF6FF,stroke:#2563EB,color:#1E3A8A,stroke-width:1px

  class A surv
  class B ml
  class D backend
  class E web
  class C,F step
```

#### 4. Alerts

```mermaid
flowchart LR
  A["dengue-backend<br/>derive / store alert"] --> B["GET /alerts"]
  B --> C["dengue-web<br/>authority view"]
  B --> D["dengue-mobile<br/>citizen view"]

  classDef mobile fill:#CCFBF1,stroke:#0F766E,color:#134E4A,stroke-width:2px
  classDef web fill:#DBEAFE,stroke:#1D4ED8,color:#1E3A8A,stroke-width:2px
  classDef backend fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:2px
  classDef step fill:#F5F3FF,stroke:#7C3AED,color:#4C1D95,stroke-width:1px

  class A backend
  class C web
  class D mobile
  class B step
```

### Boundary rules

- Clients **never** talk to S3 or `dengue-ml` directly.
- `dengue-ml` is heavy and isolated: it pulls photo jobs and pushes results through **internal** backend paths only.
- `dengue-web` is the decision center (maps, forecasts, reports, CNN overlays) — all reads go through the backend.
- Contract changes start in this repo, then backend, then web/mobile/ML pin the new tag.

## Cross-repository data access (for `dengue-web` & `dengue-mobile`)

There is **no shared database** and **no distributed / cross-repo transaction** between web, mobile, backend, and ML. Each app keeps its own UI state; **`dengue-backend` is the only system of record** for forecasts, reports, CNN results, and alerts.

### How teammates on web / mobile get data

1. **Pin this contract** — lock `dengue-shared` to a tag or commit (same version the backend implements).
2. **Talk only to the backend HTTP API** — use the public paths in `openapi/openapi.yaml`. Do not import backend code, query its DB, or call S3 / `dengue-ml`.
3. **Authenticate** — send `Authorization: Bearer <JWT>` (`bearerAuth` in OpenAPI). Backend validates the token and enforces roles.
4. **Configure the API base URL** — e.g. `NEXT_PUBLIC_API_BASE_URL` / `EXPO_PUBLIC_API_BASE_URL` → `http://localhost:8000/v1` in local, prod URL in deploy.
5. **Prefer a generated client** from OpenAPI; until then use `packages/ts` (`@dengue-aware/shared`) for shared enums/types and typed `fetch` wrappers in each app.

### What each client should call

| Need | Who | Endpoint(s) |
|------|-----|-------------|
| District forecasts / risk | `dengue-web` | `GET /forecasts`, `GET /forecasts/{districtCode}` |
| Report list / map / detail | `dengue-web`, `dengue-mobile` | `GET /reports`, `GET /reports/{reportId}` |
| CNN result for a report | `dengue-web` (and mobile if shown) | `GET /reports/{reportId}/cnn` (or `report.cnn` on the report) |
| Submit a breeding-site photo | `dengue-mobile` | `POST /reports` (`multipart/form-data`) |
| Alerts | both | `GET /alerts` |
| Health | both (optional) | `GET /health`, `GET /ready` |

`/internal/ml/*` is **not** for web or mobile — service auth only for `dengue-ml`.

### Consistency rules (instead of cross-repo transactions)

- **Single write path** — only the backend mutates domain data. Web/mobile send HTTP requests; they do not coordinate multi-repo commits.
- **Read after write** — after `POST /reports`, use the `201` body or a follow-up `GET` for the canonical report (status, `photoUrl`, later `cnn`).
- **Eventual CNN / forecast updates** — analysis and model runs are async. Poll or refresh `GET /reports/{id}` / `GET /forecasts`; do not assume CNN is present immediately after upload.
- **Idempotent client UX** — treat network retries safely; do not assume a failed response means nothing was stored—confirm with `GET` when unsure.
- **Version lock** — if web/mobile and backend pin different `dengue-shared` versions, payloads can diverge. Bump together after contract tags.

More detail: [`docs/integration.md`](docs/integration.md).

## Current contract

- **Version:** `0.1.0` (see `openapi/openapi.yaml` → `info.version`)
- **Public paths:** health, forecasts, reports (incl. photo upload), CNN read, alerts
- **Internal ML paths:** pending photos, CNN result batch, forecast batch

## What this repo does

- **OpenAPI** — Source of truth for the HTTP API (`openapi/openapi.yaml`). Web and mobile generate clients from tagged versions of this file.
- **Constants** — Shared reference data: administrative **districts** (25), **RDHS** reporting units (26, includes Kalmunai `KLM`), statuses, and alert levels.
- **Schemas** — JSON Schemas for key payloads (`schemas/*.schema.json`), including alerts.
- **Packages** — Optional TS/Python helpers under `packages/` for shared enums/types (prefer OpenAPI codegen for full clients).
- **Docs** — Architecture, integration notes, and ADRs under `docs/decisions/` for how the repos relate and how to update contracts safely.

## Geography codes (district vs RDHS)

| Concept | File | Count | Typical use |
|---------|------|-------|-------------|
| Admin district | `constants/districts.json` → OpenAPI / TS / Python `DistrictCode` | 25 | Product API fields (`districtCode` on forecasts, alerts, reports) |
| RDHS reporting unit | `constants/rdhs.json` → OpenAPI `RdhsCode`, TS/Python `RDHS_CODES` | 26 | Weekly epi case panels in `dengue-ml` (`rdhs_code`; Kalmunai = `KLM`) |

Do **not** treat Kalmunai as a missing district code. It is an RDHS unit only. Decision: [`docs/decisions/006-weekly-cases-rdhs-panel.md`](docs/decisions/006-weekly-cases-rdhs-panel.md).

## Decisions (ADRs)

| ID | Title |
|----|--------|
| [001](docs/decisions/001-agent-orchestrator-location.md) | Multilingual Agent Orchestrator location |
| [002](docs/decisions/002-phased-learning-and-module1-baseline.md) | Phased learning + Module 1 baseline-first |
| [003](docs/decisions/003-production-data-ingestion.md) | Production ML ingestion (cron / S3) |
| [004](docs/decisions/004-supervised-retraining-not-rl.md) | Supervised retraining (not RL) |
| [005](docs/decisions/005-cnn-human-in-the-loop.md) | CNN human-in-the-loop |
| [006](docs/decisions/006-weekly-cases-rdhs-panel.md) | Weekly epi panel uses RDHS codes (incl. Kalmunai) |
| [007](docs/decisions/007-module2-weather-hybrid-champion.md) | Module 2 weather; `hybrid_h1_naive` beats naïve MAE (small, h=1-led) |
| [008](docs/decisions/008-lock-openapi-v0.1.0-web-aligns.md) | Lock OpenAPI `v0.1.0`; web aligns to contract |

Full index: [`docs/decisions/README.md`](docs/decisions/README.md).

### Forecasting results (plot evidence in `dengue-ml`)

Phase 1 Modules 1–2 closed under the same rolling-origin protocol (`min_train=104`, `horizon=4`, `step=13`). Figures are hosted in [`dengue-ml`](https://github.com/TriAxis-Interactive/dengue-ml) (this repo stays contract-only). Refresh when a later model beats the Module 2 bar. Decision: [ADR 007](docs/decisions/007-module2-weather-hybrid-champion.md).

**Module 1 — case-only:** naïve wins block MAE ([section](https://github.com/TriAxis-Interactive/dengue-ml#module-1-verdict)).

![Module 1 block MAE](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module1_mae_by_model.png)

![Module 1 MAE by horizon](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module1_mae_by_horizon.png)

**Module 2 — weather:** `hybrid_h1_naive` beats naïve MAE slightly; full-horizon weather LightGBM does not ([section](https://github.com/TriAxis-Interactive/dengue-ml#module-2-weather-covariates)).

![Module 2 block MAE](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module2_mae_by_model.png)

![Module 2 MAE by horizon](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module2_mae_by_horizon.png)

![Module 2 high-volume MAE by horizon](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module2_mae_high_volume_by_horizon.png)

![COL hybrid point forecasts](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module2_point_forecasts_COL.png)

## What this repo does not do

- Contain training code, model weights, or notebooks
- Host frontend components or mobile screens
- Run services or store citizen photos / surveillance datasets

Keep this repo lightweight. Only stable contracts and documentation belong here.

## Contract status

Contract files under `openapi/`, `constants/`, `schemas/`, and `packages/` are the **v0.1.0** surface, plus RDHS constants/`RdhsCode` for ML weekly panels. Treat breaking edits as versioned PRs. Collaboration rules: [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Team ownership

| Role | GitHub | Responsibility here |
|------|--------|---------------------|
| Contract maintainer | **ashmax77** | OpenAPI, constants, schemas, packages, docs |
| Consumer | **ssg1113** | Pins a tag/SHA; generates clients; does not invent fields |
| Consumer | **ashmax77** (via ML/backend) | Pins the same contract for internal ML payloads |

## Pinned contract

**Tagged release:** git tag **`v0.1.0`** on this repo (ADR 008). Consumers must pin that tag (or a newer tagged release) — not floating `main`.

Repo: https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka  
Tag: `v0.1.0` → `openapi/openapi.yaml` `info.version: 0.1.0`
