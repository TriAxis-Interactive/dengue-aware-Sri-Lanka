# ADR 005 — Human-in-the-loop for CNN habitat detection

- **Status:** Accepted
- **Date:** 2026-12-07
- **Owner:** ML + label storage path; admin review UI

## Context

Citizen phone photos are diverse. Early CNN versions will err. Authorities already review reports for inspections; a light review step can improve the model without a huge upfront labeling project.

Outputs must remain framed as **potential risk habitats recommending inspection**, not confirmed mosquito presence.

## Decision

**Human-in-the-loop (HITL):** model proposes → authorities correct a **sample** → corrected labels feed periodic fine-tuning.

### Flow

1. Citizen uploads via mobile → backend → S3.
2. `dengue-ml` daily CNN produces prediction, confidence, optional boxes.
3. Result appears in `dengue-web` admin UI.
4. Authority reviews when confidence is low, flagged, or in a random sample.
5. Authority confirms or corrects label (e.g. potential habitat / not habitat / unclear) + optional notes.
6. Corrected labels are stored (backend as system of record).
7. Periodically, `dengue-ml` fine-tunes using those labels and registers a new model version.

### Admin UI (minimum)

Image, model prediction + confidence, correct-label control, optional notes. Not every photo must be reviewed.

## Alternatives considered

| Option | Why not (for now) |
|--------|-------------------|
| Fully automatic labels only | Local phone-photo domain will drift; quality stalls |
| Review every photo | Too heavy for authorities |
| External labeling vendor first | Cost/delay; HITL reuses operational review |

## Consequences

- Public API / schemas may later need fields for review status and corrected labels (contract change when implemented — bump OpenAPI then). OpenAPI `0.1.1` adds those fields and paths ([ADR 012](012-openapi-v0.1.1-hitl-media.md)).
- Fine-tune data pull and training stay in `dengue-ml`; review UX uses public backend paths.
- Aligns with supervised retraining (ADR 004), not RL.

## Related

- Production CNN intake: [`003-production-data-ingestion.md`](003-production-data-ingestion.md)
- Retraining policy: [`004-supervised-retraining-not-rl.md`](004-supervised-retraining-not-rl.md)
