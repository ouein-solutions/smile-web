# Feature 004: Implementation and Verification Tasks

Status: Draft. See [specification](spec.md) and [plan](plan.md). The checkboxes identify planned work only; keep approved artifacts immutable and record results through the existing evidence runner. No work starts until the exception is adopted and the planning approval validates.

## Preflight

- [ ] T001 Confirm the adopted exception, numbered branch, and artifact approval with `scripts/validate-approval.ps1`. Verify dependency and disposable test database prerequisites without reading secrets or touching other worktrees. Gate: no product edits before a valid record and a safe test target.

## US1: Published Evidence

- [ ] T002 [US1] Implement the Evidence section under `src/components/sections/` and its data under `src/lib/content/`; place it in `src/app/page.tsx` after Value Gap. Update `tests/unit/sections.spec.tsx` for placement, exact chart values, units, and citation destinations. Gate: AC-001, including readable labels and the native disclosure.

## US2: Pilot Intake and Authorized Follow-Up

- [ ] T003 [US2] Update the shared contract and issue taxonomy in `src/lib/validation/`, form in `src/components/form/PilotApplicationForm.tsx`, and intake integration in `src/app/api/pilot-applications/route.ts` without changing the response envelope or anti-spam. Update `tests/unit/validation/pilot-application-schema.spec.ts`, `tests/unit/pilot-form-ui.spec.tsx`, and `tests/unit/pilot-submit-state.spec.tsx`. Gate: each missing/blank City and State blocks, invalid supplied Phone fails, blank Phone succeeds, errors focus fields, and retry retains values.
- [ ] T004 [US2] Add the nullable fields to `prisma/schema.prisma` and one migration under `prisma/migrations/`; update mapping in `src/lib/domain/pilot-application.ts`, `src/lib/persistence/pilot-application-repository.ts`, and `src/lib/reporting/reporting-query.ts`. Update `tests/integration/pilot-intake-route.spec.ts`, `tests/integration/us2-canonical-boundaries.spec.ts`, `tests/integration/us2-intake-failure-retry.spec.ts`, and `tests/integration/persistence/persistence-repositories.spec.ts`. Gate: apply old then new migrations to a disposable database with synthetic legacy rows, validate writes and unchanged legacy location and volume, and prove no write for rejected requests.
- [ ] T005 [US2] Expose the values only through existing authorized retrieval and dashboard in `src/app/api/ops/applications/route.ts` and `src/components/ops/OpsApplicationsPage.tsx` and CSV in `src/app/api/ops/applications/export/route.ts`. Update reporting, auth, retrieval/export tests under `tests/integration/`. Gate: old and new records remain retrievable and exportable, historic new fields are blank, CSV is spreadsheet-safe, and authorization, output metadata, and existing XLSX and search semantics are unchanged.

## Verification and Review

- [ ] T006 Update `src/app/privacy/page.tsx`, the applicable validation ADR under `docs/decisions/`, and `docs/design/prototype-parity-matrix.md` and `docs/design/prototype-deviations.md` for the adopted scope. Gate: both deviations cite the maintainer's decision, with no change to Feature 001 approved artifacts, and the privacy change covers collection, restricted access, and use for follow-up.
- [ ] T007 Update `tests/e2e/us1-prototype-parity.spec.ts`, `tests/e2e/us2-pilot-submit.spec.ts`, `tests/e2e/us3-ops-retrieval.spec.ts`, and `tests/e2e/us4-ops-export.spec.ts` for only the intentional changes. Using `scripts/run-check.ps1`, execute the final required gates from the plan, including `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, parity checks, and `npm run build`. Gate: no weakened coverage, no skipped required checks, and current evidence for AC-001 through AC-004 including preserved anti-spam, retry, success/reset, and authorized historical operations.
- [ ] T008 Present desktop and mobile screenshots, keyboard and accessibility results, parity evidence, and any remaining blockers; obtain fresh human visual acceptance before running the existing `npm run test:readiness:prototype` gate. Gate: AC-005, existing CI gates and human PR review remain mandatory; no autonomous commit, push, merge, or deployment.