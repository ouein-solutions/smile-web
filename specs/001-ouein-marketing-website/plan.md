# Implementation Plan: OUEIN Marketing Website

**Branch**: `001-ouein-marketing-website` | **Date**: 2026-11-15 | **Spec**: `specs/001-ouein-marketing-website/spec.md`  
**Input**: `specs/001-ouein-marketing-website/request.md` + `specs/001-ouein-marketing-website/spec.md`

## Summary

Implement Round 6 as a strict **mechanical port** of `ouein-landing-page-prototype/index.html` and prototype assets into the Next.js app (FR-016..FR-032), while **preserving** all reviewed backend/database/export/auth/validation/onboarding architecture and behavior (FR-033).

This revision explicitly requires:
- verbatim CSS/keyframes/`.ou-*` motion primitives and focus/details rules from the prototype,
- verbatim copy extraction into a single content module with brand casing `Ouein`,
- section-by-section React port with source line-range citations,
- script parity for pause/play, Web Audio sync, and form submit/error/success/reset while reusing existing validation/API contracts,
- fixed typography/token/layout constraints (fonts, colors, `1200px` max width, `4px` radii),
- prototype assets relocated to `public/` with no runtime dependency on prototype-folder paths,
- required visual verification workflow with synchronized prototype/app evidence at desktop and mobile viewports before merge readiness,
- automated pixel/visual diff evidence (difference images + quantitative diff results) for stabilized prototype/app renders, with masking/tolerance only when nondeterminism is explicitly documented,
- mandatory fail-fast verification ordering (sanity → lint → typecheck → focused unit → integration → E2E/visual parity → final production build),
- bounded equivalent-instance defect-pattern search across affected parity scope before continuing after a defect is found.

## Technical Context

**Language/Version**: TypeScript on Node.js 22 runtime (CI-aligned)  
**Primary Dependencies**: Next.js, React, Tailwind CSS, Zod, Auth.js, Prisma + PostgreSQL driver, ExcelJS, csv-stringify, Playwright, Vitest, Testing Library  
**Storage**: PostgreSQL (durable system of record for pilot applications and export events)  
**Testing**: ESLint, TypeScript type-check, Vitest (unit/integration), Playwright (E2E/parity)  
**Target Platform**: Vercel-hosted Next.js app with server routes  
**Project Type**: Single Next.js application (public marketing + protected `/ops` workflow)  
**Performance Goals**: static-first public delivery; retrieval/export behavior from accepted rounds remains operational  
**Constraints**: exact prototype mechanical port; no unapproved deviations; no runtime prototype-folder dependency; no enhancements in this pass; preserve reviewed backend flows unchanged unless strictly required for parity  
**Scale/Scope**: low/moderate intake volume, low-concurrency internal ops usage

## Constitution Check (Pre-Design Gate)

| Gate | Status | Notes |
|---|---|---|
| Documentation governs implementation | PASS | Plan anchored to Round 6 request + updated spec + repository evidence. |
| Static-first posture | PASS | Public page remains static-first; dynamic behavior limited to form/script controls and existing API flow. |
| Security baseline | PASS | Existing server-authoritative validation/auth boundaries preserved; no secret handling regression. |
| Architecture principles | PASS | Mechanical port path minimizes redesign risk; preserves existing reviewed backend boundaries. |
| ADR requirement for significant decisions | PASS (with proposal) | Existing ADR-001..ADR-007 retained; ADR-008 proposed for Round 6 mechanical-port governance. |
| Quality attributes defined | PASS | Parity, maintainability, and security checks are measurable and release-gated. |

## Repository Baseline

Repository evidence inspected directly: root manifests/configs, `src/`, `tests/`, `prisma/`, `scripts/`, `.github/workflows/`, `docs/decisions/`, `docs/design/`, prototype artifacts, and current feature artifacts.

| Capability | Required | Current evidence | Gap | Planned treatment |
|---|---|---|---|---|
| Manifest + lockfile | Yes | **Verified present** (`package.json`, `package-lock.json`) | None | Preserve |
| Framework + language config | Yes | **Verified present** (`next.config.ts`, `tsconfig.json`, Tailwind/PostCSS, app router) | None | Preserve |
| Reviewed backend/database/export/auth/validation/onboarding architecture | Yes (FR-033) | **Verified present** (`src/app/api/*`, `src/lib/validation/*`, `src/lib/persistence/*`, `src/lib/auth/*`, Prisma schema/migrations, setup scripts) | Must not regress during parity correction | Freeze architecture boundaries; allow only compatibility-preserving touches |
| Verbatim prototype CSS motion/focus/details rules | Yes (FR-018) | **Verified partial** (`HowItWorksSection.tsx` has custom motion implementation; not a verbatim stylesheet port) | Missing exact prototype style block parity | Port prototype style block (`index.html` lines 13-87) verbatim into app stylesheet structure for public page |
| Token/typography/layout fidelity | Yes (FR-022) | **Verified absent/partial** (`src/app/globals.css` uses non-prototype body colors; rounded-xl/2xl present in public components) | Required fonts/colors/radii/max-width not enforced globally for parity surface | Enforce Round 6 token constraints for public page |
| Verbatim copy in single module | Yes (FR-019) | **Verified absent** (public copy distributed/paraphrased across components) | No single authoritative prototype-copy source | Create single copy module; all public text references it |
| Section port with source line citations | Yes (FR-020) | **Verified absent** (no section-level `index.html` line citations) | Traceability missing at component level | Add explicit line-range citation per section component |
| Script parity (pause/play, audio sync, form states) | Yes (FR-021) | **Verified partial** (custom React logic exists; behavior divergence risk) | Must align mechanically to prototype script behavior | Port script behavior parity while reusing existing form validation/API endpoint |
| Runtime assets from `public/` only | Yes (FR-023) | **Verified absent** (`HowItWorksSection.tsx` references `../../../ouein-landing-page-prototype/assets/ouein-loop.m4a`) | Runtime dependency on prototype folder | Relocate required assets to `public/`; remove runtime prototype-path references |
| Required visual parity evidence workflow | Yes (FR-028..FR-031 + Round 7 rejection corrections) | **Verified partial** (parity Playwright projects exist) | Missing mandatory automated visual-diff outputs, quantitative diff-result recording, and nondeterminism-mask governance | Add explicit capture procedure, automated diff artifacts, quantitative recording, and release gate checks |
| CI/deployment quality wiring | Yes | **Verified partial** (`ci.yml` runs lint/build; parity/test scripts exist) | Gate criteria for Round 6 evidence not yet fully encoded | Planner to add task-level wiring and artifact checks without protected-boundary changes |

## Boundaries and Responsibilities

- **This repository owns**:
  - mechanical port implementation of public marketing page from prototype baseline,
  - intake API, canonical validation/normalization, anti-spam boundary, durable persistence,
  - protected operations retrieval/filter/export behavior.
- **This repository does not own**:
  - core smile-visualization product workflows,
  - patient-data workflows,
  - human approval records and merge authority.
- **Human/platform owned**:
  - production DB provisioning and secret operations,
  - operations-user lifecycle policy,
  - explicit approvals for any non-FR-025 deviation,
  - final visual acceptance phrase gate (`ACCEPT VISUAL 001-ouein-marketing-website`).

## Data Flow

1. Visitor consumes mechanically ported public page sections and interactions.
2. Client-side form behavior follows prototype submit/error/success/reset flow while reusing shared validation semantics.
3. Client submits to `POST /api/pilot-applications`.
4. API applies existing authoritative shared contract validation/normalization and anti-spam controls.
5. API persists valid non-spam payloads and returns success only after durable write.
6. Authorized operations users retrieve/filter/export via existing protected routes.
7. Parity artifacts (screenshots, checkpoint captures, diff list, approvals) gate merge readiness.

## UI and Interaction Design

### Mechanical-Port Invariants

1. Round 6 is implemented as a **mechanical port**, not redesign (FR-017, FR-032).
2. Prototype baseline sources are authoritative:
   - `ouein-landing-page-prototype/index.html`
   - `ouein-landing-page-prototype/assets/*`
   - `ouein-landing-page-prototype/README.md`
3. Only FR-025 replacements are pre-approved; all other differences require explicit `APPROVED_DEVIATION` (FR-026).

### Verbatim Style Port Contract

- Port prototype style block (`index.html` lines **13-87**) verbatim for public-page parity surface.
- Must preserve verbatim:
  - focus behavior (`line 22`),
  - `summary`/`details` behavior (`lines 28-31`),
  - `.ou-*` animation classes and keyframes (`lines 23-78`),
  - reduced-motion behavior (`lines 27`, `79-86`),
  - pause state class `.ou-paused` (`line 55`).
- Public-page implementation must use `4px` corners and remove `rounded-xl/2xl` treatment on parity-scoped elements.

### Verbatim Copy Extraction Contract

- Create a single prototype copy module (e.g., `src/lib/content/prototype-copy.ts`) containing verbatim copy sourced from `index.html` public content lines **92-517**.
- Public components must render copy from this module; no paraphrased inline replacements.
- Brand casing in copy is `Ouein` (FR-019).
- Allowed substitutions are limited to FR-025 decisions only.

### Section-by-Section Component Port Map (with Source Line-Range Citation)

| Prototype source range | Required component/target | Citation requirement |
|---|---|---|
| `index.html` 1-12 | head metadata in `src/app/layout.tsx` (title/description/theme-color/fonts/icon wiring) | Include source range citation in file header/comment |
| `index.html` 13-87 | public parity stylesheet | Include source range citation in stylesheet header/comment |
| `index.html` 92-106 | Header component | Include source range citation in component docblock |
| `index.html` 108-157 | Hero section component | Include source range citation in component docblock |
| `index.html` 159-184 | Gap section component | Include source range citation in component docblock |
| `index.html` 186-271 | How-it-works section component | Include source range citation in component docblock |
| `index.html` 273-300 | Example section component | Include source range citation in component docblock |
| `index.html` 302-316 | Why section component | Include source range citation in component docblock |
| `index.html` 318-349 | Pilot section component | Include source range citation in component docblock |
| `index.html` 351-382 | Privacy section component | Include source range citation in component docblock |
| `index.html` 384-418 | FAQ section component | Include source range citation in component docblock |
| `index.html` 420-497 | Apply section/form/success panel components | Include source range citation in component docblock |
| `index.html` 499-517 | Footer component | Include source range citation in component docblock |

### Script Parity Contract (Reuse Existing Validation/API)

| Prototype script range | Behavior to port | Constraint |
|---|---|---|
| `index.html` 532-550 | Pause/play toggle (`#mg-toggle`) controlling animation play state | Must match control behavior and labels |
| `index.html` 553-627 | Web Audio sound toggle + animation-offset synchronization (`#sound-toggle`) | No autoplay; sync loop offset to animation progress |
| `index.html` 630-672 | Form submit/error/success/reset state machine | Keep existing validation/API logic and endpoint contract; preserve prototype UX behavior |

Implementation note: script parity is behavioral parity. It must not replace or weaken reviewed server-side validation, anti-spam, auth, persistence, or export logic.

### Typography / Token / Layout Constraints

Public parity surface must enforce:
- Fonts: `Space Grotesk`, `Inter`, `IBM Plex Mono` (`index.html` line 12),
- Body colors: background `#FAFBF9`, text `#16232B` (`line 90`, theme-color line 8),
- Line-height `1.6` (`line 90`),
- Max width `1200px` container (`line 93` and repeated section wrappers),
- Corner radius `4px` parity treatment (no rounded-xl/2xl replacements in public parity layout).

### Asset Relocation and Runtime-Decoupling Contract

- Copy `ouein-loop.m4a` and `favicon.svg` into `public/` paths used by app runtime (FR-023).
- Remove all runtime imports/URLs pointing to `ouein-landing-page-prototype/*`.
- Prototype folder remains a build-time/reference baseline only; no runtime dependency.

## Data and Interfaces

### Core Entities (Preserved)

1. **PilotApplication**
   - `id`, `submittedAt`, `status`
   - canonical intake fields: `name`, `practice`, `email`, `location?`, `role`, `volume?`, `notes?`
   - anti-spam metadata not persisted as business payload fields
2. **ExportEvent**
   - `id`, `generatedAt`, `format`, `filterContext`, `recordCount`, `actorId`
3. **OpsUser**
   - `id`, `identifier`, `role`, `isActive` (or equivalent auth-derived claims)

### Authoritative Shared Field Contract (Preserved)

| Field | Accepted in v1 | Required | Normalization | Validation |
|---|---|---|---|---|
| `name` | Yes | Yes | trim + collapse internal spaces | 2..120 chars |
| `practice` | Yes | Yes | trim + collapse internal spaces | 2..160 chars |
| `email` | Yes | Yes | trim + lowercase domain | 6..254 chars + valid email |
| `location` | Yes | No | trim + collapse spaces | if provided, 2..120 chars |
| `role` | Yes | Yes | trim | enum: `owner` / `associate` / `manager` / `other` |
| `volume` | Yes | No | trim | enum: `1-5` / `6-15` / `16-30` / `30+` / empty |
| `notes` | Yes | No | trim edges | <=2000 chars |
| `website` (honeypot) | Yes | No | trim | non-empty => anti-spam non-write path |
| `phone`, `roleTitle`, `consent`, `ack` | No | N/A | N/A | deterministic unsupported-field rejection |

### Interface Contracts (Preserved)

- `POST /api/pilot-applications`: strict schema/normalization, unknown-key rejection, honeypot non-write path, durable-write success semantics.
- `GET /api/ops/applications`: authenticated/authorized retrieval with validated filters.
- `POST /api/ops/applications/export?format=csv|xlsx`: authenticated/authorized export with metadata + audit event.

### Normalization and Rejection Pipeline (Preserved)

1. Parse JSON (`400 INVALID_JSON` for malformed body).
2. Validate payload shape (`400 INVALID_PAYLOAD` for non-object/invalid top-level shape).
3. Reject unknown keys (`422 VALIDATION_FAILED` + `UNSUPPORTED_FIELD` issues).
4. Apply canonical validation + normalization.
5. Apply anti-spam checks.
6. For honeypot hits: return `202` generic acceptance and skip durable write.
7. Persist normalized accepted values only.

### UI/API Error Semantics (Preserved)

- Shared issue taxonomy between UI/API.
- Stable API error envelope: `code`, `message`, `issues[]`.
- Accessible UI feedback: per-field errors, summary region, first-invalid focus, no data loss on retry path.

## Security and Trust Boundaries

- Public boundary: marketing routes + intake submit endpoint.
- Protected boundary: `/ops/*`, `/api/ops/*` with authn/authz checks.
- Server validation remains authoritative.
- No patient-data acceptance scope change.
- Secrets remain outside repository.
- No logging of raw sensitive payloads.

## Implementation-Critical Decisions (Explicit)

1. Round 6 correction is a mechanical prototype port, not redesign.
2. Prototype style/script/copy become implementation source of truth for public parity surface.
3. Public parity components must carry `index.html` line-range citations.
4. Prototype copy must live in one shared module and be rendered verbatim (`Ouein` casing).
5. Pause/play, sound sync, and form state transitions must match prototype behavior while reusing existing API/validation architecture.
6. Public parity surface must enforce required fonts/colors/line-height/max-width/radius constraints.
7. Required assets (`ouein-loop.m4a`, `favicon.svg`) must be served from `public/`; runtime prototype-folder references are prohibited.
8. Only FR-025 replacements are pre-approved; all other deltas require explicit `APPROVED_DEVIATION`.
9. Merge readiness is blocked until all diffs are fixed or approved and human owner issues exact phrase `ACCEPT VISUAL 001-ouein-marketing-website`.
10. Existing reviewed backend/database/export/auth/validation/onboarding architecture is preserved as-is unless compatibility requires minimal touch.
11. Round 6 verification executes in fail-fast order: repository/dependency sanity, lint/static analysis, typecheck, focused unit tests, integration tests, E2E/visual parity, then final production build.
12. If any visual/behavior defect pattern is detected, perform a bounded equivalent-instance search across the affected parity scope and disposition all matches before resuming the pipeline.

## Dependencies and Infrastructure Closure

| Dependency | Purpose | Existing or new | Decision source | Setup responsibility |
|---|---|---|---|---|
| Node.js 22 | Runtime parity with CI | Existing requirement | CI config + plan decision | Human/dev environment |
| Next.js + React + TypeScript | Application foundation | Existing | ADR-001 | Developer maintains |
| Tailwind CSS + PostCSS | Styling framework shell | Existing | ADR-001 | Developer maintains |
| Zod | Shared canonical schema + normalization | Existing | ADR-006 | Developer maintains |
| Prisma + PostgreSQL driver | Durable persistence | Existing | ADR-002 | Developer integrates; human provisions prod |
| Auth.js | Protected ops access boundary | Existing | ADR-004 | Developer integrates; human owns policy |
| ExcelJS + csv-stringify | Export formats | Existing | FR-011/FR-012 | Developer maintains |
| Playwright + Vitest | Regression and parity verification | Existing | FR-017..FR-031 | Developer/tester maintain |
| Prototype baseline artifacts | Mechanical-port source baseline | Existing | FR-017..FR-024 + ADR-008 | Developer ports; reviewer verifies |
| Docker Compose + setup scripts | Local/test onboarding safety | Existing | ADR-005 | Developer maintains scripts; human/dev run locally |

## Environment and Onboarding Strategy (Infrastructure-Dependent Feature Requirement)

Preserved from accepted rounds:
1. one-command setup (`npm run setup`) for local DB/bootstrap checks,
2. isolated disposable test DB,
3. controlled production provisioning with human authorization,
4. protected secret management only,
5. production migration governance,
6. local/test safety guards against production targets,
7. backup/recovery/encryption/logging/least-privilege production controls,
8. one-command development flow.

## Bootstrap Contract

### Foundation status

Core foundations are present.  
**Bootstrap required for missing foundations: No.**

### Adaptation outputs required before feature completion

- verbatim prototype stylesheet integration for public parity surface,
- single prototype copy module and component consumption,
- section-by-section component port with line-range citations,
- script parity implementation for pause/play/audio/form states,
- runtime asset relocation into `public/`,
- visual verification artifacts + diff ledger + release gate evidence,
- regression proof that reviewed backend/export/auth/validation/onboarding remain operational.

## Verification Strategy

### A. Mandatory Fail-Fast Validation Ordering (Preserved + Required)

All checks run in the exact order below and stop on first failure.

| Check | Exact command or procedure | Prerequisite | Expected result | Evidence |
|---|---|---|---|---|
| Repository/dependency sanity | `npm ci --no-audit --no-fund` then `npm run setup` | Node.js + Docker | Lockfile restore and setup safety checks pass before deeper validation | Install/setup logs |
| Lint/static analysis | `npm run lint` | ESLint config | Zero lint errors | Lint log |
| Typecheck | `npm run typecheck` | TS config | Zero type errors | Typecheck log |
| Focused unit tests | `npm run test -- tests/unit` | Test DB hooks configured | Unit-level contracts pass | Vitest unit report |
| Integration tests | `npm run test -- tests/integration` | Disposable test DB lifecycle active | Integration contracts pass (including preserved backend/infrastructure scope) | Vitest integration report |
| E2E/visual parity | `npm run test:e2e:parity-gate` plus remaining required E2E routes via `npm run test:e2e` | App runnable + parity fixtures | Browser parity and critical flows pass | Playwright report + parity artifacts |
| Production build (final integrated verification) | `npm run build` | Prior checks passed | Build succeeds after integrated verification | Build log |

### B. Mandatory Visual/Behavior Parity Workflow (Round 6 Gate)

| Check | Procedure | Expected result | Evidence |
|---|---|---|---|
| Stabilized baseline + implementation capture | Serve prototype and app concurrently; ensure fonts loaded; capture stabilized paused-frame renders for both baseline and implementation at `1366x768` and `390x844` | Comparable baseline/implementation pairs at both viewport classes | Run logs + 4 baseline captures + 4 implementation captures |
| Automated visual/pixel diff generation | Run automated image comparison for every stabilized baseline/implementation pair | Objective visual diff output generated for each pair | Pixel/visual diff report output |
| Difference image artifacts | Produce machine-generated difference image per comparison pair | Every comparison has explicit changed-area artifact | Diff image set (desktop + mobile + section-level) |
| Quantitative diff recording | Record numeric diff results (changed pixels/percentage or equivalent metric) for each pair | Quantified variance is auditable | Structured diff metrics ledger |
| Masking/tolerance governance | Apply masking/tolerance only for explicitly documented nondeterministic rendering and record rationale per case | No silent masking or hidden threshold drift | Nondeterminism register + mask/tolerance config evidence |
| Section-level comparison evidence | Produce section-level comparisons for each major section (header, hero, gap, how, example, why, pilot, privacy, FAQ, apply, footer) using image-based comparison | Every major section has objective comparison evidence | Per-section baseline/implementation/diff artifacts + metrics |
| Complete difference ledger | Produce explicit list of every remaining visual/behavior delta linked to image-diff evidence | No hidden drift | Diff list artifact linked to diff images/metrics |
| Timed motion checkpoints | Validate/record how-it-works scene at `0s/5s/10s/15s/20s/25s` | Timing/sequence parity verified | Timestamped checkpoint captures |
| Interaction parity | Verify pause/play, sound toggle/audio sync, reduced-motion path, FAQ open/close, form error/success/reset + heading focus | Behavior matches prototype requirements | Playwright traces/videos/screenshots |
| Runtime asset path check | Confirm `ouein-loop.m4a` and `favicon.svg` served from `public/` and no runtime prototype-folder references | FR-023 satisfied | Network/request evidence + code references |
| Evidence policy check | Explicitly prohibit agent-written `MATCHED` status and DOM presence/element counts as substitutes for image-based comparison evidence | Visual evidence standard enforced | Review checklist sign-off |
| Merge gate + human authority check | Do not return to `AWAITING_MERGE` until all diffs are fixed or approved and phrase is exact `ACCEPT VISUAL 001-ouein-marketing-website`; human visual acceptance remains final authority | Workflow gate enforced | Human approval record |

### C. Defect-Pattern Containment Rule (Round 7)

When one defect pattern is found (visual, token, copy, behavior, or interaction), teams must execute a bounded equivalent-instance search across the affected parity scope before continuing:

1. Define the pattern signature and bounded scope (same section family, shared component variant, related viewport class, and directly affected interaction state).
2. Search and enumerate equivalent instances within that bounded scope.
3. Fix or disposition all found equivalents, then re-run the impacted fail-fast step(s) before advancing.
4. Record scope boundaries and outcomes in parity evidence to prevent one-off fixes.

## Failure and Recovery Design

- **Visual drift found**: classify each delta as fix-required or explicit deviation request; block merge until disposition complete.
- **Asset load failure**: fail parity gate; no silent fallback to prototype-folder runtime assets.
- **Animation/audio desync**: fail behavior parity check; correct timing offset logic.
- **Form failure path**: keep entered values and show retry guidance (preserved behavior).
- **Backend dependency failure**: preserve existing retry-safe/error semantics from accepted architecture.

## Quality Attributes

| Attribute | Requirement or target | Design response | Verification |
|---|---|---|---|
| Scalability | Preserve existing pilot-scale behavior | No backend scope expansion; parity work constrained to public UI and script behavior | Existing integration/E2E/regression checks |
| Reliability | No regressions in reviewed backend flows; no silent parity drift | Freeze backend boundaries + strict visual gate + explicit diff ledger | Regression suites + parity artifacts |
| Maintainability | Mechanical parity traceable to source | Single copy module, line-range citations, ADR-governed parity decisions | Code review + artifact audit |
| Security | Keep existing trust boundaries and validation authority | Reuse existing API/validation/auth architecture; no secret/patient-data scope change | Auth/validation tests + architecture review |

## Implementation Sequence (Architecture-Level)

1. Preserve reviewed backend/database/export/auth/validation/onboarding paths unchanged.
2. Port prototype global styles/mechanics verbatim (CSS/keyframes/reduced-motion/focus/details).
3. Extract prototype copy into one module and wire all public sections to it.
4. Port sections in prototype order with component-level line-range citations.
5. Port script behaviors (pause/play, audio sync, form state flow) while reusing existing validation/API.
6. Relocate required assets to `public/` and remove runtime prototype-folder references.
7. Execute mandatory fail-fast validation ordering through integration tests.
8. Execute mandatory E2E/visual parity workflow with automated image diff artifacts/metrics and apply defect-pattern containment when issues are found.
9. Run final integrated production build verification.
10. Gate merge readiness on fixed/approved differences + exact human acceptance phrase.

## Decisions, ADRs, Assumptions

### Proposed ADRs (Required by Constitution)

1. `docs/decisions/ADR-001-stack-runtime-foundation-nextjs-typescript-tailwind.md`
2. `docs/decisions/ADR-002-postgresql-prisma-persistence-for-pilot-applications.md`
3. `docs/decisions/ADR-003-persistence-boundary-and-intake-anti-spam-controls.md`
4. `docs/decisions/ADR-004-operations-access-control-boundary-for-retrieval-filter-export.md`
5. `docs/decisions/ADR-005-environment-onboarding-safety-contract-for-infrastructure-dependent-features.md`
6. `docs/decisions/ADR-006-authoritative-shared-validation-normalization-and-error-semantics.md`
7. `docs/decisions/ADR-007-prototype-parity-governance-and-deviation-disposition.md`
8. `docs/decisions/ADR-008-round6-mechanical-port-and-visual-acceptance-gate.md` (new)

### Assumptions (Non-blocking)

- Existing reviewed backend capabilities remain valid and require no architectural redesign for Round 6.
- FR-025 pre-approved replacements remain the only default deviations.
- Human owner will explicitly record any additional `APPROVED_DEVIATION` before merge readiness.

### Planner Impacts (Revision)

- Plan tasks as a mechanical port, not redesign.
- Add explicit tasks for verbatim style extraction, copy module creation, section line-range citations, script parity, and asset relocation.
- Include tasks proving no runtime references to `ouein-landing-page-prototype/*` remain in app runtime paths.
- Include full parity evidence workflow tasks (dual viewport stabilized captures, automated pixel/visual diffs, diff images, quantitative metrics, per-section comparisons, timed checkpoints, reduced-motion/FAQ/form-state checks, and nondeterminism-mask documentation where applicable).
- Preserve and rerun reviewed backend/export/auth/validation/onboarding regression tasks; do not drop accepted architecture work (including reviewed T001-T028 scope).
- Enforce fail-fast verification task ordering (sanity → lint → typecheck → focused unit → integration → E2E/visual parity → final build).
- Require bounded equivalent-instance search/disposition tasks when a defect pattern is found in parity scope.
- Add explicit merge-gate task enforcing exact phrase `ACCEPT VISUAL 001-ouein-marketing-website`.

### Human-owned Prerequisites

1. Approve/reject any non-FR-025 deviation explicitly.
2. Provide final acceptance phrase gate (`ACCEPT VISUAL 001-ouein-marketing-website`) once all differences are fixed/approved.
3. Continue ownership of operations access policy and production DB/secret/migration governance.

## Traceability

| Requirement set | Design element(s) | Verification |
|---|---|---|
| FR-003..FR-015 + AC-004..AC-018 | Preserved shared validation/API/persistence/auth/export architecture | Unit/integration/E2E regression checks |
| FR-016/FR-017/FR-032 + AC-019/AC-030 | Mechanical-port invariants and no-enhancement policy | Architecture review + diff ledger |
| FR-018/FR-022 + AC-020 | Verbatim CSS/keyframes/focus/details + token/typography constraints | Style parity checks + viewport captures |
| FR-019 + AC-021 | Single verbatim copy module with `Ouein` casing | Copy audits + section comparison |
| FR-020/FR-024 + AC-022 | Section-by-section component mapping with line-range citations and restored MUST items | Side-by-side section evidence |
| FR-021/FR-029 + AC-023 | Script behavior parity (pause/play/audio sync/form states) | Timed checkpoints + interaction traces |
| FR-023 + AC-024 | Asset relocation into `public/` and runtime decoupling from prototype folder | Runtime path verification |
| FR-025/FR-026 + AC-025 | Pre-approved replacement boundaries + explicit deviation approval policy | Diff ledger + approval references |
| FR-027 + AC-026 | Round 6 defect fixes (labels, ApplySection removal, mobile spacing, PM-014 evidence wording) | Focused regression checks + parity evidence |
| FR-028/FR-029/FR-030 + AC-027 | Required evidence package and no DOM-count parity proof | Artifact review checklist |
| FR-031 + AC-028/AC-029 | AWAITING_MERGE gate and exact acceptance phrase | Workflow gate evidence |
| FR-033 + AC-031 | Preservation of reviewed backend/database/export/auth/validation/onboarding flows | Regression suite + route checks |

## Architecture Quality Gate Result

- business-outcome closure preserved: **Yes**
- repository baseline inspected from evidence: **Yes**
- missing foundations have valid creation path: **Yes (none foundationally missing)**
- dependencies/infrastructure selected: **Yes**
- human provisioning and approval boundaries explicit: **Yes**
- failure/recovery behavior proportionate: **Yes**
- implementation-critical decisions summarized in plan: **Yes**
- blocking technical choices remaining for Planner/Developer: **No**
