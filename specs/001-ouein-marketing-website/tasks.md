# Tasks: OUEIN Marketing Website

**Feature**: `001-ouein-marketing-website`  
**Source Artifacts**: `specs/001-ouein-marketing-website/spec.md`, `specs/001-ouein-marketing-website/plan.md`, `specs/001-ouein-marketing-website/request.md`  
**Planning Intent**: Environment-prerequisite-first sequencing with parser-compatible checklist tasks.

## Runtime Parser Task ID Index

Task ID: T001
Task ID: T002
Task ID: T003
Task ID: T004
Task ID: T005
Task ID: T006
Task ID: T007
Task ID: T008
Task ID: T009
Task ID: T010
Task ID: T011
Task ID: T012
Task ID: T013
Task ID: T014
Task ID: T015
Task ID: T016
Task ID: T017
Task ID: T018
Task ID: T019
Task ID: T020
Task ID: T021
Task ID: T022
Task ID: T023
Task ID: T024
Task ID: T025
Task ID: T026
Task ID: T027
Task ID: T028
Task ID: T029
Task ID: T030
Task ID: T031
Task ID: T032
Task ID: T033
Task ID: T034
Task ID: T035
Task ID: T036
Task ID: T037
Task ID: T038
Task ID: T039
Task ID: T040
Task ID: T041

## Phase 1: Setup (Environment and Onboarding Prerequisites)

- [ ] T001 Define environment contract and onboarding docs in `specs/001-ouein-marketing-website/quickstart.md`, `.env.example`, and `docs/design/ops-environment-contract.md`
  - Requirements: Architecture prerequisite (Environment and Onboarding Strategy), FR-005, FR-008, FR-009, FR-011
  - Architecture: plan.md "Environment and Onboarding Strategy", "Dependencies and Infrastructure Closure"
  - Depends On: none
  - Existing State: Setup/dev commands and secret-name contract are not aligned to the updated strategy.
  - Work: Define non-secret variable names (`DATABASE_URL`, auth/session secret names, environment selectors), local/test/prod environment expectations, and exact non-technical onboarding contract: one setup command, one development command.
  - Validation:
    - Command: `git --no-pager diff -- specs/001-ouein-marketing-website/quickstart.md .env.example docs/design/ops-environment-contract.md`
    - Working directory: repository root
    - Expected result: docs and template show one-command setup (`npm run setup`) and one-command development (`npm run dev`) with no secret values committed.
  - Handoff Gate: environment contract is explicit, provider-neutral where reusable, and feature decisions are concretely documented.

- [ ] T002 Implement automated local PostgreSQL lifecycle via Docker Compose in `docker-compose.local.yml`, `scripts/db/local-db.ps1`, and `package.json`
  - Requirements: Architecture prerequisite (automated local setup), FR-005, FR-009, FR-011
  - Architecture: plan.md "Environment and Onboarding Strategy" item 1, "Bootstrap Contract"
  - Depends On: T001
  - Existing State: No committed local DB automation guarantees repeatable local persistence setup.
  - Work: Add compose service definition and wrapper scripts/commands (`db:up`, `db:down`, `db:reset`) used by setup and developer workflows.
  - Validation:
    - Command: `docker compose -f docker-compose.local.yml config`
    - Working directory: repository root
    - Prerequisite: Docker Compose installed locally
    - Expected result: compose file validates successfully.
  - Handoff Gate: local PostgreSQL can be started/stopped reproducibly from committed commands.

- [ ] T003 Implement one-command onboarding orchestration in `package.json` and `scripts/setup.ps1`
  - Requirements: Architecture prerequisite (one-command onboarding), FR-005, FR-009
  - Architecture: plan.md "Onboarding command contract", "Ordered bootstrap sequence"
  - Depends On: T001, T002
  - Existing State: setup flow exists as manual multi-step process rather than one-command onboarding.
  - Work: Add `npm run setup` orchestration that restores dependencies, starts local DB automation, runs Prisma client generation/migrations, and reports actionable failures.
  - Validation:
    - Command: `npm run setup`
    - Working directory: repository root
    - Prerequisite: Node.js 22 and Docker available
    - Expected result: setup completes with exit code 0 and no unresolved migration/startup errors.
  - Handoff Gate: non-technical onboarding is executable through exactly one setup command.

- [ ] T004 Implement isolated disposable PostgreSQL lifecycle for automated tests in `scripts/test-db/*`, `vitest.config.ts`, and `playwright.config.ts`
  - Requirements: Architecture prerequisite (isolated testing), FR-005, FR-009, FR-011, AC-005, AC-009, AC-011
  - Architecture: plan.md "Environment and Onboarding Strategy" item 2, "Verification Strategy"
  - Depends On: T002
  - Existing State: tests do not guarantee isolated disposable PostgreSQL per run.
  - Work: Add test DB create/migrate/teardown automation, wire lifecycle hooks for unit/integration and E2E pipelines, and prevent test usage of local/dev/prod DBs.
  - Validation:
    - Command: `npm run test`
    - Working directory: repository root
    - Prerequisite: test lifecycle scripts + config hooks implemented
    - Expected result: tests execute against disposable DB and teardown completes with exit code 0.
  - Handoff Gate: test runs are isolated, disposable, and non-shared across environments.

- [ ] T005 Document managed production PostgreSQL flow and migration/backup handoff in `docs/design/production-postgres-runbook.md` and `specs/001-ouein-marketing-website/quickstart.md`
  - Requirements: Architecture prerequisite (controlled production provisioning), FR-005, FR-008, FR-009, FR-011, FR-012
  - Architecture: plan.md "Environment and Onboarding Strategy" items 3, 4, 5, 6, 8; "Human-owned prerequisites"
  - Depends On: T001
  - Existing State: production managed DB flow and ownership boundaries are not codified in executable handoff docs.
  - Work: Record provider-neutral managed-service steps plus feature-specific target note (current Azure PostgreSQL), migration deployment prechecks, secret management boundaries, backup/restore drill expectations, and explicit human ownership.
  - Validation:
    - Command: `git --no-pager diff -- docs/design/production-postgres-runbook.md specs/001-ouein-marketing-website/quickstart.md`
    - Working directory: repository root
    - Expected result: runbook clearly separates human provisioning/authorization from developer-owned application changes.
  - Handoff Gate: production flow is documented as human-governed prerequisites, not delegated implementation.

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T006 [P] Implement shared domain schemas and validation contracts in `src/lib/domain/*` and `src/lib/validation/*`
  - Requirements: FR-003, FR-004, FR-007, FR-010, AC-004, AC-007, AC-010
  - Architecture: plan.md "Core Entities", "Interface Contracts", "Security and Trust Boundaries"
  - Depends On: T003
  - Existing State: intake/filter schema contracts are incomplete and not reusable across UI/API.
  - Work: Define typed payload/filter contracts, required vs optional rules, allowed statuses, unknown-field rejection, and explicit patient-data exclusion messaging; add focused validation tests.
  - Validation:
    - Command: `npm run test -- tests/unit/validation/pilot-application-schema.spec.ts tests/unit/validation/ops-filter-schema.spec.ts`
    - Working directory: repository root
    - Expected result: valid and invalid schema paths are deterministically covered and passing.
  - Handoff Gate: validation contracts are centralized, deterministic, and consumed by both API and UI layers.

- [ ] T007 Implement durable PostgreSQL persistence foundation in `prisma/schema.prisma`, `prisma/migrations/`, and `src/lib/persistence/*`
  - Requirements: FR-005, FR-009, FR-011, FR-012, AC-005, AC-009, AC-011, AC-012
  - Architecture: plan.md "Storage", "Data Flow", ADR-002
  - Depends On: T003, T004, T005, T006
  - Existing State: durable schema, migrations, and repositories are incomplete for required application/export outcomes.
  - Work: Create Prisma models for `PilotApplication` and `ExportEvent`, add migrations, and implement typed repository operations for create/retrieve/filter/export-audit paths; wire migration/generation/connection verification through approved setup/test automation so contributors do not run manual Prisma commands or hand-edit local/test `DATABASE_URL`.
  - Validation:
    - Command: `npm run setup`
    - Working directory: repository root
    - Prerequisite: setup/test lifecycle automation available
    - Expected result: setup orchestrates local DB startup, Prisma generation/migrations, and connectivity checks without manual `DATABASE_URL` or direct Prisma CLI contributor steps.
    - Command: `npm run test -- tests/integration/persistence`
    - Working directory: repository root
    - Expected result: repository create/read/filter/audit tests pass against isolated disposable test DB automation.
  - Handoff Gate: required persistence is durable, migrated, and test-verified.

- [ ] T008 [P] Implement operations authentication/authorization guard layer in `src/lib/auth/*`, `src/middleware.ts`, and `tests/integration/ops-auth.spec.ts`
  - Requirements: FR-008, AC-008
  - Architecture: plan.md "Security and Trust Boundaries", ADR-004
  - Depends On: T003
  - Existing State: `/ops` and `/api/ops/*` access boundary is not fully enforced server-side.
  - Work: Implement reusable session/role guards (`ops_reader`, `ops_admin`) for page and API boundaries and deny unauthorized/unauthenticated access.
  - Validation:
    - Command: `npm run test -- tests/integration/ops-auth.spec.ts`
    - Working directory: repository root
    - Expected result: unauthorized access denied (401/403), authorized access allowed.
  - Handoff Gate: protected access boundary is enforced in both UI and API paths.

- [ ] T009 Implement shared retrieval/export parity query service in `src/lib/reporting/*` and `tests/integration/reporting-parity.spec.ts`
  - Requirements: FR-010, FR-011, FR-012, AC-010, AC-011, AC-012
  - Architecture: plan.md "Data Flow", "Interface Contracts", decision 6/7
  - Depends On: T007, T008
  - Existing State: retrieval and export row selection paths are not guaranteed to be identical.
  - Work: Create one canonical filter/query builder reused by retrieval and export generation, plus metadata builders for generation timestamp and filter context.
  - Validation:
    - Command: `npm run test -- tests/integration/reporting-parity.spec.ts`
    - Working directory: repository root
    - Expected result: full/filtered/zero-result parity checks pass for retrieval and export.
  - Handoff Gate: retrieval/export parity is enforced through one shared server-side query path.

## Phase 3: User Story 1 - Visitor understands OUEIN offering and pilot fit (Priority: P1) ?? MVP

**Goal**: Deliver prototype-equivalent marketing sections and navigation so visitors can evaluate value and pilot fit.

**Independent Test**: Load homepage, navigate all required sections by links/keyboard, and verify pilot-fit context visibility.

- [ ] T010 [P] [US1] Build prototype-equivalent public sections and section-render unit coverage in `src/app/page.tsx`, `src/components/sections/*`, and `tests/unit/sections.spec.tsx`
  - Requirements: FR-001, FR-002, AC-001, AC-003
  - Architecture: plan.md "UI and Interaction Design" (public route)
  - Depends On: T003
  - Existing State: section-level implementation does not yet reflect full prototype-equivalent scope.
  - Work: Implement approved section composition and messaging intent without prototype code reuse, and create `tests/unit/sections.spec.tsx` that verifies required sections/headings and semantic section structure for the composed homepage.
  - Validation:
    - Command: `npm run test -- tests/unit/sections.spec.tsx`
    - Working directory: repository root
    - Expected result: required sections and headings render with semantic structure.
  - Handoff Gate: required public sections are present and aligned to approved scope.

- [ ] T011 [US1] Implement same-page navigation and accessibility interactions in `src/components/navigation/MainNav.tsx`, `src/lib/content/section-map.ts`, and `tests/unit/navigation.spec.tsx`
  - Requirements: FR-001, FR-002, AC-002
  - Architecture: plan.md "UI and Interaction Design"
  - Depends On: T010
  - Existing State: section navigation and keyboard/focus behavior are incomplete, and dedicated navigation unit coverage is missing.
  - Work: Implement anchor mapping, keyboard-operable controls, and focus-visible behavior for section traversal, then add `tests/unit/navigation.spec.tsx` coverage for anchor resolution and keyboard/focus interactions.
  - Validation:
    - Command: `npm run test -- tests/unit/navigation.spec.tsx`
    - Working directory: repository root
    - Expected result: navigation targets resolve correctly and accessibility interaction tests pass.
  - Handoff Gate: section navigation is correct, keyboard-usable, and covered by task-owned unit tests.

- [ ] T012 [US1] Verify US1 end-to-end for desktop/mobile in `tests/e2e/us1-marketing-navigation.spec.ts`
  - Requirements: AC-001, AC-002, AC-003
  - Architecture: plan.md "Verification Strategy"
  - Depends On: T011
  - Existing State: US1-specific E2E coverage is incomplete.
  - Work: Add Playwright scenarios for section availability and navigation behavior across configured viewport classes.
  - Validation:
    - Command: `npm run test:e2e -- tests/e2e/us1-marketing-navigation.spec.ts`
    - Working directory: repository root
    - Expected result: US1 journey passes in desktop and mobile projects.
  - Handoff Gate: US1 is independently executable and test-verified.

## Phase 4: User Story 2 - Visitor submits pilot application with clear feedback (Priority: P2)

**Goal**: Enable validated pilot submission with durable success semantics and retry-friendly failure handling.

**Independent Test**: Submit invalid/valid forms and verify correction guidance, durable success, and retained-input retry behavior.

- [ ] T013 [P] [US2] Implement pilot application form UI, patient-data exclusion guidance, and unit coverage in `src/components/form/PilotApplicationForm.tsx`, `src/components/sections/ApplySection.tsx`, and `tests/unit/pilot-form-ui.spec.tsx`
  - Requirements: FR-003, FR-004, FR-007, AC-004, AC-007
  - Architecture: plan.md "Core Entities", "Security and Trust Boundaries"
  - Depends On: T006, T010
  - Existing State: form UX and dedicated unit test coverage do not yet enforce full schema messaging and patient-data exclusion copy.
  - Work: Build form fields, required/optional messaging, and explicit patient-data exclusion guidance; create `tests/unit/pilot-form-ui.spec.tsx` to assert required-field blocking and guidance visibility.
  - Validation:
    - Command: `npm run test -- tests/unit/pilot-form-ui.spec.tsx`
    - Working directory: repository root
    - Expected result: Vitest discovers `tests/unit/pilot-form-ui.spec.tsx`; invalid required inputs block submit and patient-data exclusion guidance is visible.
  - Handoff Gate: form UI enforces schema expectations and patient-data boundary messaging.

- [ ] T014 [US2] Implement intake API with anti-spam checks, durable writes, and task-owned integration coverage in `src/app/api/pilot-applications/route.ts`, `src/lib/anti-spam/*`, and `tests/integration/pilot-intake-route.spec.ts`
  - Requirements: FR-004, FR-005, FR-006, AC-005, AC-006
  - Architecture: plan.md "POST /api/pilot-applications", ADR-003
  - Depends On: T006, T007
  - Existing State: intake API does not fully enforce durable-success and anti-spam boundary controls, and the task-scoped integration spec file required by validation is not yet present.
  - Work: Create `tests/integration/pilot-intake-route.spec.ts`; implement and verify payload validation, honeypot/timing/rate/duplicate protections, durable persistence on valid submissions, and deterministic retryable failure responses so the task validation command executes against discovered tests.
  - Validation:
    - Command: `npm run test -- tests/integration/pilot-intake-route.spec.ts`
    - Working directory: repository root
    - Expected result: success only after durable write; invalid/spam/failure paths are covered and passing.
  - Handoff Gate: API satisfies durable-success and safe-retry requirements with automated evidence.

- [ ] T015 [US2] Implement submit state machine with retained-input retry in `src/components/form/usePilotSubmit.ts` and `src/components/form/PilotApplicationForm.tsx`
  - Requirements: FR-006, AC-006
  - Architecture: plan.md "Failure and Recovery Design"
  - Depends On: T013, T014
  - Existing State: client submit/retry state transitions are incomplete.
  - Work: Add idle/submitting/success/error states, duplicate in-flight prevention, and input retention across retry flows.
  - Validation:
    - Command: `npm run test -- tests/unit/pilot-submit-state.spec.tsx`
    - Working directory: repository root
    - Expected result: retry path retains values and duplicate in-flight submits are prevented.
  - Handoff Gate: client recovery behavior matches required submit failure/retry outcomes.

- [ ] T016 [US2] Verify US2 integration and E2E submit flows in `tests/integration/us2-intake-failure-retry.spec.ts` and `tests/e2e/us2-pilot-submit.spec.ts`
  - Requirements: AC-004, AC-005, AC-006, AC-007
  - Architecture: plan.md "Verification Strategy", "Failure and Recovery Design"
  - Depends On: T015
  - Existing State: US2 path lacks full independent verification coverage.
  - Work: Add tests for invalid guidance, valid durable submit, transient failure, and retained-input retry.
  - Validation:
    - Command: `npm run test -- tests/integration/us2-intake-failure-retry.spec.ts`
    - Command: `npm run test:e2e -- tests/e2e/us2-pilot-submit.spec.ts`
    - Working directory: repository root
    - Expected result: integration and end-to-end submit scenarios pass.
  - Handoff Gate: US2 is independently testable and passing across success and recovery paths.

## Phase 5: User Story 3 - Authorized operations users retrieve stored applications (Priority: P3)

**Goal**: Deliver protected retrieval workflow with list/filter/search and resilient error/retry states.

**Independent Test**: Authorized user retrieves/filter/searches records; unauthorized user is denied; failure states allow retry.

- [ ] T017 [P] [US3] Implement protected operations applications page states in `src/app/ops/applications/page.tsx`, `src/components/ops/*`, and `tests/unit/ops-page-states.spec.tsx`
  - Requirements: FR-008, FR-009, AC-008, AC-009, AC-013
  - Architecture: plan.md "UI and Interaction Design" (`/ops/applications`)
  - Depends On: T008, T009
  - Existing State: operations UI states (list/empty/error/retry) are incomplete, and the task-scoped unit spec file required by validation is not yet present.
  - Work: Build protected table/list experience with required fields and explicit empty/error/retry states, and create `tests/unit/ops-page-states.spec.tsx` to cover authorized list/empty/error/retry rendering plus unauthorized-protection expectations.
  - Validation:
    - Command: `npm run test -- tests/unit/ops-page-states.spec.tsx`
    - Working directory: repository root
    - Expected result: required state transitions and unauthorized protection behavior pass.
  - Handoff Gate: protected retrieval UI works for authorized users only.

- [ ] T018 [US3] Implement authenticated retrieval API with filters/search in `src/app/api/ops/applications/route.ts` and `tests/integration/ops-retrieval-route.spec.ts`
  - Requirements: FR-008, FR-009, FR-010, AC-008, AC-009, AC-010
  - Architecture: plan.md "GET /api/ops/applications"
  - Depends On: T009, T017
  - Existing State: retrieval endpoint/filter behavior is incomplete, and the task-scoped integration spec required by validation is not yet present.
  - Work: Implement authenticated retrieval for `from`, `to`, `status`, and `q`, using shared schema/query services, and create `tests/integration/ops-retrieval-route.spec.ts` to verify authorized filtered retrieval plus unauthorized/invalid request rejection.
  - Validation:
    - Command: `npm run test -- tests/integration/ops-retrieval-route.spec.ts`
    - Working directory: repository root
    - Expected result: authorized filtered retrieval passes; unauthorized/invalid requests are denied/rejected.
  - Handoff Gate: secure retrieval API returns only validated matching records.

- [ ] T019 [US3] Verify US3 retrieval and retry flow end-to-end in `tests/e2e/us3-ops-retrieval.spec.ts`
  - Requirements: AC-008, AC-009, AC-010, AC-013
  - Architecture: plan.md "Verification Strategy", "Failure and Recovery Design"
  - Depends On: T018
  - Existing State: US3 end-to-end coverage is incomplete.
  - Work: Add E2E tests for authorized retrieval, unauthorized denial, filter behavior, empty state, and retry after simulated failure.
  - Validation:
    - Command: `npm run test:e2e -- tests/e2e/us3-ops-retrieval.spec.ts`
    - Working directory: repository root
    - Expected result: retrieval user journey passes with success and failure/retry assertions.
  - Handoff Gate: US3 is independently executable and verified.

## Phase 6: User Story 4 - Authorized operations users export filtered/full reports (Priority: P4)

**Goal**: Deliver protected CSV/XLSX exports that match retrieval filters and include required metadata.

**Independent Test**: Export full/filtered datasets in CSV/XLSX and verify parity + metadata against retrieval dataset.

- [ ] T020 [P] [US4] Implement authenticated export API with metadata/audit in `src/app/api/ops/applications/export/route.ts`, `src/lib/persistence/export-event-repository.ts`, and `tests/integration/ops-export-route.spec.ts`
  - Requirements: FR-011, FR-012, AC-011, AC-012
  - Architecture: plan.md "POST /api/ops/applications/export", "Core Entities" (`ExportEvent`)
  - Depends On: T009, T018
  - Existing State: export route/audit path is incomplete, and the task-scoped integration spec required by validation is not yet present.
  - Work: Implement CSV/XLSX export responses from shared filters, include timestamp + filter context metadata, persist successful export events, and create `tests/integration/ops-export-route.spec.ts` to verify authorized exports, metadata inclusion, and retrieval-parity assertions.
  - Validation:
    - Command: `npm run test -- tests/integration/ops-export-route.spec.ts`
    - Working directory: repository root
    - Expected result: authorized exports succeed with required metadata and parity to retrieval dataset.
  - Handoff Gate: export API is authorization-protected, metadata-complete, and audit-backed.

- [ ] T021 [US4] Implement export controls with retry UX in `src/components/ops/ExportControls.tsx`, `src/app/ops/applications/page.tsx`, and `tests/unit/export-controls.spec.tsx`
  - Requirements: FR-011, FR-012, AC-011, AC-012, AC-013
  - Architecture: plan.md "UI and Interaction Design", "Failure and Recovery Design"
  - Depends On: T017, T020
  - Existing State: operations UI lacks user-facing export trigger/feedback flow, and the task-scoped unit spec required by validation is not yet present.
  - Work: Add CSV/XLSX controls using current filters, in-progress state, failure feedback, retry action, and completion feedback, and create `tests/unit/export-controls.spec.tsx` to verify state transitions, retry behavior, and completion signaling.
  - Validation:
    - Command: `npm run test -- tests/unit/export-controls.spec.tsx`
    - Working directory: repository root
    - Expected result: state transitions, retry behavior, and completion signaling pass.
  - Handoff Gate: operations users can run full/filtered exports and recover from transient failures.

- [ ] T022 [US4] Verify US4 parity and metadata end-to-end in `tests/integration/us4-export-parity.spec.ts` and `tests/e2e/us4-ops-export.spec.ts`
  - Requirements: AC-011, AC-012, AC-013
  - Architecture: plan.md "Verification Strategy", parity requirement
  - Depends On: T021
  - Existing State: US4 independent parity verification coverage is incomplete.
  - Work: Add tests for full/filtered exports, both formats, metadata presence, zero-result exports, and retry behavior after transient failures.
  - Validation:
    - Command: `npm run test -- tests/integration/us4-export-parity.spec.ts`
    - Command: `npm run test:e2e -- tests/e2e/us4-ops-export.spec.ts`
    - Working directory: repository root
    - Expected result: parity and metadata requirements pass in integration and E2E suites.
  - Handoff Gate: US4 is independently verifiable and satisfies export consistency outcomes.

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T023 Execute full verification matrix and close in-scope defects using repository-wide files touched by fixes
  - Requirements: FR-001..FR-012, AC-001..AC-013
  - Architecture: plan.md "Verification Strategy", "Architecture Quality Gate Result"
  - Depends On: T012, T016, T019, T022
  - Existing State: per-story checks may pass, but final integrated matrix is not confirmed.
  - Work: Run full required checks and fix only in-scope defects that block required gates.
  - Validation:
    - Command: `npm run lint`
    - Command: `npm run typecheck`
    - Command: `npm run test`
    - Command: `npm run test:e2e`
    - Command: `npm run build`
    - Working directory: repository root
    - Expected result: all required checks exit 0 with no unresolved required-gate failures.
  - Handoff Gate: full verification matrix passes.

- [ ] T024 Publish implementation traceability evidence in `specs/001-ouein-marketing-website/implementation-traceability.md`
  - Requirements: FR-001..FR-012, AC-001..AC-013
  - Architecture: plan.md "Traceability"
  - Depends On: T023
  - Existing State: no finalized implementation evidence map exists.
  - Work: Document requirement-to-code and requirement-to-test mappings with proof points for durable storage, authorized retrieval, and CSV/XLSX export outcomes.
  - Validation:
    - Command: `git --no-pager diff -- specs/001-ouein-marketing-website/implementation-traceability.md`
    - Working directory: repository root
    - Expected result: all requirements/ACs map to concrete implementation + verification evidence.
  - Handoff Gate: handoff traceability artifact is complete and auditable.

## Phase 8: Correction Scope - Canonical Validation and Prototype Parity Governance

**Goal**: Close correction gaps introduced by the canonical field-level contract and prototype parity governance updates (FR-013..FR-017, AC-014..AC-021).

**Independent Test**: Validate that canonical field acceptance/rejection/normalization behavior is deterministic across UI and API and that prototype parity is auditable with explicit deviation approval references.

- [ ] T025 [P] [US2] Migrate canonical field contract across shared schema, UI form model, API DTOs, and persistence mapping in `src/lib/validation/pilot-application-contract.ts`, `src/components/form/PilotApplicationForm.tsx`, `src/app/api/pilot-applications/route.ts`, and `src/lib/persistence/pilot-application-repository.ts`
  - Requirements: FR-003, FR-013, AC-014
  - Architecture: plan.md "Authoritative Shared Field Contract (UI + API)", ADR-006
  - Depends On: T006, T013, T014
  - Existing State: reviewed implementation exists but canonical v1 key set and field-level boundary/normalization rules are not yet enforced consistently end-to-end.
  - Work: Align accepted payload keys to canonical v1 (`name`, `practice`, `email`, `location`, `role`, `volume`, `notes`, `website`), remove acceptance of non-canonical keys (`phone`, `roleTitle`, `consent`/`ack` variants), and apply spec-defined field constraints/normalization semantics in shared contracts consumed by UI and API.
  - Validation:
    - Command: `npm run test -- tests/unit/validation/pilot-application-schema.spec.ts`
    - Working directory: repository root
    - Expected result: canonical field rules (required/optional, min/max, enum, and normalization expectations) pass with deterministic outcomes.
  - Handoff Gate: one authoritative canonical contract is used by UI + API + persistence mapping with no divergent field definitions.

- [ ] T026 [US2] Implement deterministic normalization and malformed/unknown payload rejection handling in `src/app/api/pilot-applications/route.ts`, `src/lib/validation/pilot-application-contract.ts`, and `tests/integration/pilot-intake-route.spec.ts`
  - Requirements: FR-013, FR-014, AC-014, AC-016, AC-017
  - Architecture: plan.md "Normalization and Rejection Pipeline", ADR-006
  - Depends On: T025
  - Existing State: API validation exists but malformed JSON, invalid top-level payload shape, and unsupported-key rejection are not yet fully aligned to the deterministic contract.
  - Work: Enforce deterministic handling for invalid JSON (`INVALID_JSON`), invalid top-level payload shape (`INVALID_PAYLOAD`), and unknown keys (`UNSUPPORTED_FIELD`) with no durable write on rejection, and persist normalized accepted values only for non-spam accepted submissions.
  - Validation:
    - Command: `npm run test -- tests/integration/pilot-intake-route.spec.ts`
    - Working directory: repository root
    - Expected result: malformed/unknown payload cases reject deterministically and accepted records persist normalized values only.
  - Handoff Gate: malformed and unknown payload handling is deterministic, auditable, and non-coercive.

- [ ] T027 [US2] Align UI/API error contract semantics and accessible client feedback in `src/components/form/usePilotSubmit.ts`, `src/components/form/PilotApplicationForm.tsx`, `src/lib/validation/issue-taxonomy.ts`, and `tests/unit/pilot-form-ui.spec.tsx`
  - Requirements: FR-004, FR-006, FR-015, AC-004, AC-006, AC-018
  - Architecture: plan.md "UI/API Error Contract Consistency + Accessible Feedback Strategy", ADR-006
  - Depends On: T025, T026
  - Existing State: correction guidance works for basic validation failures but shared issue-code mapping and accessibility semantics are not yet fully consistent between client and API paths.
  - Work: Implement shared issue taxonomy mapping so equivalent invalid conditions produce equivalent correction intent in both UI pre-submit and API response handling, including inline field errors, summary live-region feedback, first-invalid-field focus, and retained-input retry behavior.
  - Validation:
    - Command: `npm run test -- tests/unit/pilot-form-ui.spec.tsx tests/integration/us2-intake-failure-retry.spec.ts`
    - Working directory: repository root
    - Expected result: UI and API correction semantics remain consistent for matching invalid conditions and accessibility feedback assertions pass.
  - Handoff Gate: cross-channel correction guidance is semantically consistent and accessibility-safe.

- [ ] T028 [US2] Expand boundary/invalid/normalization test coverage for all editable intake fields in `tests/unit/validation/pilot-application-schema.spec.ts`, `tests/integration/us2-canonical-boundaries.spec.ts`, and `tests/e2e/us2-pilot-submit.spec.ts`
  - Requirements: FR-003, FR-013, FR-014, FR-017, AC-014, AC-015, AC-016, AC-017, AC-021
  - Architecture: plan.md "Verification Strategy", ADR-006
  - Depends On: T026, T027
  - Existing State: current suites cover core happy/failure paths but do not yet provide explicit full-field boundary and normalization evidence for canonical acceptance criteria.
  - Work: Add field-level boundary and normalization evidence for every editable field (`name`, `practice`, `email`, `location`, `role`, `volume`, `notes`) plus honeypot `website` disposition, unsupported-key rejection (`phone`, `roleTitle`, consent/ack), and malformed payload rejection assertions.
  - Validation:
    - Command: `npm run test -- tests/unit/validation/pilot-application-schema.spec.ts tests/integration/us2-canonical-boundaries.spec.ts tests/integration/pilot-intake-route.spec.ts`
    - Command: `npm run test:e2e -- tests/e2e/us2-pilot-submit.spec.ts`
    - Working directory: repository root
    - Expected result: boundary/invalid/normalization/unknown/malformed coverage passes across unit, integration, and E2E layers.
  - Handoff Gate: FR-017 evidence requirements are fully satisfied for intake behavior.

## Phase 8B: Round 6 Mechanical Port Foundations

**Goal**: Establish non-negotiable global parity foundations (style/tokens/copy authority) before section-by-section mechanical rebuild.

**Independent Test**: Global styles and verbatim copy source are prototype-aligned and consumed by public sections without paraphrased fallbacks.

- [ ] T029 [US5] Port prototype metadata, typography, tokens, and verbatim global style primitives in `src/app/layout.tsx` and `src/app/globals.css`
  - Requirements: FR-017, FR-018, FR-022, FR-032, AC-019, AC-020, AC-030
  - Architecture: plan.md "Mechanical-Port Invariants", "Verbatim Style Port Contract", "Typography / Token / Layout Constraints", ADR-008
  - Depends On: T028
  - Existing State: current app metadata/fonts/tokens/styles drift from `ouein-landing-page-prototype/index.html` (lines 1-87), including colors, radius usage, and style-rule parity.
  - Work: Port head metadata and theme-color parity from `index.html` lines 1-12; apply required fonts (`Space Grotesk`, `Inter`, `IBM Plex Mono`), body colors `#FAFBF9/#16232B`, line-height `1.6`, `1200px` max-width behavior, and `4px` corners; port verbatim style behavior from `index.html` lines 13-87 including `.ou-*`, keyframes, focus rules, `summary/details`, reduced-motion rules, and `.ou-paused`.
  - Validation:
    - Command: `npm run lint -- --no-warn-ignored src/app/layout.tsx src/app/globals.css`
    - Command: `npm run test:e2e -- --project=parity-desktop tests/e2e/us1-prototype-parity.spec.ts`
    - Working directory: repository root
    - Expected result: style/metadata parity checks pass and no rounded-xl/2xl styling remains on parity-scoped public UI.
  - Handoff Gate: global parity foundation is mechanically aligned to prototype baselines and ready for section-level porting.

- [ ] T030 [US5] Extract prototype copy verbatim into a single source module in `src/lib/content/prototype-copy.ts` and wire public consumers in `src/components/sections/*`
  - Requirements: FR-019, FR-024, FR-025, FR-032, AC-021, AC-022, AC-025, AC-030
  - Architecture: plan.md "Verbatim Copy Extraction Contract", ADR-008
  - Depends On: T029
  - Existing State: copy is distributed/paraphrased across section components, and brand casing/content drift exists against `index.html` baseline.
  - Work: Move prototype text from `index.html` lines 92-517 into one content module with `Ouein` casing; replace inline/paraphrased section copy with module-backed rendering; keep only FR-025 approved replacements (contact email, pilot terms, post-pilot terms, before/after placeholder policy, footer-only privacy link).
  - Validation:
    - Command: `npm run test -- tests/unit/sections.spec.tsx tests/unit/navigation.spec.tsx`
    - Command: `npm run test:e2e -- --project=parity-desktop tests/e2e/us1-prototype-parity.spec.ts`
    - Working directory: repository root
    - Expected result: rendered public copy matches prototype wording and no unapproved rewrite remains.
  - Handoff Gate: all public marketing copy is centralized, verbatim, and deviation-controlled.

## Phase 9: User Story 5 - Mechanical Prototype Rebuild and Parity Closure (Priority: P5)

**Goal**: Rebuild the public page mechanically from prototype artifacts (not redesign), fix explicit Round 6 defects, produce required visual/behavior evidence, and enforce the visual acceptance gate phrase before merge readiness.

**Independent Test**: Prototype-vs-app parity artifacts show all required sections/behaviors at desktop/mobile and every difference is either fixed (`MATCHED`) or explicitly approved (`APPROVED_DEVIATION`) before merge-gate evaluation.

- [ ] T031 [US5] Port required section structure and must-restore UI blocks with source-line citations in `src/components/sections/public-sections.tsx`, `src/app/page.tsx`, and `src/components/navigation/MainNav.tsx`
  - Requirements: FR-017, FR-020, FR-024, FR-025, FR-032, AC-022, AC-025, AC-030
  - Architecture: plan.md "Section-by-Section Component Port Map", ADR-008
  - Depends On: T030
  - Existing State: current page omits or alters required prototype structure/details (header/apply pill rendering, eyebrows, hero-right-card details, gap cards, section borders, FAQ ordering/layout, footer/meta fidelity).
  - Work: Mechanically port required section structure from prototype ranges (`index.html` lines 92-517), including all MUST RESTORE items and docblock source-line citations per section; remove dead `ApplySection` export usage from `src/components/sections/public-sections.tsx` and align section composition order to prototype.
  - Validation:
    - Command: `npm run test -- tests/unit/sections.spec.tsx tests/unit/navigation.spec.tsx`
    - Command: `npm run test:e2e -- --project=parity-desktop tests/e2e/us1-marketing-navigation.spec.ts tests/e2e/us1-prototype-parity.spec.ts`
    - Working directory: repository root
    - Expected result: section inventory/order/anchor behavior and required structural restores pass parity checks.
  - Handoff Gate: section-level parity is complete and traceable to prototype source ranges.

- [ ] T032 [US5] Port exact how-it-works 28s motion scene and script behavior in `src/components/sections/HowItWorksSection.tsx` and `src/app/globals.css`
  - Requirements: FR-018, FR-021, FR-024, FR-027, FR-029, AC-023, AC-026
  - Architecture: plan.md "Script Parity Contract", ADR-008
  - Depends On: T029, T031
  - Existing State: how-it-works behavior/timing and mobile text spacing diverge from prototype details and keyframe percentages.
  - Work: Port prototype motion sequence for `index.html` lines 187-235 and script behavior lines 532-627 (pause/play, sound toggle, Web Audio sync); preserve keyframe percentages and icon/control behavior; fix cramped mobile text in how-it-works while staying mechanically faithful.
  - Validation:
    - Command: `npm run test:e2e -- --project=parity-desktop --project=parity-mobile tests/e2e/us1-prototype-parity.spec.ts`
    - Working directory: repository root
    - Expected result: timing checkpoints, controls, and mobile readability pass parity assertions without derived-timing substitutions.
  - Handoff Gate: motion/script parity matches prototype behavior at required checkpoints and viewports.

- [ ] T033 [US5] Port apply/form parity and Round 6 form defects in `src/components/sections/ApplySection.tsx`, `src/components/form/PilotApplicationForm.tsx`, and `src/components/form/usePilotSubmit.ts`
  - Requirements: FR-021, FR-024, FR-027, FR-032, FR-033, AC-023, AC-026, AC-031
  - Architecture: plan.md "Script Parity Contract", "Canonical field contract preservation", ADR-006, ADR-008
  - Depends On: T028, T031
  - Existing State: apply-flow structure/content/states diverge from prototype and listed bugs remain (role/volume label readability, required-marker text mismatch, success-panel fidelity).
  - Work: Port prototype apply section/form layout and submit/error/success/reset behavior (`index.html` lines 420-497 and 630-672) while preserving existing validation/API authority; fix role/volume options to human-readable prototype labels, remove or make true the "`marked with *`" text per prototype, keep patient-data notice shown once, and preserve heading-focus behavior on success.
  - Validation:
    - Command: `npm run test -- tests/unit/pilot-form-ui.spec.tsx tests/integration/us2-intake-failure-retry.spec.ts tests/integration/pilot-intake-route.spec.ts`
    - Command: `npm run test:e2e -- --project=parity-desktop --project=parity-mobile tests/e2e/us2-pilot-submit.spec.ts tests/e2e/us1-prototype-parity.spec.ts`
    - Working directory: repository root
    - Expected result: form parity behavior and bug-fix assertions pass without backend contract regression.
  - Handoff Gate: apply flow is prototype-faithful, bug-fixed, and backend-preserving.

- [ ] T034 [P] [US5] Relocate required runtime assets and remove prototype-path runtime coupling in `public/ouein-loop.m4a`, `public/favicon.svg`, `src/app/layout.tsx`, and `src/components/sections/HowItWorksSection.tsx`
  - Requirements: FR-023, FR-024, FR-032, AC-024
  - Architecture: plan.md "Asset Relocation and Runtime-Decoupling Contract", ADR-008
  - Depends On: T029
  - Existing State: runtime still references prototype-folder asset paths and favicon/audio parity is not guaranteed from `public/`.
  - Work: Copy required assets into `public/`, update runtime references to public paths only, and remove all runtime dependencies on `ouein-landing-page-prototype/*`.
  - Validation:
    - Command: `npm run test:e2e -- --project=parity-desktop tests/e2e/us1-prototype-parity.spec.ts`
    - Working directory: repository root
    - Expected result: favicon/audio asset checks pass and runtime no longer depends on prototype-folder paths.
  - Handoff Gate: FR-023 is satisfied with deployment-safe asset paths.

- [ ] T035 [P] [US5] Correct PM-014 evidence language and approved placeholder framing in `src/lib/content/launch-content.ts`, `src/components/sections/public-sections.tsx`, and `docs/design/prototype-parity-matrix.md`
  - Requirements: FR-025, FR-027, FR-032, AC-025, AC-026, AC-030
  - Architecture: plan.md "Prototype parity baseline and dispositions", ADR-008
  - Depends On: T031
  - Existing State: evidence wording incorrectly claims licensed photos while Round 6 requires prototype dashed placeholder frames until consented photos are supplied.
  - Work: Update content/evidence text and parity records so before/after visuals are explicitly illustrations/placeholders per approved decision; remove unverifiable licensing claims.
  - Validation:
    - Command: `npm run test:e2e -- --project=parity-desktop tests/e2e/us1-prototype-parity.spec.ts`
    - Command: `git --no-pager diff -- src/lib/content/launch-content.ts src/components/sections/public-sections.tsx docs/design/prototype-parity-matrix.md`
    - Working directory: repository root
    - Expected result: PM-014 wording is verifiable and aligned to approved placeholder policy.
  - Handoff Gate: evidence claims are factual and audit-safe.

- [ ] T036 [US5] Implement objective visual-difference evidence workflow for stabilized prototype/app renders in `tests/e2e/us1-prototype-parity.spec.ts`, `playwright.config.ts`, and `specs/001-ouein-marketing-website/execution-log.md`
  - Requirements: FR-028, FR-029, FR-030, AC-027
  - Architecture: plan.md "Mandatory Visual/Behavior Parity Workflow", ADR-008
  - Depends On: T032, T033, T034, T035, T039
  - Existing State: existing parity checks do not fully enforce automated visual/pixel diff outputs, machine-generated difference images, quantitative diff metrics, strict masking/tolerance governance, or section-level image comparison evidence for every major section.
  - Work: Require evidence workflow that (1) serves prototype and app together, (2) captures stabilized full-page baseline and implementation screenshots at `1366x768` and `390x844` with fonts loaded and same paused frame, (3) captures section-level baseline/implementation pairs for header, hero, gap, how-it-works, example, why, pilot, privacy, FAQ, apply, and footer, (4) runs automated visual/pixel diff for every baseline/implementation pair, (5) stores machine-generated difference images plus quantitative diff results for each comparison, (6) allows masking/tolerance only for explicitly documented nondeterministic rendering cases, and (7) rejects parity evidence that relies on agent-written `MATCHED` or DOM presence/counts without linked image-comparison artifacts.
  - Validation:
    - Command: `npm run test:e2e:parity-gate`
    - Working directory: repository root
    - Expected result: baseline/implementation/diff artifact triads and quantitative metrics are produced for full-page and major-section comparisons at both viewport classes.
  - Handoff Gate: objective comparison evidence is complete for all major sections, with any masking/tolerance explicitly documented as nondeterministic handling only.

- [ ] T037 [US5] Enforce behavioral parity checkpoints and prohibit DOM-count-only parity proof in `tests/e2e/us1-prototype-parity.spec.ts`, `tests/integration/prototype-readme-dispositions.spec.ts`, and `docs/design/prototype-parity-matrix.md`
  - Requirements: FR-029, FR-030, AC-023, AC-027
  - Architecture: plan.md "Mandatory Visual/Behavior Parity Workflow", ADR-008
  - Depends On: T036
  - Existing State: parity assertions still permit weak evidence patterns and do not consistently enforce all required behavior checkpoints.
  - Work: Add explicit checks for timeline checkpoints (`0/5/10/15/20/25s`), pause/play, sound toggle/audio sync, reduced-motion behavior, FAQ open/close, and form error/success/reset; when any defect pattern is found, execute a bounded equivalent-instance search across the affected parity scope (same section family, related component variants, affected viewport class, and impacted interaction states), disposition all matches, and re-run impacted fail-fast stage(s) before continuation; fail readiness when evidence relies only on DOM presence/counts.
  - Validation:
    - Command: `npm run test -- tests/integration/prototype-readme-dispositions.spec.ts`
    - Command: `npm run test:e2e -- --project=parity-desktop --project=parity-mobile tests/e2e/us1-prototype-parity.spec.ts tests/e2e/us2-pilot-submit.spec.ts`
    - Working directory: repository root
    - Expected result: required behavior checkpoints pass and DOM-count-only evidence is rejected.
  - Handoff Gate: parity evidence includes required visual+behavior artifacts, and any detected defect pattern has completed bounded equivalent-instance search/disposition before pipeline continuation.

- [ ] T038 [US5] Resolve every difference to `MATCHED` or explicit `APPROVED_DEVIATION` in `docs/design/prototype-parity-matrix.md`, `docs/design/prototype-deviations.md`, and `specs/001-ouein-marketing-website/execution-log.md`
  - Requirements: FR-025, FR-026, FR-028, FR-030, FR-031, AC-025, AC-027, AC-028
  - Architecture: plan.md "Prototype parity baseline and dispositions", ADR-008
  - Depends On: T037
  - Existing State: unresolved or weakly dispositioned differences can still pass with incomplete references.
  - Work: Close each ledgered difference as `MATCHED` or `APPROVED_DEVIATION`; for every `MATCHED` row, require linked baseline image, implementation image, machine-generated diff image, and quantitative diff metric evidence; for every retained deviation include explicit human approval reference and evidence link; keep no unresolved difference before merge readiness checks and reject DOM-only or status-only disposition claims.
  - Validation:
    - Command: `npm run test -- tests/integration/prototype-readme-dispositions.spec.ts`
    - Command: `git --no-pager diff -- docs/design/prototype-parity-matrix.md docs/design/prototype-deviations.md specs/001-ouein-marketing-website/execution-log.md`
    - Working directory: repository root
    - Expected result: parity matrix has no unresolved rows and every deviation has explicit approval trace.
  - Handoff Gate: all diffs are dispositioned with auditable image-comparison evidence and required approval traces.

- [ ] T039 [US5] Execute fail-fast pre-parity validation ordering and preserved-backend regression checks in `package-lock.json`, `tests/unit/*`, and `tests/integration/*.spec.ts`
  - Requirements: Architecture prerequisite (Round 6 fail-fast verification ordering), FR-033, AC-031
  - Architecture: plan.md "Preservation contract", ADR-008
  - Depends On: T032, T033, T034, T035
  - Existing State: verification execution does not yet enforce the required fail-fast sequence before expensive parity-browser checks.
  - Work: Enforce and execute pre-parity fail-fast stages in strict order: repository/dependency sanity (`npm ci --no-audit --no-fund`, then `npm run setup`), lint/static analysis, typecheck, focused unit tests, and integration tests covering canonical intake, auth guard, retrieval, reporting parity, export metadata, and onboarding flows; stop immediately on first failing stage and do not run later stages until failure is fixed.
  - Validation:
    - Command: `npm ci --no-audit --no-fund`
    - Command: `npm run setup`
    - Command: `npm run lint`
    - Command: `npm run typecheck`
    - Command: `npm run test -- tests/unit`
    - Command: `npm run test -- tests/integration`
    - Working directory: repository root
    - Expected result: all pre-parity stages pass in strict order; execution halts immediately on first failure; preserved backend/domain integration checks remain passing.
  - Handoff Gate: required pre-parity fail-fast stages pass in sequence and preserved backend/domain behavior remains stable before E2E/visual parity execution.

- [ ] T040 [US5] Enforce visual acceptance release gate including exact human phrase in `tests/integration/prototype-readme-dispositions.spec.ts`, `package.json`, and `specs/001-ouein-marketing-website/quickstart.md`
  - Requirements: FR-031, AC-028, AC-029
  - Architecture: plan.md "Mandatory Visual/Behavior Parity Workflow" gate check, ADR-008
  - Depends On: T038
  - Existing State: readiness checks do not hard-block transition to `AWAITING_MERGE` on missing explicit human acceptance phrase.
  - Work: Make readiness checks fail unless (a) all differences are fixed or explicitly approved, and (b) human visual acceptance is captured with exact phrase `ACCEPT VISUAL 001-ouein-marketing-website`; document the gate as non-bypassable and pre-`AWAITING_MERGE`.
  - Validation:
    - Command: `npm run test:readiness:prototype`
    - Working directory: repository root
    - Expected result: readiness remains failing until exact phrase evidence is present; passes only after explicit phrase and complete diff disposition.
  - Handoff Gate: workflow cannot move to `AWAITING_MERGE` without exact human acceptance phrase and closed diff ledger.

- [ ] T041 [US5] Execute final correction verification and publish handoff traceability in `specs/001-ouein-marketing-website/implementation-traceability.md` and `specs/001-ouein-marketing-website/execution-log.md`
  - Requirements: FR-016..FR-033, AC-019..AC-031
  - Architecture: plan.md "Verification Strategy", "Traceability", ADR-008
  - Depends On: T040
  - Existing State: current traceability and execution evidence do not yet prove mechanical-port completion plus gated human visual acceptance.
  - Work: Run final correction matrix, record evidence paths (screenshots, side-by-sides, diff ledger, behavior traces, regression results), and update requirement-to-task/test mapping for corrected scope.
  - Validation:
    - Command: `npm run test:e2e -- --project=parity-desktop --project=parity-mobile tests/e2e/us1-prototype-parity.spec.ts tests/e2e/us2-pilot-submit.spec.ts tests/e2e/us3-ops-retrieval.spec.ts tests/e2e/us4-ops-export.spec.ts`
    - Command: `npm run build`
    - Command: `git --no-pager diff -- specs/001-ouein-marketing-website/implementation-traceability.md specs/001-ouein-marketing-website/execution-log.md`
    - Working directory: repository root
    - Expected result: post-parity E2E verification passes and final production build succeeds after prior fail-fast stages.
  - Handoff Gate: E2E/visual parity and final production build stages are completed in-order with complete audit evidence, and `AWAITING_MERGE` remains blocked until exact human phrase gate is satisfied.

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 (Setup) must complete before any feature implementation.
- Phase 2 (Foundational) blocks all user-story phases.
- User-story phases progress P1 -> P4 for baseline capabilities.
- Phase 7 (baseline polish) depends on US1-US4 verification tasks.
- Phase 8 canonical-correction tasks (T025-T028) preserve and lock shared validation behavior before frontend parity correction.
- Phase 9 mechanical-port correction tasks (T029-T041) execute after canonical preservation and complete before merge-gate evaluation.
- Round 6 verification ordering is fail-fast and mandatory: T039 (sanity → lint/static → typecheck → focused unit → integration) before T036-T038 (E2E/visual parity evidence/disposition), then T041 final production build.

### Task Dependency Graph

- T001 -> T002, T003, T005
- T002 -> T003, T004
- T003 -> T006, T008, T010
- T004 -> T007
- T005 -> T007
- T006 -> T007, T013, T014
- T007 -> T009, T014
- T008 -> T009, T017
- T009 -> T017, T018, T020
- T010 -> T011 -> T012
- T013 + T014 -> T015 -> T016
- T017 -> T018, T021
- T018 -> T019, T020
- T020 -> T021 -> T022
- T012 + T016 + T019 + T022 -> T023 -> T024
- T006 + T013 + T014 -> T025 -> T026
- T025 + T026 -> T027
- T026 + T027 -> T028
- T028 -> T029
- T029 -> T030, T032, T034
- T030 -> T031, T033
- T031 -> T032, T033, T035
- T032 + T033 + T034 + T035 -> T039 -> T036 -> T037 -> T038 -> T040 -> T041

Dependency graph validation: no cycles, no self-dependencies, all references exist.

## Parallel Opportunities

- After T003: T006, T008, and T010 can run in parallel.
- After T018 and T020: T021 and non-overlapping verification prep can proceed in parallel.
- After T029: T034 can run in parallel with T030.
- After T031: T032 and T035 can run in parallel when edits do not collide.

## Requirements Coverage Map

| Requirement / Acceptance Criterion | Task IDs | Validation evidence |
|---|---|---|
| FR-001, AC-001, AC-002 | T010, T011, T012 | Section + navigation tests |
| FR-002, AC-003 | T010, T012 | Marketing/pilot-fit journey checks |
| FR-003, AC-004, AC-014, AC-015 | T006, T013, T014, T025, T026, T028 | Canonical contract + boundary/anti-spam validation evidence |
| FR-004, AC-004 | T006, T013, T014, T027 | Shared validation and accessible correction feedback evidence |
| FR-005, AC-005 | T002, T003, T004, T007, T014, T016, T026 | Setup/persistence + durable-write integration evidence |
| FR-006, AC-006, AC-013 (submit path) | T014, T015, T016, T027 | Submit/retry state evidence |
| FR-007, AC-007 | T006, T013, T016 | Patient-data exclusion messaging checks |
| FR-008, AC-008 | T005, T008, T017, T018, T019 | Auth guard + unauthorized denial checks |
| FR-009, AC-009 | T002, T004, T007, T017, T018, T019 | Persistence + retrieval UI/API evidence |
| FR-010, AC-010 | T006, T009, T018, T019 | Filter schema + retrieval parity checks |
| FR-011, AC-011 | T005, T009, T020, T021, T022 | Export API/UI parity evidence |
| FR-012, AC-012 | T009, T020, T022 | Export metadata/parity evidence |
| FR-013, AC-014, AC-015 | T025, T026, T028 | Canonical normalization + honeypot evidence |
| FR-014, AC-016, AC-017 | T026, T028 | Deterministic malformed/unknown payload rejection evidence |
| FR-015, AC-018 | T027, T028 | UI/API issue-taxonomy consistency evidence |
| FR-016, AC-019 | T029, T031, T036, T041 | Mechanical-port evidence chain and traceability |
| FR-017, AC-019 | T029, T031, T041 | Exact rebuild from prototype baseline evidence |
| FR-018, AC-020, AC-022 | T029, T032, T036, T037 | Verbatim style/keyframe/timing parity evidence |
| FR-019, AC-021 | T030, T031 | Verbatim copy module + section rendering checks |
| FR-020, AC-022 | T031, T036, T037 | Section-level line-range-cited parity evidence |
| FR-021, AC-023 | T032, T033, T037 | Script/form interaction parity evidence |
| FR-022, AC-020 | T029 | Fonts/colors/line-height/max-width/radius conformance evidence |
| FR-023, AC-024 | T034 | Runtime asset relocation and decoupling evidence |
| FR-024, AC-022 | T031, T032, T033 | MUST RESTORE section and behavior parity checks |
| FR-025, AC-025 | T030, T035, T038 | Approved-replacement-only enforcement evidence |
| FR-026, AC-025 | T038 | Explicit `APPROVED_DEVIATION` reference enforcement evidence |
| FR-027, AC-026 | T032, T033, T035 | Explicit bug-fix and factual-evidence checks |
| FR-028, AC-027 | T036, T037, T038 | Full-page + section-level baseline/implementation/diff artifacts + quantitative diff-ledger evidence |
| FR-029, AC-023, AC-027 | T032, T037 | Timed checkpoints and interaction parity evidence |
| FR-030, AC-027 | T036, T037, T038 | Prohibition of DOM/status-only parity proof without image-comparison evidence |
| FR-031, AC-028, AC-029 | T040, T041 | Hard gate requiring diff closure + exact acceptance phrase |
| FR-032, AC-030 | T029, T030, T031, T033 | No-enhancement mechanical-port conformance |
| FR-033, AC-031 | T039, T041 | Preserved backend/domain regression evidence |

## Architecture Coverage Map

| Architecture element | Baseline or creation task | First consuming task |
|---|---|---|
| Environment contract + onboarding command contract | T001, T003 | T006 |
| Local automated PostgreSQL (Docker Compose) | T002 | T003 |
| Disposable isolated test PostgreSQL lifecycle | T004 | T007 |
| Managed production PostgreSQL human-governed flow | T005 (documentation + handoff), Human-owned execution prerequisite | T007 |
| Domain validation contracts | T006 | T013 |
| Prisma/PostgreSQL persistence | T007 | T014 |
| Ops authz guard (`ops_reader`/`ops_admin`) | T008 | T017 |
| Shared retrieval/export parity query path | T009 | T018 |
| Public route composition and baseline navigation | T010, T011 | T012 |
| Intake API anti-spam + durable write | T014 | T016 |
| Protected operations retrieval flow | T017, T018 | T019 |
| CSV/XLSX export flow + metadata + audit | T020, T021 | T022 |
| Full baseline verification + handoff evidence | T023, T024 | T025 |
| Shared canonical intake contract (schema + UI/API/persistence mapping) | T025 | T026 |
| Deterministic normalization/rejection pipeline | T026 | T027 |
| Shared UI/API issue taxonomy + accessible feedback semantics | T027 | T028 |
| Round 6 global parity foundation (metadata/styles/tokens) | T029 | T031 |
| Verbatim copy authority module | T030 | T031 |
| Section-by-section mechanical port with citations | T031 | T032 |
| How-it-works motion/script parity | T032 | T036 |
| Apply/form parity with preserved API authority | T033 | T036 |
| Runtime asset relocation to `public/` | T034 | T036 |
| PM-014 factual evidence correction | T035 | T036 |
| Fail-fast pre-parity verification ordering (sanity/lint/typecheck/unit/integration) + preserved backend regression scope | T039 | T036 |
| Visual parity artifact workflow + automated diff images + quantitative metrics ledger | T036 | T037 |
| Behavior checkpoint, evidence-policy enforcement, and bounded equivalent-instance defect containment | T037 | T038 |
| Difference disposition and approval register closure | T038 | T040 |
| FR-033 backend/domain preservation regression suite | T039 | T041 |
| Human-phrase merge-readiness gate enforcement | T040 | T041 |
| Final correction traceability package | T041 | Orchestrator handoff |

## Human-Owned Prerequisites (Explicit, Non-Delegable)

1. Authorize and provision managed production PostgreSQL resources (current target: Azure Database for PostgreSQL), including backup tier and retention.
2. Provide, rotate, and access-control production/staging/local secrets through approved secret management (database/auth/session secret values only outside repo).
3. Approve operations access ownership and lifecycle (`ops_reader` / `ops_admin`) and related audit policy.
4. Approve and execute production migration windows and backup/restore drills before go-live.
5. Provide explicit approval references for any retained `APPROVED_DEVIATION`.
6. Provide final visual acceptance with exact phrase: `ACCEPT VISUAL 001-ouein-marketing-website` after all differences are fixed or explicitly approved.

## Task Reconciliation Notes

- Preserved without material scope change (eligible to keep as REVIEWED): T001-T028 (setup, persistence, auth, retrieval/export, canonical validation/onboarding baseline).
- Materially changed for Round 6 mechanical-port correction (must restart as TODO): T029-T041.
- Runtime reconciliation required: Yes. Keep REVIEWED for approved keep decisions (T001-T028), reset T029-T041 to TODO, and set `currentTask` to first ready correction task after reconciliation approval.
- Reapproval required: Yes (tasks.md materially updated after Round 6 merge-not-accepted correction directives).
