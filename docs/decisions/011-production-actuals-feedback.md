# ADR 011 — Production actuals ingest and predicted-vs-actual feedback

- **Status:** Accepted
- **Date:** 2026-12-14
- **Owner:** ashmax77
- **Amended:** 2026-12-22 — WER notifications, scheduled issuance and scoring of accepted batches.
- **Amended:** 2026-12-23 — validation and production weekly actuals come from dengue.health.gov.lk; training stays on the local panel.

## Context

The local training panel and NDCU suspected cases are not interchangeable. For 2026 W37, the local panel total is 635 and the [NDCU update](https://www.dengue.health.gov.lk/wp-content/uploads/2026/09/Weekly-Dengue-Update-2026-Week-37.pdf) reports 1,156 suspected cases. The public NDCU site publishes 2026 weekly reports only, so it cannot replace the 2006–W37 training history. Validation and later weekly actuals therefore come from NDCU, and every score includes that series break. Reports may arrive weeks after a forecast has been superseded.

## Decision

### Source and availability

1. Poll [NDCU Weekly Dengue Updates](https://www.dengue.health.gov.lk/weekly-report/) independently of issuance. Discover PDF links from the index; do not hardcode filenames. Keep the local training panel separate and never copy NDCU weeks into it.
2. Use the report caption’s **covered dates** and the **current-week suspected-case column**, not the filename, cumulative total or previous-year comparison. Retain the raw PDF, URL, checksum, retrieval time and revision history. NDCU pages do not publish a release timestamp, so deadline replay assumes Monday 00:00 Asia/Colombo after week close and labels that availability as simulated. Live scoring uses the first successful retrieval time. Accept late and corrected reports for any closed week.
3. Verify all 26 RDHS codes, nonnegative integer counts and totals. Flag missing weeks, units and conflicting duplicates for reconciliation; never shift dates or treat a missing count as zero. `Nil` is an explicit zero. Keep the 2026 W38–50 validation snapshot separate from later live weeks (ADR 009).

### Weekly publication

1. Issue by **Sunday 23:00 Asia/Colombo** for the following Monday’s target week. Load the registered model without refitting. Use only inputs available at issue time. Record product horizon and actual lead separately; use direct leads through 8, then flagged last-observed persistence with a stale-data alert (ADR 009).
2. Persist an immutable issue record with batch ID, issue time, target weeks, cutoff, leads, model and input versions, 26 RDHS predictions, exact outbound payload and backend receipt. Keep development, shadow and live histories distinct.
3. Publish **25 districts × 7/14/28 days = 75 items** per complete batch, adding `KLM` to `AMP` for the product only. Retry the identical payload; deduplicate repeats and never let an older retry replace newer forecasts. No OpenAPI change.

### Feedback and model changes

- Live accuracy uses the **original on-time batch accepted by the backend**. Match each published value by issue, target, district and product horizon to NDCU counts aggregated the same way. Never score a regenerated prediction or the latest batch in its place. Report RDHS diagnostics separately. Replays, backfills, shadow predictions and late or rejected issues are not live results.
- Keep missing targets pending. On arrival, resolve all matching batches, including older ones. Version corrected scores against the revised source without rewriting predictions or counting a pair twice. Track coverage, pending weeks, freshness, rolling next-week MAE and failures.
- Score before any candidate review. Candidate training stays on the local panel through 2026 W37. Compare versioned challengers against the active model on subsequent unseen NDCU weeks. Promotion requires explicit approval; retain and explicitly restore the previous registered version for rollback. Neither retraining nor a research win changes production automatically.

## Alternatives considered

| Option | Tradeoff / why not |
|--------|-------------------|
| Use the latest report’s issue number as the target | Can assign notifications to the wrong week |
| Bake validation panels into the training image | Leaks holdout and falsifies production timing |
| Skip predicted-vs-actual logging | Less ops work; no drift signal until a full retrain experiment |
| Separate one-off scripts for “dev CSV” vs “prod CSV” | Faster short-term; two code paths and divergent bugs |
| Push actuals through OpenAPI immediately | Makes backend system of record for epi panels early; expands contract before scrape/CSV ops are proven |

## Consequences

The issue ledger and pending scores must survive restarts. A missed deadline is an operational failure, not an opportunity to backdate a forecast. Live accuracy remains unavailable until matching NDCU reports arrive.

## Related

- Production ingestion: [`003-production-data-ingestion.md`](003-production-data-ingestion.md)
- Supervised retrain: [`004-supervised-retraining-not-rl.md`](004-supervised-retraining-not-rl.md)
- Walk-forward protocol: [`009-walk-forward-holdout-protocol.md`](009-walk-forward-holdout-protocol.md)
- Metrics / zoo: [`010-forecast-metrics-and-model-zoo.md`](010-forecast-metrics-and-model-zoo.md)
- RDHS panel schema: [`006-weekly-cases-rdhs-panel.md`](006-weekly-cases-rdhs-panel.md)
