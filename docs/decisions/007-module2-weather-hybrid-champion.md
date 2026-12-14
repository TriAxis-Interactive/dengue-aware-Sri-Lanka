# ADR 007 — Module 2 weather covariates and hybrid forecast champion

- **Status:** Accepted
- **Date:** 2026-12-09
- **Owner:** ashmax77

## Context

ADR 002 deferred weather until case-only baselines existed. Module 1 closed with **naïve** as the MAE champion under rolling-origin validation (`min_train=104`, `horizon=4`, `step=13`). Module 2 (`feat/forecast-weather-covariates`, merged) ingested NASA POWER weather, joined leak-free lags to the RDHS case panel, and re-scored LightGBM against the same naïve bar.

## Decision

1. **Weather is in scope for forecasting features** (NASA POWER rainfall / temperature / humidity → weekly RDHS; leak-free lags only — no future weather at predict time).

2. **Claim a MAE win only if block MAE beats naïve** under the Module 1 protocol. Full-horizon weather LightGBM does **not** meet that bar (~16.09 vs ~12.95).

3. **Module 2 champion is `hybrid_h1_naive`:** weather LightGBM blended with naïve at **horizon step 1 only** (`hybrid_h1_blend≈0.7`), then lag-1 naïve for **h≥2**. Block MAE ≈ **12.9415** vs naïve ≈ **12.9492** (also better RMSE; MASE not improved). The absolute gain is small but protocol-honest.

4. **Product implication:** treat **h=1** as the ML-assisted horizon; for **h=2–4**, prefer naïve (or strong shrinkage toward it). Do not ship full-horizon LightGBM as the sole 1/2/4-week forecaster.

5. **Do not chase further Module 2 blend grids** as the next priority. Next accuracy levers (if reopened): spatial/neighbor case lags, probabilistic intervals (quantile / conformal), outbreak/regime switches — not another named deep TS model expected to beat naïve on sticky weekly counts.

6. **Metrics and narrative live in `dengue-ml`:** README Module 2 section, `notebooks/03_weather_covariates.ipynb`, `data/sample/weather_vs_naive_*.csv`, `forecast_beat_naive_ablation.csv`.

## Plot evidence

Images from `dengue-ml` `main` (do not copy binaries into this repo):

**Block MAE — hybrid vs naïve / weather LightGBM / seasonal-naïve**

![Module 2 block MAE](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module2_mae_by_model.png)

**MAE by horizon — win is at h=1; h≥2 follows naïve**

![Module 2 MAE by horizon](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module2_mae_by_horizon.png)

**High-volume RDHS (same pattern)**

![Module 2 high-volume MAE by horizon](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module2_mae_high_volume_by_horizon.png)

**COL latest-origin points — hybrid tracks naïve after week 1; full LightGBM drifts**

![COL hybrid point forecasts](https://raw.githubusercontent.com/TriAxis-Interactive/dengue-ml/main/data/sample/module2_point_forecasts_COL.png)

Module 1 contrast (naïve case-only champion): [dengue-ml Module 1](https://github.com/TriAxis-Interactive/dengue-ml#module-1-verdict).

## Alternatives considered

| Option | Why not |
|--------|---------|
| Declare weather LightGBM the champion anyway | Loses overall and multi-step MAE vs naïve |
| Keep naïve as sole champion after Module 2 | Ignores a real (small) h=1 win under the agreed rule |
| Jump to LSTM / Prophet / TFT next | Same sticky-series failure mode unless features change; blocks export |

## Consequences

- Modules 1–2 **rolling-origin** research remains the published baseline that justified shipping `hybrid_h1_naive`.
- **Forecast export / backend handoff** continues (ADR 003), optionally with horizon-aware intervals.
- **Next accuracy selection** uses walk-forward with a **cases-only** zoo first ([ADR 009](009-walk-forward-holdout-protocol.md), [ADR 010](010-forecast-metrics-and-model-zoo.md)); research bar = beat cases-only naïve. **Export remains this hybrid** until a later weather ablation beats the cases-only walk-forward champion (or an explicit ship decision).
- Production weekly actuals and predicted-vs-actual feedback: [ADR 011](011-production-actuals-feedback.md).
- Shared geography stays RDHS for panels (ADR 006); product `districtCode` (25) unchanged until a later ADR.
- Refresh the shared README pointer when export actually changes; until then keep this Module 2 narrative as the shipped rule.

## Related

- Phased learning / baselines: [`002-phased-learning-and-module1-baseline.md`](002-phased-learning-and-module1-baseline.md)
- Production ingestion / export: [`003-production-data-ingestion.md`](003-production-data-ingestion.md)
- RDHS panel: [`006-weekly-cases-rdhs-panel.md`](006-weekly-cases-rdhs-panel.md)
- Walk-forward / zoo / actuals: [`009`](009-walk-forward-holdout-protocol.md) · [`010`](010-forecast-metrics-and-model-zoo.md) · [`011`](011-production-actuals-feedback.md)
- Results: [`dengue-ml` Module 2](https://github.com/TriAxis-Interactive/dengue-ml#module-2-weather-covariates)
