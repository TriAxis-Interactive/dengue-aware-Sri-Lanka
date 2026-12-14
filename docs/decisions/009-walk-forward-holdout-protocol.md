# ADR 009 — Walk-forward holdout protocol for forecast selection

- **Status:** Accepted
- **Date:** 2026-12-14
- **Owner:** ashmax77

## Context

Modules 1–2 selected champions under **rolling-origin** validation (`min_train=104`, `horizon=4`, `step=13`) and shipped `hybrid_h1_naive` (ADR 007). That protocol stresses many historical origins but does not match how production data arrives: each closed epi week’s actuals appear only when that week is over, and the product still needs **direct 1–4 week** forecasts.

We need a **leak-free, near-term holdout** that (1) mirrors production arrival, (2) can be replayed automatically from a fixed validation CSV, and (3) can be stepped interactively one week at a time—without replacing Module 1/2 numbers as historical baselines.

## Decision

1. **Fixed train cut:** for this protocol, training features and labels use calendar weeks **≤ 2026 week 37** only. Weeks **2026w38–2026w51** are holdout actuals supplied as a separate validation CSV (same schema as `weekly_cases_clean.csv`). Holdout rows must not leak into training features for any origin in this protocol.

2. **Direct 4-week-ahead forecasts:** at an origin ending week *t*, emit predictions for *t+1…t+4* in one shot. **Do not** roll predictions recursively (no chaining predicted *t+1* as input to invent *t+2…t+4*).

3. **Reveal loop:** after each origin, reveal the **actual for week *t+1* only**, score available horizons against revealed actuals as they accumulate, then advance the origin. Full automation replays the entire 38–51 CSV; interactive mode reveals one week at a time.

4. **Dual reporting:** keep Module 1/2 **rolling-origin** metrics as the published baseline narrative. **Walk-forward research selection** uses this protocol with a **cases-only** zoo first (see ADR 010): beat **cases-only naïve** MAE to name a research champion. **Production export stays `hybrid_h1_naive`** until a later weather ablation (or explicit ship decision) under the same protocol — winning the cases-only zoo does not by itself replace export.

5. **Product horizons unchanged:** API/product still expose 1/2/4-week (and internal h=1…4) forecasts; this ADR changes **evaluation and selection**, not OpenAPI.

## Alternatives considered

| Option | Tradeoff / why not |
|--------|-------------------|
| Keep rolling-origin as sole champion selector | Strong historical stress test, but does not simulate weekly actual arrival or a fixed near-term holdout |
| Score all four horizons only after the full 38–51 window | Faster offline batch; mismatches production (actuals arrive one week at a time) and weakens week-by-week ops narrative |
| Recursive multi-step (predict h=1, feed into h=2…) | Compounds error on sticky counts; product already prefers direct multi-horizon / hybrid (ADR 007) |
| Soft train cut (allow some 38+ rows in features with care) | Easy to leak; harder to audit than a hard calendar cut |
| Drop Module 1/2 rolling-origin numbers | Loses continuity and the documented MAE bar that justified `hybrid_h1_naive` |

## Consequences

- `dengue-ml` must implement a walk-forward runner and leakage asserts before claiming a new forecast champion.
- Validation CSV for 2026w38–51 is a first-class artifact (dev); production uses per-week actuals via ADR 011.
- ADR 007’s Module 2 champion claim stays valid under rolling-origin; export (ADR 003) continues to ship `hybrid_h1_naive` while walk-forward accuracy work runs cases-only first (ADR 010).
- Shared README evaluation section must describe both protocols.

## Open item

- **Holdout CSV path / filename** for 2026w38–51 is **not decided** yet. Schema must match `weekly_cases_clean.csv`; exact path under `dengue-ml` (e.g. `data/processed/…` vs `data/raw/…`) will be set when walk-forward implementation starts. Tracked in [`README.md`](README.md) open-items table.

## Related

- Module 2 champion: [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md)
- Metrics and model zoo: [`010-forecast-metrics-and-model-zoo.md`](010-forecast-metrics-and-model-zoo.md)
- Production actuals: [`011-production-actuals-feedback.md`](011-production-actuals-feedback.md)
- Production ingestion: [`003-production-data-ingestion.md`](003-production-data-ingestion.md)
- Phased learning: [`002-phased-learning-and-module1-baseline.md`](002-phased-learning-and-module1-baseline.md)
