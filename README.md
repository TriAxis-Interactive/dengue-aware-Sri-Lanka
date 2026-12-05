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

### System overview

```mermaid
flowchart TB
  subgraph clients ["Client apps"]
    MOBILE["dengue-mobile<br/>Citizen reporting"]
    WEB["dengue-web<br/>Authority dashboard"]
  end

  SHARED["dengue-shared<br/>OpenAPI · constants · schemas · packages"]

  BACKEND["dengue-backend<br/>API · auth · orchestration"]

  subgraph data ["Data & ML"]
    S3["S3<br/>Citizen photos"]
    ML["dengue-ml<br/>Forecasting + CNN training/inference"]
    SURV["Surveillance inputs<br/>CSV / XLSX / PDF · cron"]
  end

  MOBILE -.->|"pin contract / codegen"| SHARED
  WEB -.->|"pin contract / codegen"| SHARED
  BACKEND -.->|"implements contract"| SHARED
  ML -.->|"enums · internal payloads"| SHARED

  MOBILE -->|"POST /reports · GET /alerts"| BACKEND
  WEB -->|"GET /forecasts · /reports · /alerts · /cnn"| BACKEND

  BACKEND <-->|"store / signed access"| S3
  BACKEND <-->|"/internal/ml/*"| ML
  SURV -->|"train / retrain"| ML
```

### End-to-end data workflows

```mermaid
sequenceDiagram
  autonumber
  participant Citizen as dengue-mobile
  participant Auth as dengue-web
  participant API as dengue-backend
  participant Store as S3
  participant ML as dengue-ml
  participant Shared as dengue-shared

  Note over Shared: All HTTP shapes pinned from OpenAPI v0.1.0

  rect rgb(245, 248, 252)
    Note over Citizen,Store: 1. Citizen photo report
    Citizen->>API: POST /reports (multipart photo + geo)
    API->>Store: Put object
    API-->>Citizen: Report created (status=submitted/queued)
    API-->>Auth: Visible on GET /reports
  end

  rect rgb(245, 252, 248)
    Note over API,ML: 2. CNN breeding-site analysis
    ML->>API: GET /internal/ml/photos/pending
    API->>Store: Signed/mediated photo URL
    API-->>ML: Pending photo jobs
    ML->>ML: CNN inference
    ML->>API: POST /internal/ml/cnn-results
    API-->>Auth: GET /reports/{id}/cnn
    API-->>Citizen: Updated report / optional alert
  end

  rect rgb(252, 248, 245)
    Note over ML,Auth: 3. Incidence forecasting
    Note over ML: Train on CSV/XLSX/PDF (+ cron updates)
    ML->>API: POST /internal/ml/forecasts
    Auth->>API: GET /forecasts · GET /forecasts/{district}
    API-->>Auth: Risk / predicted incidence by district
  end

  rect rgb(250, 245, 252)
    Note over API,Citizen: 4. Alerts
    API->>API: Derive or store alert
    Auth->>API: GET /alerts
    Citizen->>API: GET /alerts (subscribed)
  end
```

### Boundary rules

- Clients **never** talk to S3 or `dengue-ml` directly.
- `dengue-ml` is heavy and isolated: it pulls photo jobs and pushes results through **internal** backend paths only.
- `dengue-web` is the decision center (maps, forecasts, reports, CNN overlays) — all reads go through the backend.
- Contract changes start in this repo, then backend, then web/mobile/ML pin the new tag.

## Current contract

- **Version:** `0.1.0` (see `openapi/openapi.yaml` → `info.version`)
- **Public paths:** health, forecasts, reports (incl. photo upload), CNN read, alerts
- **Internal ML paths:** pending photos, CNN result batch, forecast batch

## What this repo does

- **OpenAPI** — Source of truth for the HTTP API (`openapi/openapi.yaml`). Web and mobile generate clients from tagged versions of this file.
- **Constants** — Shared reference data such as districts, statuses, and alert levels.
- **Schemas** — JSON Schemas for key payloads (`schemas/*.schema.json`), including alerts.
- **Packages** — Optional TS/Python helpers under `packages/` for shared enums/types (prefer OpenAPI codegen for full clients).
- **Docs** — Architecture and integration notes that describe how the repos relate and how to update contracts safely.

## What this repo does not do

- Contain training code, model weights, or notebooks
- Host frontend components or mobile screens
- Run services or store citizen photos / surveillance datasets

Keep this repo lightweight. Only stable contracts and documentation belong here.
