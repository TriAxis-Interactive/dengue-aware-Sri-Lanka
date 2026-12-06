# ADR 001 — Multilingual Agent Orchestrator location

- **Status:** Accepted
- **Date:** 2026-12-06
- **Owner:** ashmax77

## Context

Module 3 adds a multilingual (Sinhala / Tamil / English) agent that answers public-health questions and calls tools (forecasts, habitat detection, prevention guidance). It could live as its own service or inside the existing FastAPI app.

## Decision

Keep the **Multilingual Agent Orchestrator inside `dengue-backend`** (FastAPI routes + tool definitions) for v1.

## Alternatives considered

| Option | Why not (for now) |
|--------|-------------------|
| Separate lightweight agent service | Extra deploy/auth surface before foundations exist |
| Inside `dengue-ml` | Couples chat/RAG to heavy training workloads |
| Inside `dengue-web` only | Other clients (mobile) could not share the same tools safely |

## Consequences

- ashmax77 / backend work owns agent HTTP surface next to other APIs; still uses `serviceAuth` / `bearerAuth` patterns from OpenAPI as they are defined.
- Web and mobile call the agent **only through the backend**, never ML or S3 directly.
- If GPU/RAG load grows later, we can extract a service without changing the product idea — record that as a new ADR.

## Related

- Phased delivery: [`002-phased-learning-and-module1-baseline.md`](002-phased-learning-and-module1-baseline.md)
- Ownership: [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md), `dengue-backend/README.md`
