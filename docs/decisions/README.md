# Architecture decision records

Short, dated decisions for the multi-repo system. Prefer this format: Context → Decision → Alternatives → Consequences → Date.

## Working rules

Record forecast protocol and selection decisions here before changing `dengue-ml` training, evaluation or export code. A research result never promotes a production model automatically.

## Decisions

| ID | Title |
|----|--------|
| [001](001-agent-orchestrator-location.md) | Multilingual Agent Orchestrator location |
| [002](002-phased-learning-and-module1-baseline.md) | Phased learning approach and Module 1 baseline-first |
| [003](003-production-data-ingestion.md) | Production data ingestion for dengue-ml (cron / S3) |
| [004](004-supervised-retraining-not-rl.md) | Continuous improvement via supervised retraining (not RL) |
| [005](005-cnn-human-in-the-loop.md) | Human-in-the-loop for CNN habitat detection |
| [006](006-weekly-cases-rdhs-panel.md) | Weekly epi panel uses RDHS codes (incl. Kalmunai) |
| [007](007-module2-weather-hybrid-champion.md) | Module 2 weather covariates; `hybrid_h1_naive` MAE champion |
| [008](008-lock-openapi-v0.1.0-web-aligns.md) | Lock OpenAPI `v0.1.0`; web aligns to contract (no mock-route promotion) |
| [009](009-walk-forward-holdout-protocol.md) | Fixed W37 benchmark (2026 W38–50) and reporting-delay replay |
| [010](010-forecast-metrics-and-model-zoo.md) | Next-week MAE, cases-only models and conditional weather comparison |
| [011](011-production-actuals-feedback.md) | NDCU weekly actuals, issuance and scoring accepted forecasts |
| [012](012-openapi-v0.1.1-hitl-media.md) | OpenAPI `v0.1.1` adds HITL review, media photo bytes, `needsReview` / `cnnReview` |
| [013](013-openapi-v0.1.2-login.md) | OpenAPI `v0.1.2` adds `POST /auth/login` for citizen/officer JWTs |
| [014](014-openapi-v0.1.3-triage.md) | OpenAPI `v0.1.3` adds officer report/alert status PATCH |
