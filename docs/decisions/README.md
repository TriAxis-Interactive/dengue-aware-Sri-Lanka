# Architecture decision records

Short, dated decisions for the multi-repo system. Prefer this format: Context → Decision → Alternatives → Consequences → Date.

## Working rules and open items (update when ready)

Not full ADRs yet — lock the approach in an ADR or amend the linked one when implementation time comes:

| Item | Status | Where to update |
|------|--------|-----------------|
| **Docs before `dengue-ml` code** | Working rule: record forecast protocol/selection decisions in `dengue-shared` ADRs before changing training/eval/export code | This table; reinforce in the relevant ADR when a phase starts |
| **Holdout CSV path / filename** (2026w38–51) | Artifact not decided — supply schema-compatible file when walk-forward runs | [ADR 009](009-walk-forward-holdout-protocol.md) |
| **Live scrape URL** for production actuals | Explicitly TBD — CSV drop is v1 | [ADR 011](011-production-actuals-feedback.md) |
| **Weather ablation how/when** | Deferred by design until cases-only walk-forward champion exists | [ADR 010](010-forecast-metrics-and-model-zoo.md) |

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
| [009](009-walk-forward-holdout-protocol.md) | Walk-forward holdout (train ≤2026w37; reveal 38–51; direct 4-week-ahead) |
| [010](010-forecast-metrics-and-model-zoo.md) | Metrics suite + cases-only multi-model zoo v1 (weather ablation later) |
| [011](011-production-actuals-feedback.md) | Production actuals via `ActualsSource` (CSV drop first) + predicted-vs-actual feedback |
| [012](012-openapi-v0.1.1-hitl-media.md) | OpenAPI `v0.1.1` adds HITL review, media photo bytes, `needsReview` / `cnnReview` |
| [013](013-openapi-v0.1.2-login.md) | OpenAPI `v0.1.2` adds `POST /auth/login` for citizen/officer JWTs |
| [014](014-openapi-v0.1.3-triage.md) | OpenAPI `v0.1.3` adds officer report/alert status PATCH |
