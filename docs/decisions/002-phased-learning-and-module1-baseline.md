# ADR 002 — Phased learning approach and Module 1 baseline-first

- **Status:** Accepted
- **Date:** 2026-12-06
- **Owner:** ashmax77

## Context

Everything in this system is new learning for ashmax77. We need a delivery order that builds skill safely, documents decisions as we go, and avoids jumping straight to complex models or weather features before the data is understood.

## Decision

1. **Work in numbered phases** (do not skip ahead for “demo completeness”):
   1. Data ingestion + historical understanding  
   2. Validated time-series forecasts  
   3. Habitat detection (object detection / CV)  
   4. Multilingual RAG assistant  
   5. Tool-calling agent integration  
   6. Deployment, evaluation, monitoring  

2. **Phase 1 (ashmax77, primarily `dengue-ml`):**
   - Load weekly dengue case data → EDA in a notebook → clean store.  
   - “Historical dashboard” means **notebook / simple EDA views**, not building `dengue-web`.  
   - Product UI remains `dengue-web` / `dengue-mobile`.

3. **Module 1 modeling order — baseline before weather:**
   - First: case-count features only (lags, calendar, naïve/seasonal baselines, then statistical/boosting with rolling-origin validation).  
   - Then: add rainfall / temperature / humidity and measure improvement under the **same** temporal validation.  
   - Never use future weather that would not exist at prediction time (no leakage).

4. **Documentation habit:** after meaningful work, add or update a decision/workflow note under `docs/decisions/` or `docs/workflows/`.

## Alternatives considered

| Option | Why not (for now) |
|--------|-------------------|
| Build full web UI in Phase 1 | Wrong owner; delays learning data/ML foundations |
| Start with weather + deep models together | Harder to learn; cannot tell what helped |
| Skip baselines | No honest reference for MAE/RMSE/MASE gains |

## Consequences

- Phase 1 started in **`dengue-ml`** (inspect/clean weekly cases), not OpenAPI churn.
- Module 1 closed with **naïve** as case-only MAE champion; weather work proceeded under the same validation protocol.
- Module 2 outcomes (NASA POWER weather, `hybrid_h1_naive` champion): [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md).
- [ADR 011](011-production-actuals-feedback.md) keeps the local panel for training and uses NDCU suspected cases from dengue.health.gov.lk for validation and production weekly actuals.

## Related

- Agent location: [`001-agent-orchestrator-location.md`](001-agent-orchestrator-location.md)
- Phase 1 weekly panel / RDHS: [`006-weekly-cases-rdhs-panel.md`](006-weekly-cases-rdhs-panel.md)
- Module 2 weather / hybrid champion: [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md)
- Architecture: [`../architecture.md`](../architecture.md)
