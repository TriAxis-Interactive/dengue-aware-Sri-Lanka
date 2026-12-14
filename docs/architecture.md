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
2. **CNN** — ML `GET /internal/ml/photos/pending` → analyzes → `POST /internal/ml/cnn-results` → web/mobile read `GET /reports/{id}/cnn`.
3. **Forecast** — ML `POST /internal/ml/forecasts` → web `GET /forecasts` / `GET /forecasts/{districtCode}`.
4. **Alerts** — backend derives or stores alerts → `GET /alerts`.

## Out of contract

Training code, model weights, notebooks, UI components, S3 bucket layout details, and cron schedules live in their owning repos—not here.

## Team ownership (summary)

| Repo | Primary owner |
|------|----------------|
| `dengue-shared` | ashmax77 (contract PRs); both consume |
| `dengue-ml` | ashmax77 |
| `dengue-backend` | Split — see that repo’s README (ashmax77 = `/internal/ml/*`, ssg1113 = public UI APIs) |
| `dengue-web` | ssg1113 |
| `dengue-mobile` | ssg1113 |

Full collaboration rules: [`../CONTRIBUTING.md`](../CONTRIBUTING.md). Diagrams and cross-repo data access: [`../README.md`](../README.md).

Decision records: [`decisions/`](decisions/) (through ADR 011: walk-forward holdout, metrics/model zoo, production actuals feedback).
