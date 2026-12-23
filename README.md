# Dengue Early-Warning — shared contracts

**What this system is for:** help Sri Lanka’s public-health authorities **see dengue risk early** and **act on citizen breeding-site reports**.

The platform combines:

1. **Weekly incidence forecasts** — expected dengue case levels by district for the next 1–4 weeks.  
2. **Citizen photo reports** — people submit possible mosquito breeding sites from a mobile app.  
3. **CNN habitat scoring** — models label those photos; authorities can correct labels (human-in-the-loop).  
4. **An authority dashboard** — maps, forecasts, reports, and CNN results in one place.

This repository does **not** run those apps. It holds the **shared API contract** (OpenAPI, constants, schemas, docs) so every repo stays compatible.

**Pinned contract:** after tag [`v0.1.3`](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/tree/v0.1.3) lands, consumers pin that tag ([ADR 014](docs/decisions/014-openapi-v0.1.3-triage.md)). Until then shared `main` holds the `0.1.3` bump. Earlier login lock: [`v0.1.2`](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/tree/v0.1.2).

---

## Repositories (who does what)

| Repository | Role in one sentence | Link |
|------------|----------------------|------|
| **dengue-aware-Sri-Lanka** (this repo) | Stable OpenAPI, geography constants, schemas, and ADRs — **contracts only** | [TriAxis-Interactive/dengue-aware-Sri-Lanka](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka) |
| **dengue-ml** | Trains and runs forecast + CNN models; publishes **results only** to the backend | [TriAxis-Interactive/dengue-ml](https://github.com/TriAxis-Interactive/dengue-ml) |
| **dengue-backend** | Public + internal HTTP API; auth; photo storage orchestration; system of record for web/mobile | [TriAxis-Interactive/dengue-backend](https://github.com/TriAxis-Interactive/dengue-backend) |
| **dengue-web** | Authority dashboard — forecasts, maps, reports, CNN review, alerts | [TriAxis-Interactive/dengue-web](https://github.com/TriAxis-Interactive/dengue-web) |
| **dengue-mobile** | Citizen app — capture breeding-site photos and submit reports | [TriAxis-Interactive/dengue-mobile](https://github.com/TriAxis-Interactive/dengue-mobile) |

### Task breakdown by repo

#### [dengue-ml](https://github.com/TriAxis-Interactive/dengue-ml)

- Ingest weekly dengue case history and weather covariates (rainfall, temperature, humidity).  
- Train/evaluate forecasting models; ship the production **`hybrid_h1_naive`** path.  
- Score citizen photos (MobileNetV3 → sklearn → heuristic fallback).  
- Support HITL label export/retrain and scheduled ops scripts.  
- **Output:** `ForecastBatch` and CNN result batches via backend **`/internal/ml/*`** only.

#### [dengue-backend](https://github.com/TriAxis-Interactive/dengue-backend)

- Implement the OpenAPI in this contract (public + internal routes).  
- Accept citizen reports and store/serve photos (local upload and/or S3).  
- Ingest ML forecasts and CNN results; expose them to the dashboard.  
- Support CNN label review (HITL) and export for ML retraining.  
- **Clients never call S3 or `dengue-ml` directly** — backend is the hub.

#### [dengue-web](https://github.com/TriAxis-Interactive/dengue-web)

- Authority UI for district forecasts, report lists/maps, CNN overlays, and HITL corrections.  
- Reads **only** the public backend API (`GET /forecasts`, `GET /reports`, …).  
- Pins this contract tag so TypeScript types match the backend.

#### [dengue-mobile](https://github.com/TriAxis-Interactive/dengue-mobile)

- Citizen capture of breeding-site photos + location metadata.  
- `POST /reports` (multipart) to the backend; optional status views via public GETs.  
- Pins the same contract tag as web/backend.

#### [dengue-shared](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka) (here)

- `openapi/openapi.yaml`, `constants/`, `schemas/`, optional `packages/`, and `docs/`.  
- **Does not** contain training code, UI, services, or photo/case datasets.

---

## How the system fits together

This is the **target** architecture: how the segments **should** exchange data. `dengue-backend` is the hub. Apps never call S3 or `dengue-ml`. Photo **bytes** move through the backend; `dengue-ml` receives images from the backend, not by reading S3 itself.

```mermaid
flowchart TB
  SHARED["dengue-shared<br/>OpenAPI · constants · schemas"]

  CASES["Weekly dengue cases"]
  WEATHER["Weather"]
  CRON["Weekly cron job"]

  ML["dengue-ml<br/>Forecast + CNN"]
  BACKEND["dengue-backend<br/>API hub"]
  S3["S3<br/>Citizen photos"]
  MOBILE["dengue-mobile"]
  WEB["dengue-web<br/>Authority dashboard"]

  MOBILE -.->|pin contract| SHARED
  WEB -.->|pin contract| SHARED
  BACKEND -.->|implements| SHARED
  ML -.->|pin contract| SHARED

  CASES --> CRON
  WEATHER --> CRON
  CRON -->|"1 weekly ingest"| ML

  MOBILE -->|"6 photo reports"| BACKEND
  BACKEND -->|"7 public data"| MOBILE

  BACKEND -->|"5 image POST"| S3
  S3 -->|"4 image GET"| BACKEND

  BACKEND -->|"2 images one by one"| ML
  ML -->|"3 forecast + CNN results"| BACKEND

  BACKEND -->|"8 ML results"| WEB
  WEB -->|"9 ML improvement / HITL"| BACKEND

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
  class CASES,WEATHER,CRON surv
```

| Step | From | To | Data |
|-----:|------|----|------|
| 1 | Weekly cron | `dengue-ml` | Weekly case counts + weather for forecast / CNN jobs |
| 2 | `dengue-backend` | `dengue-ml` | Citizen photos, **one image at a time** |
| 3 | `dengue-ml` | `dengue-backend` | Forecast batch + CNN results |
| 4 | S3 | `dengue-backend` | Photo bytes (GET) |
| 5 | `dengue-backend` | S3 | Photo bytes (POST) |
| 6 | `dengue-mobile` | `dengue-backend` | New breeding-site images + report metadata |
| 7 | `dengue-backend` | `dengue-mobile` | Public report / status data |
| 8 | `dengue-backend` | `dengue-web` | Forecasts, reports, CNN results |
| 9 | `dengue-web` | `dengue-backend` | Authority CNN label corrections (HITL) |

### End-to-end workflows

#### 1. Citizen photo report

```mermaid
flowchart LR
  A["dengue-mobile"] -->|"6 POST /reports"| B["dengue-backend"]
  B -->|"5 image POST"| C["S3"]
  C -->|"4 image GET"| B
  B -->|"8 GET /reports"| D["dengue-web"]
```

#### 2. CNN breeding-site analysis

```mermaid
flowchart LR
  A["S3"] -->|"4 GET"| B["dengue-backend"]
  B -->|"2 images one by one"| C["dengue-ml CNN"]
  C -->|"3 POST /internal/ml/cnn-results"| B
  B -->|"8 CNN on reports"| D["dengue-web"]
  D -->|"9 HITL review"| B
```

#### 3. Incidence forecasting

```mermaid
flowchart LR
  A["Weekly cases + weather"] -->|"1 weekly cron"| B["dengue-ml forecast"]
  B -->|"3 POST /internal/ml/forecasts"| C["dengue-backend"]
  D["dengue-web"] -->|"8 GET /forecasts"| C
```

#### 4. Alerts

```mermaid
flowchart LR
  A["dengue-backend"] --> B["GET /alerts"]
  B --> C["dengue-web"]
  B --> D["dengue-mobile"]
```

### Boundary rules

- Web and mobile talk **only** to `dengue-backend` (public routes).  
- `dengue-ml` uses **internal** `/internal/ml/*` with service auth.  
- `dengue-backend` is the **only** service that reads and writes S3 photo bytes.  
- `dengue-ml` receives photos **from the backend**, one image at a time; it does not fetch S3 or public `photoUrl`s itself.  
- Nobody calls S3 or ML from the apps directly.  
- Contract changes start **here**, then backend implements, then web/mobile/ML pin the new tag.

---

## How forecasting performs

Forecast research lives in [`dengue-ml`](https://github.com/TriAxis-Interactive/dengue-ml). Plot PNGs below are mirrored under [`docs/assets/forecast/`](docs/assets/forecast/) so they render here even though `dengue-ml` is private (raw GitHub URLs to private repos do not load in READMEs). Shipped champion: [ADR 007](docs/decisions/007-module2-weather-hybrid-champion.md). **Next research** uses walk-forward holdout + **cases-only** multi-metric zoo first ([ADR 009](docs/decisions/009-walk-forward-holdout-protocol.md), [ADR 010](docs/decisions/010-forecast-metrics-and-model-zoo.md)); weather ablation later; weekly actuals feedback: [ADR 011](docs/decisions/011-production-actuals-feedback.md).

### Production forecast rule (by lead from the last observation)

| Horizon | Method |
|--------:|--------|
| **1 week** | Weather LightGBM blended with naïve (`hybrid_h1_naive`) |
| **2–4 weeks** | Naïve (last observed week continues) |

The figures below are **historical rolling-origin results**, not live accuracy. That LightGBM training excluded **2020–2022** because of reporting noise.

| Model | Block MAE | Beats naïve? |
|-------|----------:|:-------------|
| **`hybrid_h1_naive`** (production) | **≈ 12.94** | **Yes** |
| Naïve baseline | ≈ 12.95 | — |
| LightGBM + weather (all horizons) | ≈ 16.17 | No |
| Case-only LightGBM / ETS / seasonal-naïve | worse | No |

**Plain language:** weekly dengue counts are mostly persistent. ML helps mainly for the **next week**; forcing ML out to week 4 is less accurate than repeating last week’s count. The shipped model is therefore **horizon-aware**.

### Case-only baselines (naïve wins)

![Case-only block MAE](docs/assets/forecast/module1_mae_by_model.png)

![Case-only MAE by horizon](docs/assets/forecast/module1_mae_by_horizon.png)

### Weather + hybrid (production champion)

![Weather hybrid block MAE](docs/assets/forecast/module2_mae_by_model.png)

![Weather hybrid MAE by horizon](docs/assets/forecast/module2_mae_by_horizon.png)

![High-volume RDHS MAE by horizon](docs/assets/forecast/module2_mae_high_volume_by_horizon.png)

![COL hybrid vs naïve / weather LightGBM](docs/assets/forecast/module2_point_forecasts_COL.png)

### CNN habitat scoring (summary)

Evaluated in [`dengue-ml`](https://github.com/TriAxis-Interactive/dengue-ml) on a held-out labeled sample (`n_test = 24`):

| Scorer | Held-out accuracy | Role |
|--------|------------------:|------|
| **MobileNetV3 (torch)** | **≈ 83%** | Preferred production scorer |
| Sklearn RGB-histogram | ≈ 58% | Lightweight fallback |
| Pillow heuristic | — | Last resort if models missing |

Labels: `breeding_likely` · `breeding_unlikely` · `uncertain` (OpenAPI `CnnLabel`). Authorities can correct labels in **dengue-web**; corrections feed supervised retrain ([ADR 005](docs/decisions/005-cnn-human-in-the-loop.md)).

---

## How we evaluate results

### Forecasts

| Rule | Detail |
|------|--------|
| Baseline protocol (Modules 1–2) | Rolling-origin: `min_train=104` weeks, `horizon=4`, `step=13` — published MAE narrative for `hybrid_h1_naive` ([ADR 007](docs/decisions/007-module2-weather-hybrid-champion.md)) |
| Development benchmark | Freeze training through **2026 W37** on the local panel; reveal **2026 W38–50 inclusive** NDCU weeks one at a time without refitting. Complete coverage: 13 weeks × 26 RDHS = **338 next-week pairs**, **1,196 total** across direct horizons 1–4 per model ([ADR 009](docs/decisions/009-walk-forward-holdout-protocol.md)). |
| Deadline replay | Reconstruct inputs available by **Sunday 23:00 Asia/Colombo** before the Monday target. Freeze at the first deadline, possibly before W37. Direct observation leads through 8, then flagged persistence. Replays and backfills are not live results. |
| Primary metric | **Next-week MAE** — lower is better; weeks 2–4 are secondary |
| Also reported (walk-forward) | **MSE, RMSE, RMSLE, R²** (separately; [ADR 010](docs/decisions/010-forecast-metrics-and-model-zoo.md)) |
| Also reported (Modules 1–2) | RMSE, MASE |
| Cases-only comparison | Naïve (persistence), Ridge, LightGBM, XGBoost, CatBoost, N-HiTS and DLinear. Compare the active hybrid separately. |
| Research bar | Beat persistence on next-week MAE with complete coverage. Only then test whether issue-time weather improves the same winner on matched observations ([ADR 010](docs/decisions/010-forecast-metrics-and-model-zoo.md)). |
| Export bar | Keep **`hybrid_h1_naive`** until explicit promotion after comparison on subsequent unseen weeks. Retain the previous version for rollback. |
| Live scoring | Score the original on-time, accepted district batch against matching **NDCU suspected cases** from dengue.health.gov.lk, including late reports. Training stays on the local panel; scores include that series break ([ADR 011](docs/decisions/011-production-actuals-feedback.md)). |

Narratives and tables: [`dengue-ml` README](https://github.com/TriAxis-Interactive/dengue-ml#readme) · notebooks `02_baselines`, `03_weather_covariates`.

### CNN

| Rule | Detail |
|------|--------|
| Primary metric | Held-out **accuracy** (and per-class P/R/F1 for sklearn) |
| Improvement path | Supervised retrain on HITL-corrected labels — **not** RL ([ADR 004](docs/decisions/004-supervised-retraining-not-rl.md)) |
| Ops loop | Pending photos → score → results → optional authority review → export → retrain |

### Product / API acceptance

| Check | How |
|-------|-----|
| Forecasts on dashboard | ML `POST /internal/ml/forecasts` → web `GET /forecasts` |
| CNN on a report | ML `POST /internal/ml/cnn-results` → web `GET /reports/{id}` / `…/cnn` |
| Contract match | All repos pin the same `dengue-shared` tag |

---

## Cross-repository data access (web & mobile)

There is **no shared database** across apps. **`dengue-backend` is the system of record** for forecasts, reports, CNN results, and alerts.

1. Pin this contract to tag **`v0.1.3`** once it exists.  
2. Call only the **public** backend HTTP API.  
3. Send `Authorization: Bearer <JWT>` when the backend requires it (`bearerAuth`).  
4. Set API base URL (e.g. `NEXT_PUBLIC_API_BASE_URL` / `EXPO_PUBLIC_API_BASE_URL`).  
5. Prefer an OpenAPI-generated client; until then use `packages/ts` (`@dengue-aware/shared`) for shared enums/types.

| Need | Who | Endpoint(s) |
|------|-----|-------------|
| District forecasts / risk | web | `GET /forecasts`, `GET /forecasts/{districtCode}` |
| Report list / detail | web, mobile | `GET /reports`, `GET /reports/{reportId}` |
| CNN for a report | web (mobile if shown) | `GET /reports/{reportId}/cnn` or `report.cnn` |
| HITL CNN review | web | `POST /reports/{reportId}/cnn-review` |
| Report triage | web | `PATCH /reports/{reportId}` |
| Alert triage | web | `PATCH /alerts/{alertId}` |
| Report photo bytes | web, mobile, ML | `GET /media/reports/{reportId}/photo` (`photoUrl`) |
| Submit photo report | mobile | `POST /reports` (`multipart/form-data`) |
| Alerts | both | `GET /alerts` |
| Health | both (optional) | `GET /health`, `GET /ready` |

`/internal/ml/*` is **service-auth only** for `dengue-ml`.

**Consistency:** single write path through the backend; CNN and forecasts update asynchronously — refresh/poll GETs; pin matching contract versions. More detail: [`docs/integration.md`](docs/integration.md).

---

## Current contract surface

- **Version:** `0.1.2` (`openapi/openapi.yaml` → `info.version`)  
- **Public:** login, health, forecasts, reports (incl. photo upload), CNN read, HITL review, media photo bytes, alerts  
- **Internal ML:** pending photos, CNN result batch, forecast batch, HITL review export  

### Geography codes

| Concept | File | Count | Typical use |
|---------|------|-------|-------------|
| Admin district | `constants/districts.json` → `DistrictCode` | 25 | Product API (`districtCode` on forecasts, alerts, reports) |
| RDHS reporting unit | `constants/rdhs.json` → `RdhsCode` | 26 | Weekly epi panels in `dengue-ml` (`rdhs_code`; Kalmunai = `KLM`) |

Kalmunai is an **RDHS unit**, not a missing district. On forecast export, **KLM is summed into AMP** for the 25-district API. Decision: [ADR 006](docs/decisions/006-weekly-cases-rdhs-panel.md).

---

## What this repo contains

- **OpenAPI** — HTTP API source of truth  
- **Constants** — districts, RDHS, statuses, alert levels  
- **Schemas** — JSON Schemas for key payloads  
- **Packages** — optional TS/Python helpers (`packages/`)  
- **Docs** — architecture, integration, ADRs  

## What this repo does not contain

- Training code, model weights, or notebooks  
- Frontend or mobile UI  
- Running services, photo binaries, or full surveillance datasets  

---

## Decisions (ADRs)

| ID | Title |
|----|--------|
| [001](docs/decisions/001-agent-orchestrator-location.md) | Multilingual agent orchestrator location |
| [002](docs/decisions/002-phased-learning-and-module1-baseline.md) | Phased learning + baseline-first forecasting |
| [003](docs/decisions/003-production-data-ingestion.md) | Production ML ingestion (cron / S3) |
| [004](docs/decisions/004-supervised-retraining-not-rl.md) | Supervised retraining (not RL) |
| [005](docs/decisions/005-cnn-human-in-the-loop.md) | CNN human-in-the-loop |
| [006](docs/decisions/006-weekly-cases-rdhs-panel.md) | Weekly epi panel uses RDHS codes (incl. Kalmunai) |
| [007](docs/decisions/007-module2-weather-hybrid-champion.md) | Weather hybrid `hybrid_h1_naive` beats naïve MAE |
| [008](docs/decisions/008-lock-openapi-v0.1.0-web-aligns.md) | Lock OpenAPI `v0.1.0`; web aligns to contract |
| [009](docs/decisions/009-walk-forward-holdout-protocol.md) | Fixed W37 benchmark (2026 W38–50) and deadline replay |
| [010](docs/decisions/010-forecast-metrics-and-model-zoo.md) | Metrics suite + cases-only multi-model zoo v1 (weather later) |
| [011](docs/decisions/011-production-actuals-feedback.md) | NDCU weekly actuals, issuance and live feedback |
| [012](docs/decisions/012-openapi-v0.1.1-hitl-media.md) | OpenAPI `v0.1.1` HITL review + backend media |
| [013](docs/decisions/013-openapi-v0.1.2-login.md) | OpenAPI `v0.1.2` citizen/officer login |
| [014](docs/decisions/014-openapi-v0.1.3-triage.md) | OpenAPI `v0.1.3` officer report/alert triage |

Index and working rules: [`docs/decisions/README.md`](docs/decisions/README.md) · Architecture notes: [`docs/architecture.md`](docs/architecture.md).

---

## Pinned contract

**Tag `v0.1.0`** remains the historical lock. Prefer pin **`v0.1.3`** once tagged (or a newer **tagged** release), not floating `main`.
