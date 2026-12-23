# ADR 009 — Walk-forward holdout protocol for forecast selection

- **Status:** Accepted
- **Date:** 2026-12-14
- **Owner:** ashmax77
- **Amended:** 2026-12-22 — separate the fixed benchmark, reporting-delay replay and live evaluation.
- **Amended:** 2026-12-23 — train on the local panel; validate on NDCU weeks W38–50.

## Context

Modules 1–2 selected champions under **rolling-origin** validation (`min_train=104`, `horizon=4`, `step=13`) and shipped `hybrid_h1_naive` (ADR 007). That protocol stresses many historical origins but does not match how production data arrives: each closed epi week’s actuals appear only when that week is over, and the product still needs **direct 1–4 week** forecasts.

The fixed benchmark asks how well a frozen model predicts when each week is immediately available. A separate replay asks what could have been issued on schedule given reporting delays. Neither measures live accuracy.

## Decision

### Fixed development benchmark

1. **Freeze training through 2026 W37 inclusive** on the current local panel. Keep features, target dates, chronological tuning folds and early stopping within training. Fit each final candidate once. Do not tune on validation results. Do not append NDCU weeks to the training panel.
2. **Validate on 2026 W38–50 inclusive.** Use a separate, versioned snapshot of NDCU Weekly Dengue Update suspected cases from dengue.health.gov.lk in the `weekly_cases_clean.csv` schema (ADR 011). Keep rehearsal and live data separate. The public NDCU archive does not contain the 2006–W37 district history, so training and validation are different series.
3. **Predict, reveal, score.** Starting at W37, predict weeks *t+1…t+4* directly. Reveal only W38, score every outstanding prediction targeting W38, then update inference inputs and predict from W38. Repeat through the W50 reveal without refitting. Retain issue, target, RDHS and horizon for each prediction. Never fill a gap with a prediction or chain forecasts recursively.
4. **Count only targets inside the window.** With 13 verified weeks and 26 RDHS units, each model has **338 next-week pairs** (13 × 26) and **1,196 total pairs** across horizons 1–4 ((13 + 12 + 11 + 10) × 26). Report coverage and pending weeks if incomplete; do not declare a winner. Report the series break with every score.

### Deadline replay (development)

- Reconstruct each **Sunday 23:00 Asia/Colombo** deadline before the Monday target week. Freeze training using only data available at the first deadline, even if the cutoff precedes W37. At each deadline use only the versions of cases and any eligible weather available as of that time. Mark unknown availability assumptions as **simulated**.
- Record the calendar **product horizon** separately from the **observation lead**. If W37 is the latest observation before Monday of W39, next week is W39 (horizon 1, lead 2). Allow direct leads through 8 weeks. Beyond 8, use flagged last-observed persistence and alert on stale data. Do not shift targets to follow late reports.

### Reporting

Keep historical rolling-origin results, both development runs and live scores separate. Already-known later weeks are backfill, never prospective tests. Only original, on-time, accepted production forecasts qualify for live scoring (ADR 011). Research selection follows ADR 010; the public 1/2/4-week horizons and OpenAPI stay unchanged.

## Alternatives considered

| Option | Tradeoff / why not |
|--------|-------------------|
| Keep rolling-origin as sole champion selector | Strong historical stress test, but does not simulate weekly actual arrival or a fixed near-term holdout |
| Score only after the entire window closes | Hides unresolved earlier forecasts and late reports |
| Recursive multi-step (predict h=1, feed into h=2…) | Compounds error on sticky counts; product already prefers direct multi-horizon / hybrid (ADR 007) |
| Soft train cut (allow some 38+ rows in features with care) | Easy to leak; harder to audit than a hard calendar cut |
| Drop Module 1/2 rolling-origin numbers | Loses continuity and the documented MAE bar that justified `hybrid_h1_naive` |

## Consequences

- Changing a future report must not alter any earlier prediction. Record the training cutoff, snapshot version and availability assumptions with each run.
- `hybrid_h1_naive` remains active until explicit promotion. Neither replay changes the registered model.

## Related

- Module 2 champion: [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md)
- Metrics and model zoo: [`010-forecast-metrics-and-model-zoo.md`](010-forecast-metrics-and-model-zoo.md)
- Production actuals: [`011-production-actuals-feedback.md`](011-production-actuals-feedback.md)
- Production ingestion: [`003-production-data-ingestion.md`](003-production-data-ingestion.md)
- Phased learning: [`002-phased-learning-and-module1-baseline.md`](002-phased-learning-and-module1-baseline.md)
