# ADR 011 — Production actuals ingest and predicted-vs-actual feedback

- **Status:** Accepted
- **Date:** 2026-12-14
- **Owner:** ashmax77

## Context

Forecasting in production (ADR 003) publishes district forecasts ahead of time. Accuracy work and supervised retrain (ADR 004) need the **true weekly incidence** once each epi week closes. Scraping a live government page is desirable eventually but the URL/format is not locked; ops still need a reliable weekly path. Dev walk-forward (ADR 009) already assumes a validation CSV that reveals one week at a time—production should share the same mental model without leaking future weeks.

## Decision

1. **Arrival rule:** ingest actuals **only for the epi week that just closed**. Never pull or assume future weeks’ cases for production feedback or retrain labels.

2. **Pluggable `ActualsSource`:** `dengue-ml` defines an interface for weekly actual case panels. Adapters:
   - **v1 (default):** weekly **CSV drop** under `data/raw/` (or configured path)—same column schema family as the processed weekly cases panel
   - **Later:** live HTTP scrape / download adapter behind the same interface (URL and parser TBD in a follow-up note when known)

3. **Feedback loop:** each week, compare newly ingested actuals to the **forecasts that were already published** for that week (and remaining open horizons as they resolve). Persist comparison outputs for ops narrative and to feed supervised retrain / champion review (ADR 004 / 010).

4. **Dev alignment:** the walk-forward validation CSV (ADR 009) may use the same `ActualsSource` CSV adapter for automated reveal; keep protocol leakage asserts so holdout weeks never enter train features incorrectly.

5. **No product API change:** actuals ingest is an ML/ops concern. Public OpenAPI stays forecast/report oriented unless a later ADR adds an official actuals endpoint.

## Alternatives considered

| Option | Tradeoff / why not |
|--------|-------------------|
| Scrape-first production ingest | Removes manual drop; brittle until URL/HTML is stable and owned |
| Bake full 38–51 (or future) panels into the training image | Convenient for demos; leaks holdout and falsifies production timing |
| Skip predicted-vs-actual logging | Less ops work; no drift signal until a full retrain experiment |
| Separate one-off scripts for “dev CSV” vs “prod CSV” | Faster short-term; two code paths and divergent bugs |
| Push actuals through OpenAPI immediately | Makes backend system of record for epi panels early; expands contract before scrape/CSV ops are proven |

## Consequences

- Weekly ops includes placing (or automating) a CSV drop until a scrape adapter ships.
- Forecast export must retain enough issued predictions to score against later actuals (versioned batch identity).
- ADR 003 forecasting steps still fetch “latest weekly case data”; this ADR specifies **how** those actuals enter and how they close the feedback loop.
- Aligns cron/retrain story with ADR 004 without requiring RL or online learning.

## Open item

- **Live scrape URL** (and HTML/parser contract) for production actuals is **explicitly TBD**. Keep CSV drop as v1 until a stable source is chosen; then document URL + adapter here or in a follow-up note. Tracked in [`README.md`](README.md) open-items table.

## Related

- Production ingestion: [`003-production-data-ingestion.md`](003-production-data-ingestion.md)
- Supervised retrain: [`004-supervised-retraining-not-rl.md`](004-supervised-retraining-not-rl.md)
- Walk-forward protocol: [`009-walk-forward-holdout-protocol.md`](009-walk-forward-holdout-protocol.md)
- Metrics / zoo: [`010-forecast-metrics-and-model-zoo.md`](010-forecast-metrics-and-model-zoo.md)
- RDHS panel schema: [`006-weekly-cases-rdhs-panel.md`](006-weekly-cases-rdhs-panel.md)
