# dengue-shared

Shared contracts and documentation for the Dengue Early-Warning multi-repo system.

This repository is the single place for stable cross-cutting agreements. Backend, web, mobile, and ML stay independent but stay in sync by pinning versions of what lives here.

## Current contract

- **Version:** `0.1.0` (see `openapi/openapi.yaml` → `info.version`)
- **Public paths:** health, forecasts, reports (incl. photo upload), CNN read, alerts
- **Internal ML paths:** pending photos, CNN result batch, forecast batch

## What this repo does

- **OpenAPI** — Source of truth for the HTTP API (`openapi/openapi.yaml`). Web and mobile generate clients from tagged versions of this file.
- **Constants** — Shared reference data such as districts, statuses, and alert levels.
- **Schemas** — JSON Schemas for key payloads (`schemas/*.schema.json`).
- **Docs** — Architecture and integration notes that describe how the repos relate and how to update contracts safely.


## What this repo does not do

- Contain training code, model weights, or notebooks
- Host frontend components or mobile screens
- Run services or store citizen photos / surveillance datasets

Keep this repo lightweight. Only stable contracts and documentation belong here.
