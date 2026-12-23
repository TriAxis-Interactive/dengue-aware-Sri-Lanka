# ADR 003 — Production data ingestion for dengue-ml

- **Status:** Accepted
- **Date:** 2026-12-07
- **Owner:** ashmax77

## Context

In production, `dengue-ml` must receive new forecasting inputs and citizen photos without coupling the training/inference code to the web or mobile apps. We need a simple v1 pattern that still works in development.

## Decision

| Pipeline | Input | Trigger | Frequency | Output | Delivery to admin web |
|----------|-------|---------|-----------|--------|------------------------|
| Forecasting | Local training panel through 2026 W37; weekly NDCU suspected cases from dengue.health.gov.lk + lagged weather (NASA POWER; ADR 007) | Scheduled cron / task | Weekly | District forecasts (1/2/4 weeks; horizon-aware hybrid), intervals, model version, timestamp | Via `dengue-backend` |
| CNN habitat detection | Citizen photos in S3 | Scheduled cron (event-driven later if needed) | Daily bulk | Per-image results (potential habitat, confidence, boxes if detection) | Via `dengue-backend` |

### Forecasting (weekly)

1. Poll NDCU Weekly Dengue Updates from dengue.health.gov.lk independently of weekly issuance (ADR 011).
2. Issue by Sunday 23:00 Asia/Colombo before the Monday target, using only available cases and lagged weather.
3. Load the registered `hybrid_h1_naive` without refitting. Only explicit promotion changes the active version (ADR 010).
4. Send **results only** to the backend; retain the original payload and receipt for scoring (ADR 011).
5. Backend serves forecasts to `dengue-web`.

### CNN (daily bulk)

1. Mobile → backend → S3 (anytime uploads).
2. Daily job lists **unprocessed** images (flag, last-modified, or manifest).
3. Process one-by-one or small batches; run habitat detection.
4. Store result records (image id, prediction, confidence, timestamp, model version).
5. Push/write bulk results for backend; backend serves `dengue-web`.

### Development

Same pipeline code with different config (bucket/prefix, schedule, credentials). Manual runs and local folders / dev S3 prefixes are fine; cron is not required during active development.

## Alternatives considered

| Option | Why not (for now) |
|--------|-------------------|
| Real-time event bus for every photo | Extra infra before foundations exist |
| Web/mobile calling `dengue-ml` directly | Breaks isolation; security and deploy coupling |
| Processing all CNN work synchronously on upload | Latency and failure handling harder for v1 |

## Consequences

- Polling S3 daily is the v1 photo intake; document “processed” semantics when implementing.
- Backend remains the only API surface for web/mobile.
- Aligns with existing OpenAPI internal ML paths (`/internal/ml/*`) for result hand-off as those endpoints are implemented.

## Related

- Phased learning: [`002-phased-learning-and-module1-baseline.md`](002-phased-learning-and-module1-baseline.md)
- Retraining: [`004-supervised-retraining-not-rl.md`](004-supervised-retraining-not-rl.md)
- HITL labels: [`005-cnn-human-in-the-loop.md`](005-cnn-human-in-the-loop.md)
- Module 2 champion: [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md)
- Walk-forward / zoo / actuals: [`009`](009-walk-forward-holdout-protocol.md) · [`010`](010-forecast-metrics-and-model-zoo.md) · [`011`](011-production-actuals-feedback.md)
