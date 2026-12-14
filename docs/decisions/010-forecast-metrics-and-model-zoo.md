# ADR 010 — Forecast metrics suite and multi-model zoo

- **Status:** Accepted
- **Date:** 2026-12-14
- **Owner:** ashmax77
- **Amended:** 2026-12-14 — cases-only zoo v1; weather deferred (option 1)

## Context

Module 1–2 work centered on **MAE** (with RMSE / MASE also reported) and a narrow model set (naïve, seasonal-naïve, ETS, LightGBM, hybrid). Walk-forward selection (ADR 009) needs a richer, still honest metric set and a broader **direct multi-horizon** zoo so we do not overfit a single LightGBM recipe—or hide regressions that MAE alone misses.

Weather already informs the **shipped** export (`hybrid_h1_naive`, ADR 007). Folding weather into the first walk-forward zoo would confound “which model family wins” with “does weather help under the new protocol.” We therefore run a **cases-only** zoo first, then a later weather ablation against that cases-only champion.

## Decision

1. **Metrics reported separately** on the walk-forward protocol: **MAE, MSE, RMSE, RMSLE, R²**. Do not collapse them into one blended score unless a later ADR defines weights. MAE remains the primary **research promotion** headline for the zoo; the others are required for narrative and failure analysis.

2. **Direct multi-horizon only** for candidates in the zoo: predict h=1…4 without recursive chaining. Aligns with ADR 009 and product horizons.

3. **Zoo v1 feature set = cases-only.** Train and predict using the case panel / case lag features only. **Do not** join weather covariates in this phase. Weather remains in scope for production export (ADR 007) and for a **later** walk-forward ablation (see Decision 6).

4. **Framework preference:**
   - **Nixtla MLForecast** for tabular / linear / boosting multi-horizon wrappers
   - **NeuralForecast** for N-HiTS and DLinear
   - **TFT** (or similar heavy seq2seq) only if it **clears** the cases-only naïve bar under ADR 009; otherwise defer (cost and sticky-series risk)

5. **Minimum zoo (cases-only):** Naïve; Ridge; LightGBM; XGBoost; CatBoost; Δ-target and/or cases-only hybrid variants as needed; N-HiTS; DLinear. Keep Module 1/2 rolling-origin numbers and shipped `hybrid_h1_naive` for continuity — not as the v1 walk-forward promotion bar.

6. **Promotion / export rules (option 1):**
   - **Walk-forward research bar (v1):** a cases-only candidate must beat **cases-only naïve MAE** under ADR 009 to be named the cases-only walk-forward champion.
   - **Export stays `hybrid_h1_naive`** until a later, explicit decision. Beating naïve (or winning the cases-only zoo) does **not** by itself replace production export.
   - **Later weather ablation:** under the same walk-forward protocol, add leak-free weather features and require beating the **cases-only walk-forward champion** MAE to claim a weather effect / consider export change. That round may also compare against shipped hybrid for ops narrative.

7. Rolling-origin Module 2 numbers stay published for continuity (ADR 007).

## Alternatives considered

| Option | Tradeoff / why not |
|--------|-------------------|
| MAE-only reporting | Simple demos; hides scale-sensitive and log-scale behavior (outbreak weeks) |
| Single blended score (e.g. rank average) | Convenient leaderboard; opaque and easy to game without agreed weights |
| Hand-rolled LightGBM-only pipeline | Familiar and light deps; slow to fair-compare Ridge / XGB / CatBoost / neural under one API |
| Recursive multi-step for all boosters | Reuses h=1 models; systematically worse for sticky weekly counts |
| Mandate TFT / deep TS first | Research coverage; high train/CI cost and same failure mode ADR 007 already flagged |
| Weather in zoo v1 (beat `hybrid_h1_naive` immediately) | Entangles model-family search with weather effect; weakens later “does weather help?” ablation |
| Replace export when cases-only beats naïve | Faster product change; churns export before weather is re-measured under walk-forward; mixes research and ship gates |
| Replace hybrid immediately with any zoo winner on a soft metric | Risks shipping a worse ops model |

## Consequences

- `dengue-ml` walk-forward zoo v1 uses case features only; weather join stays on the existing export path until the ablation phase.
- `dengue-ml` adds MLForecast / NeuralForecast (and booster) dependencies for the zoo; CI/runtime budgets must account for neural experiments.
- Shared and ML READMEs must list the five metrics, dual protocols, cases-only v1 bar (beat naïve), and “export still hybrid.”
- Export path (ADR 003) continues to ship `hybrid_h1_naive` until a later ADR or amendment registers a successor after weather-aware (or explicit) review.
- Does not change OpenAPI forecast shapes.

## Open item

- **Weather ablation how/when** is **deferred by design** until a cases-only walk-forward champion exists. Detail the feature set, origins, and ship gate in an amendment (or new ADR) at that time — do not invent the procedure here. Tracked in [`README.md`](README.md) open-items table.

## Related

- Walk-forward protocol: [`009-walk-forward-holdout-protocol.md`](009-walk-forward-holdout-protocol.md)
- Module 2 champion: [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md)
- Supervised retrain (not RL): [`004-supervised-retraining-not-rl.md`](004-supervised-retraining-not-rl.md)
- Production actuals feedback: [`011-production-actuals-feedback.md`](011-production-actuals-feedback.md)
