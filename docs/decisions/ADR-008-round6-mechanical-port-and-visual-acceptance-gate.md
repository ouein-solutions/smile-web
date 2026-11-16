# ADR-008: Round 6 Mechanical Port and Visual Acceptance Gate

- **Status**: Proposed
- **Feature**: `001-ouein-marketing-website`
- **Date**: 2026-11-15

## Context

Round 6 merge was not accepted because the public page was implemented from paraphrased requirements rather than a mechanical port of `ouein-landing-page-prototype/index.html` and baseline assets.  
Updated requirements (FR-016..FR-033, AC-019..AC-031) now require exact reproduction-first behavior with strict visual verification and explicit acceptance gating, while preserving already reviewed backend/database/export/auth/validation/onboarding architecture.

## Decision

Adopt a Round 6 parity governance model that is implementation-directive, not advisory:

1. **Mechanical port source of truth**
   - Public page architecture is an exact mechanical port of:
     - `ouein-landing-page-prototype/index.html`
     - `ouein-landing-page-prototype/assets/*`
     - `ouein-landing-page-prototype/README.md`
   - This pass is not a redesign and must not add enhancements.

2. **Verbatim style behavior**
   - Port prototype CSS behavior verbatim, including keyframes, `.ou-*` classes, reduced-motion rules, focus behavior, and `details/summary` rules.

3. **Verbatim copy authority**
   - Extract prototype copy into one content module with no paraphrasing.
   - Brand casing in that module is `Ouein`.

4. **Traceable section porting**
   - Port each public section from `index.html` into React components.
   - Each section component must cite prototype `index.html` line ranges.

5. **Script parity with backend preservation**
   - Port pause/play, Web Audio sync to animation progress, and form submit/error/success/reset behavior.
   - Preserve existing reviewed validation/API authority and contracts (no weakening/replacement).

6. **Token and layout constraints**
   - Enforce Round 6 typography/tokens/layout constraints:
     - `Space Grotesk`, `Inter`, `IBM Plex Mono`
     - body `#FAFBF9` / `#16232B`
     - line-height `1.6`
     - max width `1200px`
     - `4px` corners (remove rounded-xl/2xl treatment on parity surface)

7. **Runtime asset decoupling**
   - Required assets (`ouein-loop.m4a`, `favicon.svg`) must be served from `public/`.
   - Runtime references to prototype-folder paths are prohibited.

8. **Visual acceptance workflow as release gate**
   - Required evidence includes stabilized prototype baseline + implementation captures at `1366x768` and `390x844`, synchronized paused-frame comparisons, section-by-section outputs, complete difference ledger, timed checkpoints (`0/5/10/15/20/25s`), reduced-motion, FAQ interaction, and form error/success/reset states.
   - Automated pixel/visual diff must run for each baseline/implementation comparison and produce:
     - objective diff output,
     - a difference image artifact,
     - a quantitative diff result record.
   - Masking/tolerance is allowed only for explicitly documented nondeterministic rendering and must be evidenced per case.
   - Agent-written `MATCHED` status and DOM presence/counts are not accepted as parity evidence or substitutes for image comparison.
   - Workflow must not return to merge readiness until all differences are fixed or explicitly approved by the human owner with exact phrase `ACCEPT VISUAL 001-ouein-marketing-website`.

9. **Preservation contract**
   - Reviewed backend/database/export/auth/validation/onboarding capabilities remain architecture-preserved through this correction pass.

10. **Fail-fast verification ordering**
   - Round 6 verification executes in this order: repository/dependency sanity, lint/static analysis, typecheck, focused unit tests, integration tests, E2E/visual parity, and final production build.
   - Each stage is fail-fast; later stages do not execute when an earlier gate fails.

11. **Equivalent-instance defect containment**
   - When one defect pattern is found, teams must run a bounded equivalent-instance search across the affected parity scope and disposition all matches before continuing.

## Alternatives and Trade-offs

1. **Continue requirement-level reinterpretation instead of mechanical port**
   - Pros: more implementation flexibility.
   - Cons: repeats merge failure root cause; unacceptable drift risk.

2. **Pure pixel-diff gate only**
   - Pros: deterministic rendering comparison.
   - Cons: insufficient for behavior checks (timing/audio/form/reduced-motion) and still needs human deviation governance.

3. **Allow prototype-folder runtime dependency**
   - Pros: faster short-term implementation.
   - Cons: fragile deployment/runtime coupling; violates FR-023.

## Consequences

- Public-page implementation becomes traceable directly to prototype source lines.
- Visual/behavior evidence burden increases but materially reduces silent drift risk through objective image comparison and quantitative records.
- Backend and operations architecture remains stable and regression-tested rather than redesigned.
- Release readiness now requires explicit human visual acceptance phrase after diff disposition.
- Validation runtime is controlled by fail-fast ordering so expensive parity checks run only after cheaper gates pass.

## Operational and Testing Impact

- Playwright parity artifacts must include both viewport classes, timed checkpoint evidence, and objective image-diff outputs.
- Verification outputs must include section-level baseline/implementation/diff artifacts plus quantitative diff records.
- Any masking/tolerance use must be explicitly documented as nondeterminism handling.
- Validation execution must follow fail-fast gate ordering; defect patterns trigger bounded equivalent-instance search before pipeline continuation.
- Regression suites for intake/auth/export/onboarding remain mandatory to prove FR-033 preservation.

## Source of Decision

- `specs/001-ouein-marketing-website/spec.md` FR-016..FR-033, AC-019..AC-031.
- `specs/001-ouein-marketing-website/request.md` Round 6 merge-not-accepted directive.
- `ouein-landing-page-prototype/index.html`
- `ouein-landing-page-prototype/README.md`
- ADR-006 and ADR-007 (preserved governance context).

## Assumptions Requiring Confirmation

- Human owner remains the only authority to approve non-FR-025 visual deviations.
- Existing reviewed backend architecture remains functionally acceptable and should not be expanded in this correction pass.
