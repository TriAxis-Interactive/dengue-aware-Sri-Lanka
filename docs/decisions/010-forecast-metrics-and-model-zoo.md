# ADR 010 — Forecast metrics suite and multi-model zoo

- **Status:** Accepted
- **Date:** 2026-12-14
- **Owner:** ashmax77

## Context

Module 1–2 work centered on **MAE** (with RMSE / MASE also reported) and a narrow model set (naïve, seasonal-naïve, ETS, LightGBM, hybrid). Walk-forward selection (ADR 009) needs a richer, still honest metric set and a broader **direct multi-horizon** zoo so we do not overfit a single LightGBM recipe—or hide regressions that MAE alone misses.

## Decision

1. **Metrics reported separately** on the walk-forward protocol: **MAE, MSE, RMSE, RMSLE, R²**. Do not collapse them into one blended score unless a later ADR defines weights. MAE remains the primary **promotion** headline (must beat `hybrid_h1_naive`); the others are required for narrative and failure analysis.

2. **Direct multi-horizon only** for candidates in the zoo: predict h=1…4 without recursive chaining. Aligns with ADR 009 and product horizons.

3. **Framework preference:**
   - **Nixtla MLForecast** for tabular / linear / boosting multi-horizon wrappers
   - **NeuralForecast** for N-HiTS and DLinear
   - **TFT** (or similar heavy seq2seq) only if it **clears** the naïve / `hybrid_h1_naive` bar under ADR 009; otherwise defer (cost and sticky-series risk)

4. **Minimum zoo:** Naïve; Ridge; LightGBM; XGBoost; CatBoost; Δ-target and/or hybrid variants as needed; N-HiTS; DLinear. Keep existing `hybrid_h1_naive` and rolling-origin eval as **baselines to beat**, not delete them on day one.

5. **Promotion rule:** a new export champion must beat `hybrid_h1_naive` on walk-forward **MAE** (and should not show catastrophic regressions on RMSE / RMSLE / R² without an explicit documented exception). Rolling-origin Module 2 numbers stay published for continuity.

## Alternatives considered

| Option | Tradeoff / why not |
|--------|-------------------|
| MAE-only reporting | Simple demos; hides scale-sensitive and log-scale behavior (outbreak weeks) |
| Single blended score (e.g. rank average) | Convenient leaderboard; opaque and easy to game without agreed weights |
| Hand-rolled LightGBM-only pipeline | Familiar and light deps; slow to fair-compare Ridge / XGB / CatBoost / neural under one API |
| Recursive multi-step for all boosters | Reuses h=1 models; systematically worse for sticky weekly counts |
| Mandate TFT / deep TS first | Research coverage; high train/CI cost and same failure mode ADR 007 already flagged |
| Replace hybrid immediately with any zoo winner on a soft metric | Risks shipping a worse ops model; walk-forward MAE bar keeps honesty |

## Consequences

- `dengue-ml` adds MLForecast / NeuralForecast (and booster) dependencies for the zoo; CI/runtime budgets must account for neural experiments.
- Shared and ML READMEs must list the five metrics and dual protocols (rolling-origin baseline vs walk-forward promotion).
- Export path (ADR 003) continues to ship `hybrid_h1_naive` until a walk-forward winner is registered.
- Does not change OpenAPI forecast shapes.

## Related

- Walk-forward protocol: [`009-walk-forward-holdout-protocol.md`](009-walk-forward-holdout-protocol.md)
- Module 2 champion: [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md)
- Supervised retrain (not RL): [`004-supervised-retraining-not-rl.md`](004-supervised-retraining-not-rl.md)
- Production actuals feedback: [`011-production-actuals-feedback.md`](011-production-actuals-feedback.md)
