# ADR 006 — Weekly epi panel uses RDHS codes (incl. Kalmunai)

- **Status:** Accepted
- **Date:** 2026-12-08
- **Owner:** ashmax77

## Context

Phase 1 in `dengue-ml` (ADR 002) loads Sri Lanka weekly dengue cases, explores them in a notebook, and writes an analysis-ready table. The raw panel has **26** reporting units: the usual 25 administrative districts plus **Kalmunai**, an RDHS unit that is not in `constants/districts.json`. Treating Kalmunai as “no code” dropped it from any code-keyed pipeline even though it contributes a full time series (~1,029 weekly rows).

## Decision

1. **Weekly case panel identity key is `rdhs_code`**, not admin `district_code` / API `districtCode`.
2. **Canonical list:** `constants/rdhs.json` (26 units). Kalmunai → **`KLM`**. Shared mirrors: OpenAPI `RdhsCode`, TS `RDHS_CODES`, Python `RDHS_CODES`.
3. **Keep `DistrictCode` (25)** for product API fields (forecasts/alerts/reports) until a later ADR deliberately widens those contracts.
4. **Phase 1 workflow completed in `dengue-ml` (`feat/weekly-cases-eda`):**
   1. Load `data/raw/srilanka_weekly_data.xlsx`
   2. EDA in `notebooks/01_eda.ipynb` (trend / seasonality / top units)
   3. Clean via `dengue_ml.data.preprocessing` → `data/processed/weekly_cases_clean.csv` (+ tracked sample under `data/sample/`)

## Alternatives considered

| Option | Why not (for now) |
|--------|-------------------|
| Leave Kalmunai with null `district_code` | Excludes a real epi series from code-keyed joins and models |
| Fold Kalmunai into Ampara (`AMP`) | Loses a distinct RDHS reporting unit present in the source |
| Replace OpenAPI `DistrictCode` with RDHS everywhere now | Premature contract break for web/mobile/backend |

## Consequences

- Module 1 / 2 baselines and weather joins key panels by **`rdhs_code`** (26 series).
- Admin-district maps and API `districtCode` stay on the 25-list until explicitly revised.
- Modules 1–2 rolling-origin champion remains [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md). Forecast export continues (ADR 003); next accuracy selection uses walk-forward ([ADR 009](009-walk-forward-holdout-protocol.md)).

## Related

- [`002-phased-learning-and-module1-baseline.md`](002-phased-learning-and-module1-baseline.md)
- [`007-module2-weather-hybrid-champion.md`](007-module2-weather-hybrid-champion.md)
- [`009-walk-forward-holdout-protocol.md`](009-walk-forward-holdout-protocol.md)
- [`../architecture.md`](../architecture.md)
- `constants/rdhs.json`, `constants/districts.json`
