# ADR 004 — Continuous improvement via supervised retraining (not RL)

- **Status:** Accepted
- **Date:** 2026-12-07
- **Owner:** ashmax77

## Context

After release, models should improve as new dengue reports and citizen photos arrive. Reinforcement learning (RL) was considered for “continuous improvement.”

## Decision

Use **scheduled supervised retraining / fine-tuning** on newly arrived labeled or official data. **Do not** use reinforcement learning for core forecasting or habitat-detection models.

### Forecasting

- Score original accepted forecasts against matching NDCU weekly actuals before any later candidate review ([ADR 011](011-production-actuals-feedback.md)). Training remains on the local panel through 2026 W37.
- Retrain and register a candidate separately from issuance. Compare with the active model on subsequent unseen weeks.
- Require explicit promotion and keep the previous version available for rollback.

### CNN habitat detection

- Daily inference on new photos.
- Authorities correct a sample of labels (human-in-the-loop — see ADR 005).
- Periodically (weekly/monthly) fine-tune on corrected labels; register and deploy the new version.

## Alternatives considered

| Option | Why not (for now) |
|--------|-------------------|
| Reinforcement learning on forecasts/CNN | Tasks are prediction, not sequential action/reward; added complexity without clear accuracy gain |
| Pure online learning without versioned retrain | Harder to evaluate, rollback, and audit for public-health use |

## Consequences

- Improvement path matches cron-based production flows (ADR 003).
- Clear metrics (MAE/RMSE/MASE, detection precision/recall) stay primary.
- Optional later: RL only if a **decision/recommendation** layer is added on top of forecasts (resource allocation), not for the predictors themselves.

## Related

- Production ingestion: [`003-production-data-ingestion.md`](003-production-data-ingestion.md)
- HITL: [`005-cnn-human-in-the-loop.md`](005-cnn-human-in-the-loop.md)
