# ADR 010 — Forecast metrics suite and multi-model zoo

- **Status:** Accepted
- **Date:** 2026-12-14
- **Owner:** ashmax77
- **Amended:** 2026-12-14 — cases-only zoo v1; weather deferred (option 1)
- **Amended:** 2026-12-22 — next-week research bar, paired weather comparison and explicit promotion.

## Context

Module 1–2 work centered on **MAE** (with RMSE / MASE also reported) and a narrow model set (naïve, seasonal-naïve, ETS, LightGBM, hybrid). Walk-forward selection (ADR 009) needs a richer, still honest metric set and a broader **direct multi-horizon** zoo so we do not overfit a single LightGBM recipe—or hide regressions that MAE alone misses.

Weather already informs the **shipped** export (`hybrid_h1_naive`, ADR 007). Folding weather into the first walk-forward zoo would confound “which model family wins” with “does weather help under the new protocol.” We therefore run a **cases-only** zoo first, then a later weather ablation against that cases-only champion.

## Decision

1. **Next-week MAE is primary.** Report weeks 2–4 separately as secondary horizons, plus MSE, RMSE, RMSLE, R², coverage and errors by week, RDHS and horizon. Report uncertainty across the 13 target weeks of 2026 W38–50, not as if 338 RDHS pairs were independent weeks. Label the result as cross-series: training uses the local panel and scoring uses NDCU suspected cases. Keep fixed-cutoff and deadline replay results separate (ADR 009).

2. **Direct multi-horizon only** for candidates in the zoo: predict h=1…4 without recursive chaining. Aligns with ADR 009 and product horizons.

3. **Zoo v1 feature set = cases-only.** Train and predict using the case panel / case lag features only. **Do not** join weather covariates in this phase. Weather remains in scope for production export (ADR 007) and for a **later** walk-forward ablation (see Decision 6).

4. **Framework preference:**
   - **Nixtla MLForecast** for tabular / linear / boosting multi-horizon wrappers
   - **NeuralForecast** for N-HiTS and DLinear
   - **TFT** (or similar heavy seq2seq) only if it **clears** the cases-only naïve bar under ADR 009; otherwise defer (cost and sticky-series risk)

5. **Seven cases-only models:** naïve (last-observed persistence), Ridge, LightGBM, XGBoost, CatBoost, N-HiTS and DLinear. Record settings and seeds. Use identical eligible observations and origins, with no future covariates. Evaluate `hybrid_h1_naive` separately as the production reference under the same deadlines.

6. **Promotion / export rules (option 1):**
   - **Research:** require strictly lower next-week MAE than persistence on the complete fixed benchmark. No winner on partial coverage or a tie with persistence.
   - **Weather:** only after a cases-only win, compare that model with and without NASA POWER weather available at issue time. Use matched origins, targets and deadlines, including the production reference. Claim improvement only for lower next-week MAE than the cases-only winner. No improvement is a valid result.
   - **Production:** keep `hybrid_h1_naive` active until explicit approval after comparison on subsequent unseen weeks. Retain the previous version for rollback (ADR 011). Neither research gate automatically promotes a model.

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
- Budget for neural experiments and document the comparison settings and coverage alongside results.
- Does not change OpenAPI forecast shapes.

## Related

- Walk-forward protocol: [`009-walk-forward-holdout-protocol.md`](009-walk-forward-holdout-protocol.md)
- Module 2 champion: [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md)
- Supervised retrain (not RL): [`004-supervised-retraining-not-rl.md`](004-supervised-retraining-not-rl.md)
- Production actuals feedback: [`011-production-actuals-feedback.md`](011-production-actuals-feedback.md)
