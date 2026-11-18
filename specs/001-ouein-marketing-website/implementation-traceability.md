# Implementation Traceability — 001 OUEIN Marketing Website (Baseline + Correction Scope)

## Scope

- Tasks reflected in this artifact:
  - `T024` baseline traceability completion (`FR-001..FR-012`, `AC-001..AC-013`)
  - `T032` correction-scope traceability refresh (`FR-013..FR-021`, `AC-014..AC-025`)
  - `T041` final correction verification and handoff closure (`FR-022..FR-033`, `AC-026..AC-031`)
- Governing sources:
  - `specs/001-ouein-marketing-website/spec.md`
  - `specs/001-ouein-marketing-website/plan.md` (Traceability + Verification Strategy)
  - `docs/decisions/ADR-001-stack-runtime-foundation-nextjs-typescript-tailwind.md`
  - `docs/decisions/ADR-002-postgresql-prisma-persistence-for-pilot-applications.md`
  - `docs/decisions/ADR-003-persistence-boundary-and-intake-anti-spam-controls.md`
  - `docs/decisions/ADR-004-operations-access-control-boundary-for-retrieval-filter-export.md`
  - `docs/decisions/ADR-006-authoritative-shared-validation-normalization-and-error-semantics.md`
  - `docs/decisions/ADR-007-prototype-parity-governance-and-deviation-disposition.md`

## Baseline Requirement Traceability (`FR-001..FR-012`)

| Requirement | Acceptance criteria | Implementation evidence | Verification evidence | Execution-log references |
|---|---|---|---|---|
| `FR-001` visitor-facing prototype-aligned marketing experience | `AC-001`, `AC-002` | `src/app/page.tsx`<br>`src/components/sections/public-sections.tsx`<br>`src/components/navigation/MainNav.tsx`<br>`src/lib/content/section-map.ts` | `tests/unit/sections.spec.tsx`<br>`tests/unit/navigation.spec.tsx`<br>`tests/e2e/us1-marketing-navigation.spec.ts` | `2026-11-11T14:14:56+02:00 \| T010 \| Reviewer \| APPROVE`<br>`2026-11-11T14:47:40+02:00 \| T011 \| Reviewer \| APPROVE`<br>`2026-11-11T14:57:21+02:00 \| T012 \| Reviewer \| APPROVE` |
| `FR-002` pilot-fit context and application CTA visibility | `AC-003` | `src/components/sections/public-sections.tsx`<br>`src/components/sections/ApplySection.tsx` | `tests/unit/sections.spec.tsx`<br>`tests/e2e/us1-marketing-navigation.spec.ts` | `2026-11-11T14:14:56+02:00 \| T010 \| Reviewer \| APPROVE`<br>`2026-11-11T14:57:21+02:00 \| T012 \| Reviewer \| APPROVE` |
| `FR-003` canonical clinic/business-only intake fields and anti-spam handling | `AC-004` | `src/components/form/PilotApplicationForm.tsx`<br>`src/lib/validation/pilot-application-contract.ts`<br>`src/app/api/pilot-applications/route.ts`<br>`src/lib/anti-spam/intake-anti-spam.ts` | `tests/unit/pilot-form-ui.spec.tsx`<br>`tests/integration/pilot-intake-route.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-11T15:20:15+02:00 \| T013 \| Reviewer \| APPROVE`<br>`2026-11-11T16:22:12+02:00 \| T014 \| Reviewer \| APPROVE`<br>`2026-11-11T21:54:17+02:00 \| T016 \| Reviewer \| APPROVE` |
| `FR-004` immediate accessible client-side validation feedback | `AC-004` | `src/components/form/PilotApplicationForm.tsx`<br>`src/components/form/usePilotSubmit.ts`<br>`src/lib/validation/issue-taxonomy.ts` | `tests/unit/pilot-form-ui.spec.tsx`<br>`tests/integration/us2-intake-failure-retry.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-11T15:20:15+02:00 \| T013 \| Reviewer \| APPROVE`<br>`2026-11-11T17:01:48+02:00 \| T015 \| Reviewer \| APPROVE`<br>`2026-11-13T13:25:51+02:00 \| T027 \| Reviewer \| APPROVE` |
| `FR-005` durable record creation + submit success feedback | `AC-005` | `src/app/api/pilot-applications/route.ts`<br>`src/lib/persistence/pilot-application-repository.ts`<br>`src/components/form/usePilotSubmit.ts` | `tests/integration/pilot-intake-route.spec.ts`<br>`tests/integration/us2-intake-failure-retry.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-11T16:22:12+02:00 \| T014 \| Reviewer \| APPROVE`<br>`2026-11-11T17:01:48+02:00 \| T015 \| Reviewer \| APPROVE`<br>`2026-11-11T21:54:17+02:00 \| T016 \| Reviewer \| APPROVE` |
| `FR-006` retry-safe submit failure guidance with retained values | `AC-006`, `AC-013` | `src/components/form/usePilotSubmit.ts`<br>`src/components/form/PilotApplicationForm.tsx` | `tests/unit/pilot-form-ui.spec.tsx`<br>`tests/integration/us2-intake-failure-retry.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-11T17:01:48+02:00 \| T015 \| Reviewer \| APPROVE`<br>`2026-11-11T21:54:17+02:00 \| T016 \| Reviewer \| APPROVE`<br>`2026-11-13T15:23:53+02:00 \| T031 \| Reviewer \| APPROVE` |
| `FR-007` explicit patient-data exclusion messaging in apply flow | `AC-007` | `src/components/sections/ApplySection.tsx`<br>`src/components/form/PilotApplicationForm.tsx`<br>`src/lib/domain/pilot-application.ts` | `tests/unit/sections.spec.tsx`<br>`tests/unit/pilot-form-ui.spec.tsx`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-11T14:14:56+02:00 \| T010 \| Reviewer \| APPROVE`<br>`2026-11-11T15:20:15+02:00 \| T013 \| Reviewer \| APPROVE`<br>`2026-11-11T21:54:17+02:00 \| T016 \| Reviewer \| APPROVE` |
| `FR-008` operations-only access to stored applications | `AC-008` | `src/middleware.ts`<br>`src/lib/auth/session-guards.ts`<br>`src/app/api/ops/applications/route.ts`<br>`src/app/api/ops/applications/export/route.ts` | `tests/integration/ops-auth.spec.ts`<br>`tests/integration/ops-retrieval-route.spec.ts`<br>`tests/integration/ops-export-route.spec.ts`<br>`tests/e2e/us3-ops-retrieval.spec.ts` | `2026-11-11T13:45:43+02:00 \| T008 \| Reviewer \| APPROVE`<br>`2026-11-11T23:13:35+02:00 \| T018 \| Reviewer \| APPROVE`<br>`2026-11-12T01:30:29+02:00 \| T020 \| Reviewer \| APPROVE` |
| `FR-009` operations retrieval view with summary record fields | `AC-008`, `AC-009` | `src/app/ops/applications/page.tsx`<br>`src/components/ops/OpsApplicationsPage.tsx`<br>`src/app/api/ops/applications/route.ts`<br>`src/lib/reporting/reporting-query.ts` | `tests/unit/ops-page-states.spec.tsx`<br>`tests/integration/ops-retrieval-route.spec.ts`<br>`tests/e2e/us3-ops-retrieval.spec.ts` | `2026-11-11T22:54:43+02:00 \| T017 \| Reviewer \| APPROVE`<br>`2026-11-11T23:13:35+02:00 \| T018 \| Reviewer \| APPROVE`<br>`2026-11-12T00:59:17+02:00 \| T019 \| Reviewer \| APPROVE` |
| `FR-010` retrieval filter/search narrowing and retry-safe failure path | `AC-010`, `AC-013` | `src/app/api/ops/applications/route.ts`<br>`src/lib/validation/ops-filter-schema.ts`<br>`src/lib/reporting/reporting-query.ts`<br>`src/components/ops/OpsApplicationsPage.tsx` | `tests/integration/ops-retrieval-route.spec.ts`<br>`tests/unit/ops-page-states.spec.tsx`<br>`tests/e2e/us3-ops-retrieval.spec.ts` | `2026-11-11T23:13:35+02:00 \| T018 \| Reviewer \| APPROVE`<br>`2026-11-12T00:59:17+02:00 \| T019 \| Reviewer \| APPROVE` |
| `FR-011` full/filtered export in CSV and XLSX formats | `AC-011`, `AC-013` | `src/app/api/ops/applications/export/route.ts`<br>`src/components/ops/ExportControls.tsx`<br>`src/lib/reporting/reporting-query.ts`<br>`src/lib/persistence/export-event-repository.ts` | `tests/integration/ops-export-route.spec.ts`<br>`tests/integration/us4-export-parity.spec.ts`<br>`tests/unit/export-controls.spec.tsx`<br>`tests/e2e/us4-ops-export.spec.ts` | `2026-11-12T01:30:29+02:00 \| T020 \| Reviewer \| APPROVE`<br>`2026-11-12T08:04:36+02:00 \| T021 \| Reviewer \| APPROVE`<br>`2026-11-12T08:22:33+02:00 \| T022 \| Reviewer \| APPROVE` |
| `FR-012` export metadata completeness and retrieval/export parity | `AC-011`, `AC-012` | `src/app/api/ops/applications/export/route.ts`<br>`src/lib/reporting/reporting-metadata.ts`<br>`src/lib/reporting/reporting-query.ts` | `tests/integration/reporting-parity.spec.ts`<br>`tests/integration/ops-export-route.spec.ts`<br>`tests/integration/us4-export-parity.spec.ts`<br>`tests/e2e/us4-ops-export.spec.ts` | `2026-11-11T13:54:25+02:00 \| T009 \| Reviewer \| APPROVE`<br>`2026-11-12T08:22:33+02:00 \| T022 \| Reviewer \| APPROVE`<br>`2026-11-12T18:38:21+02:00 \| T023 \| Reviewer \| APPROVE` |

## Baseline Acceptance Coverage Check (`AC-001..AC-013`)

| Acceptance criterion | Requirement linkage | Verification evidence |
|---|---|---|
| `AC-001` | `FR-001` | `tests/unit/sections.spec.tsx`, `tests/e2e/us1-marketing-navigation.spec.ts` |
| `AC-002` | `FR-001` | `tests/unit/navigation.spec.tsx`, `tests/e2e/us1-marketing-navigation.spec.ts` |
| `AC-003` | `FR-002` | `tests/unit/sections.spec.tsx`, `tests/e2e/us1-marketing-navigation.spec.ts` |
| `AC-004` | `FR-003`, `FR-004` | `tests/unit/pilot-form-ui.spec.tsx`, `tests/integration/pilot-intake-route.spec.ts` |
| `AC-005` | `FR-005` | `tests/integration/us2-intake-failure-retry.spec.ts`, `tests/e2e/us2-pilot-submit.spec.ts` |
| `AC-006` | `FR-006` | `tests/integration/us2-intake-failure-retry.spec.ts`, `tests/e2e/us2-pilot-submit.spec.ts` |
| `AC-007` | `FR-007` | `tests/unit/pilot-form-ui.spec.tsx`, `tests/e2e/us2-pilot-submit.spec.ts` |
| `AC-008` | `FR-008`, `FR-009` | `tests/integration/ops-auth.spec.ts`, `tests/integration/ops-retrieval-route.spec.ts`, `tests/e2e/us3-ops-retrieval.spec.ts` |
| `AC-009` | `FR-009` | `tests/unit/ops-page-states.spec.tsx`, `tests/integration/ops-retrieval-route.spec.ts`, `tests/e2e/us3-ops-retrieval.spec.ts` |
| `AC-010` | `FR-010` | `tests/integration/ops-retrieval-route.spec.ts`, `tests/e2e/us3-ops-retrieval.spec.ts` |
| `AC-011` | `FR-011`, `FR-012` | `tests/integration/ops-export-route.spec.ts`, `tests/integration/us4-export-parity.spec.ts`, `tests/e2e/us4-ops-export.spec.ts` |
| `AC-012` | `FR-012` | `tests/integration/reporting-parity.spec.ts`, `tests/integration/ops-export-route.spec.ts`, `tests/e2e/us4-ops-export.spec.ts` |
| `AC-013` | `FR-006`, `FR-010`, `FR-011` | `tests/integration/us2-intake-failure-retry.spec.ts`, `tests/unit/ops-page-states.spec.tsx`, `tests/unit/export-controls.spec.tsx`, `tests/e2e/us3-ops-retrieval.spec.ts`, `tests/e2e/us4-ops-export.spec.ts` |

## Correction-Scope Requirement Traceability (`FR-013..FR-021`)

| Requirement | Acceptance criteria | Implementation evidence | Verification evidence | Execution-log references |
|---|---|---|---|---|
| `FR-013` authoritative shared validation + normalization contract | `AC-014`, `AC-015` | `src/lib/validation/pilot-application-contract.ts`<br>`src/components/form/PilotApplicationForm.tsx`<br>`src/app/api/pilot-applications/route.ts`<br>`src/lib/persistence/pilot-application-repository.ts` | `tests/unit/validation/pilot-application-schema.spec.ts`<br>`tests/integration/pilot-intake-route.spec.ts`<br>`tests/integration/us2-canonical-boundaries.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-13T12:01:58+02:00 \| T025 \| Reviewer \| APPROVE`<br>`2026-11-13T12:20:53+02:00 \| T026 \| Reviewer \| APPROVE`<br>`2026-11-13T14:12:36+02:00 \| T028 \| Reviewer \| APPROVE`<br>`2026-11-14T08:58:40+02:00 \| T031 \| Reviewer \| APPROVE` |
| `FR-014` deterministic unknown/malformed rejection semantics | `AC-016`, `AC-017` | `src/app/api/pilot-applications/route.ts`<br>`src/lib/validation/pilot-application-contract.ts` | `tests/integration/pilot-intake-route.spec.ts`<br>`tests/integration/us2-canonical-boundaries.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-13T12:20:53+02:00 \| T026 \| Reviewer \| APPROVE`<br>`2026-11-13T14:12:36+02:00 \| T028 \| Reviewer \| APPROVE`<br>`2026-11-14T08:56:41+02:00 \| T031 \| Tester \| PASS`<br>`2026-11-14T08:58:40+02:00 \| T031 \| Reviewer \| APPROVE` |
| `FR-015` UI/API validation-semantic consistency | `AC-018` | `src/lib/validation/issue-taxonomy.ts`<br>`src/components/form/usePilotSubmit.ts`<br>`src/components/form/PilotApplicationForm.tsx`<br>`src/app/api/pilot-applications/route.ts` | `tests/unit/pilot-form-ui.spec.tsx`<br>`tests/integration/us2-intake-failure-retry.spec.ts`<br>`tests/integration/us2-canonical-boundaries.spec.ts` | `2026-11-13T13:25:51+02:00 \| T027 \| Reviewer \| APPROVE`<br>`2026-11-13T14:12:36+02:00 \| T028 \| Reviewer \| APPROVE`<br>`2026-11-14T08:56:41+02:00 \| T031 \| Tester \| PASS` |
| `FR-016` mandatory Round 6 correction route governance (`Analyst -> Architect -> Planner -> human reapproval -> build`) | `AC-019` | `specs/001-ouein-marketing-website/request.md`<br>`specs/001-ouein-marketing-website/plan.md`<br>`specs/001-ouein-marketing-website/execution-log.md` | `specs/001-ouein-marketing-website/execution-log.md` specialist-route chain + approval checkpoints | `2026-11-16T14:57:21+02:00 \| T040 \| Orchestrator \| RESUMED`<br>`2026-11-16T14:57:21+02:00 \| T040 \| Reviewer \| APPROVE` |
| `FR-017` exact mechanical rebuild from `ouein-landing-page-prototype/index.html` baseline | `AC-019` | `src/lib/content/prototype-copy.ts`<br>`src/components/sections/public-sections.tsx`<br>`docs/design/prototype-parity-matrix.md` | `tests/e2e/us1-prototype-parity.spec.ts` section + visual parity evidence (`parity-desktop`, `parity-mobile`) | `2026-11-13T14:42:48+02:00 \| T029 \| Reviewer \| APPROVE`<br>`2026-11-16T15:00:13+02:00 \| T041 \| Developer \| IMPLEMENTED` |
| `FR-018` verbatim prototype CSS/design primitive port (keyframes, `.ou-*`, reduced motion, focus, `details/summary`) | `AC-020` | `src/app/globals.css`<br>`src/lib/content/prototype-copy.ts` | `tests/e2e/us1-prototype-parity.spec.ts` visual-diff and behavioral assertions | `2026-11-13T14:42:48+02:00 \| T029 \| Reviewer \| APPROVE`<br>`2026-11-16T15:00:13+02:00 \| T041 \| Developer \| IMPLEMENTED` |
| `FR-019` verbatim copy extraction into single content module with brand casing `Ouein` | `AC-021` | `src/lib/content/prototype-copy.ts`<br>`src/components/sections/public-sections.tsx` | `tests/e2e/us1-prototype-parity.spec.ts` copy/section assertions | `2026-11-13T22:40:27+02:00 \| T033 \| Reviewer \| APPROVE` |
| `FR-020` section ports preserve style values and include `index.html` line-range citations | `AC-022` | `src/components/sections/public-sections.tsx` line-range annotations<br>`src/components/sections/HowItWorksSection.tsx` line-range annotations | `tests/e2e/us1-prototype-parity.spec.ts` MUST-RESTORE section parity checks | `2026-11-13T22:40:27+02:00 \| T033 \| Reviewer \| APPROVE`<br>`2026-11-16T15:00:13+02:00 \| T041 \| Developer \| IMPLEMENTED` |
| `FR-021` script behavior parity (pause/play, audio sync, submit/error/success/reset) while preserving existing validation/API logic | `AC-023` | `src/components/sections/HowItWorksSection.tsx`<br>`src/components/form/PilotApplicationForm.tsx`<br>`src/components/form/usePilotSubmit.ts` | `tests/e2e/us1-prototype-parity.spec.ts` interaction checkpoints<br>`tests/e2e/us2-pilot-submit.spec.ts` submit/error/success/reset parity | `2026-11-14T00:19:33+02:00 \| T037 \| Reviewer \| APPROVE`<br>`2026-11-16T15:16:51+02:00 \| T041 \| Tester \| PASS` |
| `FR-022` prototype typography/color/layout token conformance | `AC-020` | `src/app/globals.css`<br>`src/lib/content/prototype-copy.ts` | `tests/e2e/us1-prototype-parity.spec.ts` visual + section checks (`parity-desktop`, `parity-mobile`) | `2026-11-13T14:42:48+02:00 \| T029 \| Reviewer \| APPROVE`<br>`2026-11-16T15:00:13+02:00 \| T041 \| Developer \| IMPLEMENTED` |
| `FR-023` runtime asset relocation/decoupling from prototype folder | `AC-024` | `public/favicon.svg`<br>`public/ouein-loop.m4a`<br>`docs/design/prototype-parity-matrix.md` | `tests/e2e/us1-prototype-parity.spec.ts` asset/runtime checks | `2026-11-13T23:20:18+02:00 \| T034 \| Reviewer \| APPROVE` |
| `FR-024` MUST RESTORE section/behavior parity coverage | `AC-022` | `src/components/sections/public-sections.tsx`<br>`src/components/sections/HowItWorksSection.tsx`<br>`src/components/form/PilotApplicationForm.tsx` | `tests/e2e/us1-prototype-parity.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-13T14:42:48+02:00 \| T029 \| Reviewer \| APPROVE`<br>`2026-11-16T15:00:13+02:00 \| T041 \| Developer \| IMPLEMENTED` |
| `FR-025` approved replacement-only enforcement | `AC-025` | `docs/design/prototype-deviations.md`<br>`docs/design/prototype-parity-matrix.md` | `tests/integration/prototype-readme-dispositions.spec.ts` | `2026-11-13T23:42:26+02:00 \| T035 \| Reviewer \| APPROVE`<br>`2026-11-14T07:50:03+02:00 \| T038 \| Reviewer \| APPROVE` |
| `FR-026` explicit approved-deviation reference enforcement | `AC-025` | `docs/design/prototype-deviations.md` deviation approval references | `tests/integration/prototype-readme-dispositions.spec.ts` | `2026-11-14T07:50:03+02:00 \| T038 \| Reviewer \| APPROVE` |
| `FR-027` mandatory bug-fix closure and factual evidence correction | `AC-026` | `src/components/form/PilotApplicationForm.tsx`<br>`src/components/sections/public-sections.tsx`<br>`docs/design/prototype-parity-matrix.md` | `tests/e2e/us1-prototype-parity.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-13T22:40:27+02:00 \| T033 \| Reviewer \| APPROVE`<br>`2026-11-13T23:42:26+02:00 \| T035 \| Reviewer \| APPROVE` |
| `FR-028` objective visual-difference evidence with quantitative diff ledger | `AC-027` | `tests/e2e/us1-prototype-parity.spec.ts` diff-artifact generation paths<br>`docs/design/prototype-parity-matrix.md` | `tests/e2e/us1-prototype-parity.spec.ts` objective diff test (`parity-desktop`, `parity-mobile`) | `2026-11-14T00:06:29+02:00 \| T036 \| Reviewer \| APPROVE`<br>`2026-11-16T15:00:13+02:00 \| T041 \| Developer \| IMPLEMENTED` |
| `FR-029` timed checkpoints and interaction parity verification | `AC-023`, `AC-027` | `src/components/sections/HowItWorksSection.tsx`<br>`tests/e2e/us1-prototype-parity.spec.ts` timeline checkpoints | `tests/e2e/us1-prototype-parity.spec.ts` | `2026-11-14T00:19:33+02:00 \| T037 \| Reviewer \| APPROVE` |
| `FR-030` prohibition of DOM-only parity proof without image-comparison evidence | `AC-027` | `tests/integration/prototype-readme-dispositions.spec.ts`<br>`docs/design/prototype-parity-matrix.md` | `tests/integration/prototype-readme-dispositions.spec.ts` | `2026-11-14T00:06:29+02:00 \| T036 \| Reviewer \| APPROVE`<br>`2026-11-14T07:50:03+02:00 \| T038 \| Reviewer \| APPROVE` |
| `FR-031` hard release gate for diff closure + exact human acceptance phrase | `AC-028`, `AC-029` | `package.json` (`test:readiness:prototype`)<br>`tests/integration/prototype-readme-dispositions.spec.ts`<br>`specs/001-ouein-marketing-website/quickstart.md` | `VISUAL_ACCEPTANCE_PHRASE='ACCEPT VISUAL 001-ouein-marketing-website' npm run test:readiness:prototype` | `2026-11-16T14:57:21+02:00 \| T040 \| Reviewer \| APPROVE`<br>`2026-11-16T15:00:13+02:00 \| T041 \| Developer \| IMPLEMENTED` |
| `FR-032` no-enhancement mechanical-port conformance | `AC-030` | `src/lib/content/prototype-copy.ts`<br>`docs/design/prototype-parity-matrix.md` | `tests/e2e/us1-prototype-parity.spec.ts` + parity disposition checks | `2026-11-13T14:42:48+02:00 \| T029 \| Reviewer \| APPROVE`<br>`2026-11-13T22:40:27+02:00 \| T033 \| Reviewer \| APPROVE` |
| `FR-033` preserved backend/domain regression safety during correction | `AC-031` | `tests/integration/ops-auth.spec.ts`<br>`tests/integration/ops-retrieval-route.spec.ts`<br>`tests/integration/ops-export-route.spec.ts`<br>`tests/e2e/us2-pilot-submit.spec.ts` | `npm run test -- tests/integration` (T039 evidence)<br>`npm run test:e2e -- --project=parity-desktop --project=parity-mobile tests/e2e/us2-pilot-submit.spec.ts` | `2026-11-14T08:04:34+02:00 \| T039 \| Reviewer \| APPROVE`<br>`2026-11-16T15:00:13+02:00 \| T041 \| Developer \| IMPLEMENTED` |

## Correction Acceptance Coverage Check (`AC-014..AC-031`)

| Acceptance criterion | Requirement linkage | Verification evidence |
|---|---|---|
| `AC-014` | `FR-013` | `tests/unit/validation/pilot-application-schema.spec.ts`, `tests/integration/us2-canonical-boundaries.spec.ts` |
| `AC-015` | `FR-013` | `tests/integration/pilot-intake-route.spec.ts`, `tests/e2e/us2-pilot-submit.spec.ts` |
| `AC-016` | `FR-014` | `tests/integration/pilot-intake-route.spec.ts`, `tests/integration/us2-canonical-boundaries.spec.ts` |
| `AC-017` | `FR-014` | `tests/integration/pilot-intake-route.spec.ts`, `tests/integration/us2-canonical-boundaries.spec.ts` |
| `AC-018` | `FR-015` | `tests/unit/pilot-form-ui.spec.tsx`, `tests/integration/us2-intake-failure-retry.spec.ts` |
| `AC-019` | `FR-016`, `FR-017` | `specs/001-ouein-marketing-website/execution-log.md` route/approval chain + `tests/e2e/us1-prototype-parity.spec.ts` mechanical-port evidence |
| `AC-020` | `FR-018`, `FR-022` | `src/app/globals.css` conformance + `tests/e2e/us1-prototype-parity.spec.ts` style-token parity assertions |
| `AC-021` | `FR-019` | `src/lib/content/prototype-copy.ts` verbatim copy source + `tests/e2e/us1-prototype-parity.spec.ts` copy assertions |
| `AC-022` | `FR-020`, `FR-024` | `tests/e2e/us1-prototype-parity.spec.ts` MUST-RESTORE section assertions + line-range-cited section components |
| `AC-023` | `FR-021`, `FR-029` | `tests/e2e/us1-prototype-parity.spec.ts` timeline/interaction checks + `tests/e2e/us2-pilot-submit.spec.ts` apply flow checks |
| `AC-024` | `FR-023` | `public/favicon.svg`, `public/ouein-loop.m4a` runtime usage + `tests/e2e/us1-prototype-parity.spec.ts` asset checks |
| `AC-025` | `FR-025`, `FR-026` | `tests/integration/prototype-readme-dispositions.spec.ts` + approved-deviation references in `docs/design/prototype-deviations.md` |
| `AC-026` | `FR-027` | `tests/e2e/us1-prototype-parity.spec.ts`, `tests/e2e/us2-pilot-submit.spec.ts` targeted bug-fix parity coverage |
| `AC-027` | `FR-028`, `FR-029`, `FR-030` | `tests/e2e/us1-prototype-parity.spec.ts` objective visual-diff artifacts + timing checks, `tests/integration/prototype-readme-dispositions.spec.ts` |
| `AC-028` | `FR-031` | `tests/integration/prototype-readme-dispositions.spec.ts`, `docs/design/prototype-parity-matrix.md` closed-diff ledger checks |
| `AC-029` | `FR-031` | `npm run test:readiness:prototype` with exact `VISUAL_ACCEPTANCE_PHRASE` gate |
| `AC-030` | `FR-032` | `docs/design/prototype-parity-matrix.md`, `tests/e2e/us1-prototype-parity.spec.ts` mechanical-port scope checks |
| `AC-031` | `FR-033` | `T039` fail-fast integration evidence + T041 parity/project regression reruns |

## Deferred-Parity Closure Evidence (`DEV-002`..`DEV-008`)

| Deviation ID | Matrix items | Terminal disposition | Closure evidence |
|---|---|---|---|
| `DEV-002` | `PM-008`, `PM-010`, `PM-011` | `MATCHED` | `2026-11-13T22:40:27+02:00 \| T033 \| Reviewer \| APPROVE` (interaction parity + audio timeline sync closure) |
| `DEV-003` | `PM-009` | `MATCHED` | `2026-11-13T23:20:18+02:00 \| T034 \| Reviewer \| APPROVE` |
| `DEV-004` | `PM-012` | `MATCHED` | `2026-11-13T23:20:18+02:00 \| T034 \| Reviewer \| APPROVE` |
| `DEV-005` | `PM-013`, `PM-014`, `PM-015` | `MATCHED` | `2026-11-13T23:42:26+02:00 \| T035 \| Reviewer \| APPROVE` |
| `DEV-006` | `PM-016`, `PM-019` | `APPROVED_DEVIATION` | `2026-11-14T00:06:29+02:00 \| T036 \| Reviewer \| APPROVE` (item-level approval references verified) |
| `DEV-007` | `PM-020` | `MATCHED` | `2026-11-14T00:19:33+02:00 \| T037 \| Reviewer \| APPROVE` |
| `DEV-008` | `PM-021`, `PM-022`, `PM-023` | `APPROVED_DEVIATION` | `2026-11-14T07:50:03+02:00 \| T038 \| Reviewer \| APPROVE` (explicit PM-021/022/023 approval references verified) |

## Approved Deviations (Explicit Human Approval References)

| Deviation ID | Linked parity items | Status | Explicit approval reference |
|---|---|---|---|
| `DEV-001` | `PM-001` | `APPROVED_DEVIATION` | Human request in `specs/001-ouein-marketing-website/request.md` ("Use the prototype as design input, not production code.") + `specs/001-ouein-marketing-website/APPROVED` (`Approved-By: fadi-m-ebaid`, `Approved-Date: 2026-11-15T17:32:32+02:00`). |
| `DEV-006` | `PM-016`, `PM-019` | `APPROVED_DEVIATION` | `specs/001-ouein-marketing-website/APPROVED` (`Approved-By: fadi-m-ebaid`, `Approved-Date: 2026-11-15T17:32:32+02:00`) explicitly referenced in `docs/design/prototype-deviations.md` for both PM-016 and PM-019. |
| `DEV-008` | `PM-021`, `PM-022`, `PM-023` | `APPROVED_DEVIATION` | `specs/001-ouein-marketing-website/APPROVED` (`Approved-By: fadi-m-ebaid`, `Approved-Date: 2026-11-15T17:32:32+02:00`) explicitly referenced in `docs/design/prototype-deviations.md` for PM-021/PM-022/PM-023. |

## Merge-Readiness Zero-Deferred Proof

- `docs/design/prototype-parity-matrix.md` release-gate snapshot records `DEFERRED_BY_SPEC: 0` with an explicit audit breakdown of all parity items.
- `T041` hard-gate validation passed (`tests/integration/prototype-readme-dispositions.spec.ts` + dual-project parity E2E) and enforces failure on any deferred row or missing approval reference.
- `T031` full correction matrix rerun passed in independent test/review (`2026-11-14T08:56:41+02:00` tester PASS, `2026-11-14T08:58:40+02:00` reviewer APPROVE), confirming no unresolved deferred parity rows at merge readiness.

## Final Correction Gate Evidence (`T040`, `T041`)

- Human visual acceptance captured with exact phrase: `ACCEPT VISUAL 001-ouein-marketing-website`.
- `T040` readiness gate command passed with explicit phrase in environment:
  - `VISUAL_ACCEPTANCE_PHRASE='ACCEPT VISUAL 001-ouein-marketing-website' npm run test:readiness:prototype`
  - includes `tests/integration/prototype-readme-dispositions.spec.ts` (`10/10`) and `npm run test:e2e:parity-gate` (`8/8`).
- `T041` final correction verification command passed:
  - `npm run test:e2e -- --project=parity-desktop --project=parity-mobile tests/e2e/us1-prototype-parity.spec.ts tests/e2e/us2-pilot-submit.spec.ts tests/e2e/us3-ops-retrieval.spec.ts tests/e2e/us4-ops-export.spec.ts`
  - execution result: `16/16` passing under required parity projects.
- Final production build passed after final verification:
  - `npm run build`
- Supporting quality gates on current corrected state:
  - `npm run lint` (PASS)
  - `npm run typecheck` (PASS)
