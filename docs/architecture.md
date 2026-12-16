# Architecture (contracts view)

## Repositories

| Repo | Role |
|------|------|
| `dengue-shared` | Stable contracts only (this repo) |
| `dengue-backend` | Implements the OpenAPI; orchestrates S3 and ML I/O |
| `dengue-web` | Authority dashboard; consumes public API |
| `dengue-mobile` | Citizen photo reports; consumes public API |
| `dengue-ml` | Trains models; publishes forecasts/CNN results via internal API |

## Data flows covered by the contract

1. **Citizen report** — mobile `POST /reports` (multipart) → backend stores photo → report listed for web.
2. **CNN** — ML `GET /internal/ml/photos/pending` → downloads `GET /media/reports/{id}/photo` → `POST /internal/ml/cnn-results` → web/mobile read `GET /reports/{id}/cnn`.
3. **HITL** — web `POST /reports/{id}/cnn-review` → ML `GET /internal/ml/cnn-reviews/export`.
4. **Forecast** — ML `POST /internal/ml/forecasts` → web `GET /forecasts` / `GET /forecasts/{districtCode}`.
5. **Alerts** — backend derives or stores alerts → `GET /alerts`.

## Out of contract

Training code, model weights, notebooks, UI components, S3 bucket layout details, and cron schedules live in their owning repos—not here.

## Team ownership (summary)

| Repo | Primary owner |
|------|----------------|
| `dengue-shared` | Contract PRs; all consumers pin a tag |
| `dengue-ml` | Forecast and CNN models |
| `dengue-backend` | Public UI APIs and `/internal/ml/*` |
| `dengue-web` | Authority dashboard |
| `dengue-mobile` | Citizen reporting app |

Full collaboration rules: [`../CONTRIBUTING.md`](../CONTRIBUTING.md). Diagrams and cross-repo data access: [`../README.md`](../README.md).

Decision records: [`decisions/`](decisions/) (through ADR 012: OpenAPI `v0.1.1` HITL + media).
