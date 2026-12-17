# ADR-006: Authoritative Shared Validation, Normalization, and Error Semantics

- **Status**: Proposed
- **Feature**: `001-ouein-marketing-website`
- **Date**: 2026-11-12

## Context

The feature specification now requires canonical field-level validation parity across client and server (FR-013), deterministic rejection of unknown/malformed payloads (FR-014), and consistent UI/API correction semantics (FR-015).  
Current repository evidence shows validation logic exists, but field contract and acceptance behavior are not yet aligned to the canonical v1 contract in spec.md.

## Decision

Adopt one authoritative shared intake contract consumed by both UI and API.

1. Define canonical v1 accepted input keys as:
   - `name`, `practice`, `email`, `location?`, `role`, `volume?`, `notes?`, `website` (honeypot).
2. Treat `phone`, `roleTitle`, and consent/ack payload fields as unsupported in v1 and reject them as unknown fields.
3. Implement one shared schema/contract module that contains:
   - field definitions,
   - normalization rules,
   - validation constraints,
   - issue-code taxonomy.
4. API submission acceptance pipeline is strict and deterministic:
   - invalid JSON / invalid top-level shape rejected,
   - unknown keys rejected,
   - invalid field values rejected,
   - no silent coercion of unsupported input.
5. Normalize accepted values before anti-spam checks and persistence; persist normalized values only.
6. Keep anti-spam honeypot behavior as a no-durable-write path when `website` is non-empty, returning `202` generic acceptance semantics to avoid bot-oracle leakage.
7. Use one shared issue-code model across UI/API so the same invalid condition maps to the same correction intent.

## Alternatives and Trade-offs

1. **Separate UI and API schemas**
   - Pros: independent evolution per layer.
   - Cons: high drift risk; violates FR-013 and FR-015 intent.
2. **API-only strict validation, minimal client validation**
   - Pros: lower UI complexity.
   - Cons: weak UX/accessibility; delayed correction guidance.
3. **Accept unknown keys and ignore them**
   - Pros: backward compatibility ease.
   - Cons: violates FR-014 and weakens trust/data quality boundaries.

## Consequences

- Existing field model and tests must be aligned to canonical v1 contract.
- Shared-contract module becomes architecture-critical and must be maintained with any schema change.
- Intake route behavior becomes explicitly deterministic for malformed/unknown inputs.
- UI feedback implementation must map server issue codes consistently.

## Operational and Testing Impact

- Unit and integration suites must include:
  - boundary/normalization checks for each canonical field,
  - unknown-field rejection coverage,
  - malformed payload rejection coverage,
  - cross-channel issue-code consistency checks.
- Release evidence must demonstrate no durable write on honeypot anti-spam path.

## Source of Decision

- `specs/001-ouein-marketing-website/spec.md` FR-013, FR-014, FR-015, FR-017 and AC-014..AC-018, AC-021.
- Prototype intake contract signals from `ouein-landing-page-prototype/README.md`.
- Constitution security and architecture-quality requirements.

## Assumptions Requiring Confirmation

- Human owner confirms v1 exclusion of `phone`, `roleTitle`, and consent/ack payload keys remains approved scope.
- Future schema additions will be introduced only by approved spec changes and corresponding contract updates.

## Feature 004: Location and Optional Contact Phone

The [approved Feature 004 scope](../../specs/004-marketing-evidence-intake/spec.md) replaces the optional public `location` input with required `city` and `state` and accepts optional business `phone`. The strict shared schema and existing API issue taxonomy remain authoritative. Other legacy or unknown keys remain unsupported.

Use the pinned `libphonenumber-js/max` metadata for client and server validation and E.164 normalization. A digit-count or `+1` check alone cannot distinguish US and territory numbers from other North American numbering regions. This parser needs no lookup service, checks plausibility rather than reachability, and does not send phone data outside the application. Do not accept extensions.
