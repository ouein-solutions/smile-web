# ADR-007: Prototype Parity Governance and Deviation Disposition

- **Status**: Proposed
- **Feature**: `001-ouein-marketing-website`
- **Date**: 2026-11-13

## Context

The feature now requires explicit prototype parity governance (FR-016), correction-cycle deferred-item closure (FR-021), browser-based desktop/mobile verification (FR-020), and approval-controlled handling of deviations (AC-019, AC-020, AC-025).  
Parity scope is not only visual sections but also baseline behavior/assets/disposition items defined by:
- `ouein-landing-page-prototype/index.html`
- `ouein-landing-page-prototype/assets/*`
- `ouein-landing-page-prototype/README.md`

Merge rejection confirmed that unresolved `DEFERRED_BY_SPEC` entries and incomplete visual/behavior parity evidence are not acceptable for merge readiness.

## Decision

Adopt a parity governance and disposition model with explicit correction-cycle closure:

1. Use prototype HTML/assets/README as the authoritative parity baseline.
2. Maintain a parity matrix for this feature that tracks each baseline item with one status:
   - `MATCHED`
   - `APPROVED_DEVIATION`
   - `DEFERRED_BY_SPEC`
3. `DEFERRED_BY_SPEC` is a temporary implementation-tracking state only and is forbidden at merge readiness.
4. Require explicit human approval reference for every `APPROVED_DEVIATION`.
5. Treat any unapproved deviation or unresolved deferred item as release-blocking for this feature.
6. Require each previously deferred area (`DEV-002`..`DEV-008`) to resolve by merge as either:
   - implemented parity (`MATCHED`), or
   - explicit `APPROVED_DEVIATION` with item-specific human approval reference.
7. Include assets and behavior parity in scope (including favicon, FAQ interaction behavior, pause/play controls, optional user-triggered background audio intent, and reduced-motion-safe behavior unless explicitly approved otherwise).
8. Include README launch-content dispositions (placeholder resolution requirements) in release-readiness checks.
9. Require browser-based parity verification evidence at representative desktop and mobile viewports before merge readiness approval.

## Alternatives and Trade-offs

1. **Informal/manual parity checks only**
   - Pros: less process overhead.
   - Cons: low traceability; high risk of unnoticed drift.
2. **Pixel-perfect snapshot equality requirement**
   - Pros: strict deterministic visual parity.
   - Cons: too brittle for responsive/accessibility-safe implementation differences.
3. **Ignore README dispositions and verify only HTML sections**
   - Pros: smaller verification surface.
   - Cons: misses required launch-content and asset obligations.
4. **Allow deferred carry-forward into merge-ready state**
   - Pros: lower short-term implementation pressure.
   - Cons: directly violates FR-021/AC-025 and caused merge rejection.

## Consequences

- Release readiness now requires explicit parity evidence, not only functional tests.
- Deviation handling becomes auditable and tied to human approval responsibilities.
- Planning/testing must include parity-verification tasks and evidence collection across desktop and mobile viewports.
- Deferred parity entries must be actively closed rather than rolled forward.

## Operational and Testing Impact

- Verification must include parity matrix/deviation register review against the baseline sources.
- Browser checks must cover required sections, navigation intent, apply behavior, FAQ interaction, pause/play controls, optional audio behavior, key assets, and reduced-motion/accessibility intent at representative desktop/mobile viewports.
- Release checklists must fail if any parity item is unresolved (`DEFERRED_BY_SPEC`) or unapproved.

## Source of Decision

- `specs/001-ouein-marketing-website/spec.md` FR-016, FR-018, FR-019, FR-020, FR-021, AC-019, AC-020, AC-022, AC-023, AC-024, AC-025.
- `ouein-landing-page-prototype/README.md` parity/disposition expectations.
- Constitution requirements for documentation-governed delivery and quality gates.

## Assumptions Requiring Confirmation

- Human owner will provide explicit approval records for intentional parity deviations.
- Representative viewport classes for parity evidence are desktop (1366x768 class) and mobile (390x844 class) unless superseded by approved requirement change.
