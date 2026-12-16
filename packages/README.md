# packages

Lightweight shared helpers for consumers that are not ready for full OpenAPI codegen yet.

Prefer generating API clients from `../openapi/openapi.yaml`. Use these packages only for stable enums and constants that must match `../constants/*.json`.

| Package | Path | Consumers |
|---------|------|-----------|
| `@dengue-aware/shared` | `ts/` | `dengue-web`, `dengue-mobile` |
| `dengue_shared` | `python/` | `dengue-backend`, `dengue-ml` |

When enums change in OpenAPI or `constants/`, update these packages in the same PR/tag. Package version **0.1.1** matches OpenAPI `0.1.1` (HITL review types + `CNN_REVIEW_ACTIONS`).
