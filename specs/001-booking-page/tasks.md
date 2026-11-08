# Tasks: Clinic Consultancy Booking Page

## Planning Notes

- Source artifacts: `specs/001-booking-page/spec.md`, `specs/001-booking-page/plan.md`
- Risk level from `plan.md`: **Medium**
- Task status is intentionally excluded from this file and belongs in `workflow-state.json`.

## Phase 1 — Setup

### T001 — Record approved architecture decisions as ADRs
**Requirements**
- Architecture governance requirement from constitution section V (significant technical decisions require ADRs)
- `plan.md` section 12 (ADR-001 through ADR-005)

**Depends On**
- none

**Files**
- `docs/decisions/adr-001-booking-persistence-on-vercel.md`
- `docs/decisions/adr-002-booking-anti-spam-rate-limit-only.md`
- `docs/decisions/adr-003-booking-export-staff-auth-guard.md`
- `docs/decisions/adr-004-booking-retention-12-month-policy.md`
- `docs/decisions/adr-005-valid-booking-kpi-rule.md`

**Work**
- Create ADR documents for the five decisions already approved in `plan.md`.
- Ensure each ADR includes context, decision, consequences, and implementation constraints needed by Developer tasks.

**Validation**
- Medium-risk justification: clear architecture records reduce incorrect implementation of public endpoints and export controls.
- Verify all five ADR files exist and each matches the approved decision text in `plan.md`.

## Phase 2 — Foundational Prerequisites

### T002 — Define shared booking contracts and validation schema
**Requirements**
- FR-002, FR-003, FR-008, FR-010
- AC-1, AC-2, AC-4, AC-9

**Depends On**
- T001

**Files**
- `src/features/booking/domain/booking-request.ts`
- `src/features/booking/domain/booking-validation.ts`
- `src/features/booking/domain/export-record.ts`
- `tests/unit/booking-validation.test.ts`

**Work**
- Define canonical TypeScript types for `BookingRequest` and `ExportRecord` as specified in `plan.md` section 7.
- Implement shared validation rules for required fields, contact format, preferred date/time not in past, consent acceptance, and free-text length limits.
- Keep generic consent content rules explicit for English-only v1 behavior.

**Validation**
- Medium-risk justification: server/client contract drift would cause bad persistence and export quality issues.
- Unit tests must prove valid payload acceptance and rejection of missing/invalid/overlong fields.

### T003 — Implement booking repository abstraction with 12-month retention behavior
**Requirements**
- FR-006, FR-009, FR-010, SC-004
- AC-1, AC-6

**Depends On**
- T001
- T002

**Files**
- `src/features/booking/server/booking-repository.ts`
- `src/features/booking/server/booking-store-schema.ts`
- `tests/integration/booking-repository-retention.test.ts`

**Work**
- Implement repository methods for creating valid booking records and listing valid records for export.
- Enforce the 12-month retention policy in repository read/write behavior as defined by `plan.md`.
- Persist only records classified as valid bookings (`server-validated + anti-spam-pass + persisted`).

**Validation**
- Medium-risk justification: public-form data lifecycle and reporting integrity depend on correct storage boundaries.
- Integration tests must verify valid persistence, invalid/non-qualified exclusion, and retention-window filtering.

### T004 — Implement anti-spam rate limiting and duplicate-submit throttling
**Requirements**
- FR-004, FR-010
- AC-1, AC-5

**Depends On**
- T001
- T002

**Files**
- `src/features/booking/server/anti-spam.ts`
- `tests/integration/booking-anti-spam.test.ts`

**Work**
- Implement v1 anti-spam policy using rate limiting and short-window duplicate-submit throttling for booking submissions.
- Expose anti-spam outcomes needed for deterministic API response codes.

**Validation**
- Medium-risk justification: abuse resistance is required for a public submission endpoint.
- Integration tests must show blocked abusive patterns and acceptance of legitimate traffic within limits.

### T005 — Implement staff export access guard
**Requirements**
- FR-007
- Plan interface rule: `GET /api/bookings/export` requires `staff_auth_guard`

**Depends On**
- T001

**Files**
- `src/features/auth/staff-auth-guard.ts`
- `tests/integration/staff-auth-guard.test.ts`

**Work**
- Implement the export access guard used by export routes/actions.
- Define clear unauthorized/forbidden outcomes for non-staff access attempts.

**Validation**
- Medium-risk justification: export endpoint exposes contact data and must remain staff-only.
- Integration tests must verify access is denied without staff context and allowed with valid staff context.

## Phase 3 — User Story 1 (P1): Submit consultancy booking details in one form

### T006 — Build English-only booking page form with required inputs
**Requirements**
- FR-001, FR-002, FR-011, FR-012
- AC-1, AC-8, AC-9

**Depends On**
- T002

**Files**
- `src/app/booking/page.tsx`
- `src/features/booking/ui/booking-form.tsx`
- `src/features/booking/ui/booking-fields.tsx`

**Work**
- Implement `/booking` page with form fields for appointment type, preferred date/time, patient contact information, clinic branch, and consent acknowledgement.
- Ensure labels/content are English-only for v1 and consent text is generic only.
- Add helper text structure for correction guidance.

**Validation**
- Medium-risk justification: correct field capture is foundational to data quality and KPI reporting.
- Manual or automated UI verification must confirm all required fields render with English-only labels and generic consent text.

### T007 — Implement accessible client-side validation and correction guidance UX
**Requirements**
- FR-003, FR-008
- AC-2, AC-4
- Edge cases: empty submission, invalid contact format, long free-text input, mobile/keyboard/screen-reader behavior

**Depends On**
- T002
- T006

**Files**
- `src/features/booking/ui/use-booking-validation.ts`
- `src/features/booking/ui/validation-summary.tsx`
- `tests/unit/booking-form-validation-ui.test.tsx`

**Work**
- Add client-side validation wiring with inline errors, summary guidance, focus-to-first-error behavior, and screen-reader live announcements.
- Preserve keyboard-only navigation and mobile-friendly error visibility.

**Validation**
- Medium-risk justification: reliability and accessibility targets require clear, immediate correction feedback.
- Tests must verify invalid input blocks submission attempts at UI layer and exposes accessible error cues.

### T008 — Implement booking submission API with server validation, anti-spam, and persistence
**Requirements**
- FR-003, FR-004, FR-006, FR-010
- AC-1, AC-2, AC-4, AC-5
- SC-004

**Depends On**
- T002
- T003
- T004

**Files**
- `src/app/api/bookings/route.ts`
- `src/features/booking/server/booking-service.ts`

**Work**
- Implement `POST /api/bookings` to execute server-side validation, anti-spam checks, valid-booking classification, and persistence.
- Return deterministic outcomes: success (`201`), validation error (`400`), anti-spam rejection (`429`), and safe server error (`500`).
- Ensure only valid bookings are stored.

**Validation**
- Medium-risk justification: this is the main public trust boundary for data integrity and abuse prevention.
- Integration tests must cover success, validation fail, anti-spam fail, and persistence failure branches with expected response codes.

### T009 — Add end-to-end submission flow coverage for valid and invalid scenarios
**Requirements**
- AC-1, AC-2, AC-3, AC-4, AC-5
- SC-003

**Depends On**
- T006
- T007
- T008

**Files**
- `tests/e2e/booking-submission.spec.ts`

**Work**
- Implement E2E scenarios for successful booking submission, required-field failure, invalid contact input, and anti-spam-rejected attempt.
- Verify confirmation display on successful submission.

**Validation**
- Medium-risk justification: end-to-end evidence is needed to confirm no silent failure for core booking capture.
- E2E suite must pass with explicit assertions on response outcomes and visible user feedback.

## Phase 4 — User Story 2 (P2): Show confirmation after accepted submission

### T010 — Implement submission feedback states and resilient retry-safe UX
**Requirements**
- FR-005
- AC-3
- Edge case: submission interrupted by network error

**Depends On**
- T006
- T008

**Files**
- `src/features/booking/ui/submission-feedback.tsx`
- `src/features/booking/ui/use-booking-submit.ts`
- `tests/unit/submission-feedback.test.tsx`

**Work**
- Implement loading, success, and failure feedback states tied to booking submission responses.
- Ensure confirmation appears only for accepted submissions and error messaging avoids silent loss.
- Preserve user-entered data where appropriate on non-success responses.

**Validation**
- Medium-risk justification: reliability target requires explicit success/failure communication for every attempt.
- Unit/integration tests must verify success confirmation rendering and retry-safe error behavior.

## Phase 5 — User Story 3 (P3): Export valid booking records to spreadsheet format

### T011 — Implement export mapping service for CSV/XLSX-compatible rows
**Requirements**
- FR-007, FR-010
- AC-6, AC-7
- SC-002

**Depends On**
- T002
- T003

**Files**
- `src/features/booking/server/export-mapper.ts`
- `src/features/booking/server/export-writer.ts`
- `tests/unit/export-mapper.test.ts`

**Work**
- Map valid booking records into stable export rows (booking id, submission timestamp, appointment type, preferred datetime, contact columns, branch, consent flag).
- Implement CSV output and XLSX-compatible output generation behavior for v1.

**Validation**
- Medium-risk justification: export quality directly affects operational reporting success criteria.
- Unit tests must verify row completeness and deterministic column mapping for valid records.

### T012 — Implement staff-guarded export API endpoint and empty-dataset behavior
**Requirements**
- FR-007
- AC-6, AC-7

**Depends On**
- T003
- T005
- T011

**Files**
- `src/app/api/bookings/export/route.ts`
- `tests/integration/bookings-export-api.test.ts`

**Work**
- Implement `GET /api/bookings/export?format=csv|xlsx` behind staff auth guard.
- Validate format input, return downloadable output, and provide explicit behavior for zero-record exports.

**Validation**
- Medium-risk justification: protected data export must be correct, constrained, and predictable under all result sizes.
- Integration tests must verify authorization enforcement, format handling, and non-error empty export responses.

### T013 — Implement staff-triggered export action and UX entry point
**Requirements**
- FR-007
- User story 3 trigger requirement ("when clinic staff trigger export")

**Depends On**
- T005
- T012

**Files**
- `src/app/staff/bookings/page.tsx`
- `src/features/booking/ui/export-controls.tsx`
- `tests/e2e/booking-export.spec.ts`

**Work**
- Add a staff-facing export trigger UI that requests CSV/XLSX export from the guarded endpoint.
- Provide explicit status messaging for success, empty-data export, and failure outcomes.

**Validation**
- Medium-risk justification: staff operations require dependable, auditable export initiation.
- E2E test must demonstrate staff trigger can download/export valid rows and surface empty-state messaging.

## Phase 6 — Polish and Cross-Cutting Verification

### T014 — Add structured observability metadata for submissions and exports
**Requirements**
- FR-006, FR-007, FR-010
- Plan section 5 and section 13 operational check requirements

**Depends On**
- T008
- T012

**Files**
- `src/features/booking/server/booking-observability.ts`
- `src/app/api/bookings/route.ts`
- `src/app/api/bookings/export/route.ts`
- `tests/integration/booking-observability.test.ts`

**Work**
- Emit structured metadata for submission timestamp, validation outcome, anti-spam outcome, and export request timestamp.
- Ensure logs avoid sensitive payload leakage while preserving KPI-observable fields.

**Validation**
- Medium-risk justification: KPI and reliability monitoring depend on observable, non-sensitive server events.
- Tests must confirm required fields are emitted and sensitive raw payload fields are omitted.

### T015 — Execute medium-risk verification gate and update delivery documentation
**Requirements**
- SC-001, SC-002, SC-003, SC-004
- Plan section 13 proportionate verification requirements

**Depends On**
- T009
- T010
- T013
- T014

**Files**
- `tests/integration/booking-end-to-end-quality-gate.test.ts`
- `README.md`
- `specs/001-booking-page/verification-report.md`

**Work**
- Add an automated quality-gate test suite that verifies reliability, security, and export-quality expectations with representative data volume.
- Document required verification commands and evidence collection steps for human review.
- Record verification evidence references in a dedicated feature verification report.

**Validation**
- Medium-risk justification: medium-risk public intake features require full verification before release recommendation.
- Quality-gate tests, lint, and build must pass; documented evidence must map to SC-001..SC-004 outcomes.

## Dependency Order

- Setup/Fundamentals: `T001 -> (T002, T003, T004, T005 with stated dependencies)`
- User Story 1 path: `T006 -> T007 -> T008 -> T009`
- User Story 2 path: `T006 + T008 -> T010`
- User Story 3 path: `T011 -> T012 -> T013` (with `T005` prerequisite for access control)
- Cross-cutting closeout: `T014 -> T015` (after core stories)

## Requirements Coverage Summary

- FR-001..FR-012 are covered across T002–T015.
- AC-1..AC-9 are covered across T002, T006–T013.
- SC-001..SC-004 are covered by delivery and verification tasks T009, T010, T011, T015.
- No out-of-scope item (payments, accounts, calendar sync, admin scheduling dashboard, medical history) is introduced into task scope.
