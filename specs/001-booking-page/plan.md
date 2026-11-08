# Implementation Plan: Clinic Consultancy Booking Page

## 1) Scope and Context

- Source spec: `specs/001-booking-page/spec.md` (Ready, 2026-11-07)
- Goal: allow clinic staff to submit consultancy bookings, store valid records, and export valid records to CSV/XLSX-compatible output.
- Constraint alignment:
  - Repository stack: Next.js + TypeScript + Tailwind on Vercel.
  - Constitution: keep static where possible; backend only when justified.  
    This feature **requires** server-side persistence and anti-spam verification, so backend use is justified.
- Confirmed human technical decisions (recovery):
  - `persistenceDecision`: **managed_relational_store**
  - `antiSpamDecision`: **rate_limit_only**
  - `exportAccessControl`: **staff_auth_guard**
  - `retentionPolicy`: **12_months**

## 2) Risk Level

**Risk level: Medium**

Rationale:
- Public form endpoint can be abused (spam, malformed input).
- Contact data is personal (non-medical) and must be handled safely.
- Business KPI depends on data correctness and export quality.
- No payments/authenticated patient portal are in scope, so risk is below high-critical.

## 3) Solution Overview

Deliver a dedicated booking page with:
1. Accessible, validated booking form UI.
2. Server-side submission API that re-validates input and enforces anti-spam checks.
3. Booking storage for valid submissions only.
4. Staff-triggered export endpoint for valid records in CSV and XLSX-compatible format.
5. Confirmation and failure UX states that prevent silent loss.

## 4) Components and Responsibilities

1. **Booking Page UI (`/booking`)**
   - Render form fields and consent checkbox.
   - Client-side validation for fast feedback.
   - Submit to server endpoint.
   - Display loading/success/error states.

2. **Booking Validation Module**
   - Shared schema/type-safe validation rules (client + server contracts).
   - Normalization (trim strings, canonical contact format).
   - Valid/invalid status derivation.

3. **Booking Submission API**
   - Accept form payload.
   - Verify anti-spam controls.
   - Re-validate server-side.
   - Persist only valid bookings.
   - Return deterministic result codes.

4. **Booking Repository Layer**
   - Data access abstraction for create/list export queries.
   - Retention-aware reads/writes (12-month enforced policy).

5. **Export API**
   - Staff-triggered generation of valid bookings export.
   - Produces CSV by default and XLSX-compatible output.
   - Handles empty datasets explicitly.

6. **Observability and Audit Metadata**
   - Submission timestamp, validation outcome, anti-spam outcome, export request timestamp.
   - Minimal structured logs without sensitive payload leakage.

## 5) Data Flow

```mermaid
flowchart TD
  A[Clinic Staff - Booking Page] --> B[Client Validation]
  B -->|valid client input| C[POST /api/bookings]
  C --> D[Server Validation]
  D --> E[Anti-spam Verification]
  E -->|pass| F[Persist Valid Booking]
  E -->|fail| G[Reject Submission]
  F --> H[Success Response]
  G --> I[Error Response]
  H --> J[Confirmation Message]
  I --> K[Correction Guidance]
  L[Staff Export Action] --> M[GET /api/bookings/export]
  M --> N[Query Valid Records]
  N --> O[CSV/XLSX-compatible File]
```

## 6) UI Structure

- **Page**: `/booking`
- **Sections**:
  1. Intro/context text
  2. Booking form
  3. Submission feedback region
- **Form fields** (FR-002, FR-008):
  - Appointment type (required select)
  - Preferred date/time (required, not in past)
  - Patient contact info (required; structured format checks)
  - Clinic branch selection (required)
  - Consent acknowledgement checkbox (required)
- **States**:
  - Loading: disable submit, progress indicator
  - Empty/default: clean form with helper text
  - Validation error: inline + summary guidance
  - Success: confirmation message
  - Server error: retry-safe message, preserve input where possible
- **Responsive**:
  - Mobile-first single column
  - Desktop max-width container and grouped fields
- **Accessibility**:
  - Proper labels, `aria-describedby` for errors, keyboard navigation, focus management to first error, semantic status/live regions.

## 7) Data Model

### Entity: BookingRequest

- `id` (string/uuid, primary key)
- `appointmentType` (enum/string, required)
- `preferredDateTime` (datetime, required, future/present rule)
- `patientName` (string, required)
- `patientPhone` (string, required, normalized format)
- `patientEmail` (string, optional if phone required by policy; requiredness finalized by validation rule)
- `clinicBranch` (string/enum, required)
- `consentAccepted` (boolean, must be true)
- `validationStatus` (`valid` | `invalid`)
- `antiSpamStatus` (`passed` | `failed`)
- `submittedAt` (timestamp, required)
- `source` (string, e.g., `booking-page-v1`)

Validation constraints:
- Required fields enforced server-side regardless of client behavior.
- Length limits on free text.
- Date/time format and not-in-past rule.
- Invalid/blocked submissions are not stored as valid bookings.

Sensitivity:
- Basic personal contact data only (no medical data).

Retention:
- 12 months enforced retention policy.

### Entity: ExportRecord

- Row projection of valid `BookingRequest` fields:
  - booking id, submission timestamp, appointment type, preferred datetime, contact columns, branch, consent flag.

## 8) Interfaces

1. **POST `/api/bookings`**
   - Purpose: submit booking request.
   - Input: booking payload fields (no challenge token required in v1).
   - Output:
     - `201` success with confirmation metadata.
     - `400` validation error details.
     - `429` anti-spam rejection (rate-limit policy).
     - `500` non-validation failure with safe message.
   - Auth: public endpoint; anti-abuse controls mandatory.

2. **GET `/api/bookings/export?format=csv|xlsx`**
   - Purpose: export valid bookings for staff workflow.
   - Input: format selector.
   - Output: downloadable file or explicit empty export result.
   - Errors: invalid format, generation failure, unavailable data source.
   - Auth: requires confirmed `staff_auth_guard` access control.

## 9) Security Design

- Trust boundaries:
  - Public browser input to server API.
  - Server to persistence layer.
  - Export delivery boundary.
- Validation points:
  - Client validation (UX only).
  - Authoritative server validation before persistence.
- Anti-spam:
  - Rate limiting only in v1 (no challenge/token provider), with duplicate-submit throttling.
- AuthN/AuthZ:
  - Public submission endpoint.
  - Export endpoint restricted to clinic staff access path.
- Sensitive data handling:
  - No secrets in client bundle.
  - Minimize PII in logs.
  - Transport security via HTTPS (platform default).
- Data lifecycle:
  - Retention/deletion job or query enforcement for 12-month policy window.

## 10) Quality Attributes

| Attribute | Target (measurable) | How the design meets it | How it is verified |
|---|---|---|---|
| Scalability | Sustain launch expectation of at least 20 valid bookings/week (SC-001) without queue/backlog behavior. | Stateless API handlers + indexed booking timestamp queries for export. | End-to-end submission/export test run over representative weekly dataset; confirm no processing backlog indicators. |
| Reliability | 100% of accepted submissions receive explicit success/failure response; no silent acceptance loss. | Server transaction boundary around validation+write; deterministic error mapping. | Integration tests for success, validation fail, anti-spam fail, network/server failure paths. |
| Maintainability | Validation rules and export mapping each defined in single shared module with automated tests. | Modular boundaries (UI/validation/repository/export) and typed contracts. | Unit tests for validators and exporter; lint/type-check gates; design-to-requirement traceability review. |
| Security | 100% of persisted records pass server-side validation and anti-spam pass criteria. | Mandatory server re-validation + anti-spam gate before storage. | Security-focused tests for bypass attempts, malformed payloads, replay/duplicate behavior, and export access control checks. |

## 11) Traceability Matrix

| Requirement / Criteria | Design Element(s) |
|---|---|
| FR-001 | Booking page route `/booking` and form container |
| FR-002 | Booking form fields and BookingRequest schema |
| FR-003 | Shared validation module + authoritative server validation |
| FR-004 | Anti-spam verification in submission API |
| FR-005 | Success confirmation UI state |
| FR-006 | Booking repository persistence for valid submissions |
| FR-007 | Export API + ExportRecord mapping (CSV/XLSX-compatible) |
| FR-008 | Mandatory consent checkbox and server enforcement |
| FR-009 | Retention-aware storage/query policy (12-month enforced policy) |
| FR-010 | Validation status model and KPI-ready record classification |
| FR-011 | English-only content and form-label delivery in booking page UI |
| FR-012 | Generic consent text content model and rendering constraints |
| AC-1..AC-5 | Submission path validation, error handling, anti-spam gating |
| AC-6..AC-7 | Export generation path and row-completeness verification |
| AC-8..AC-9 | English-only launch content and generic-consent-only UX behavior |

## 12) Architecture Decisions (ADRs Required)

Create ADRs under `docs/decisions/`:

1. **ADR-001: Persistence technology for booking records on Vercel**
   - Decision: managed relational store with server-side repository abstraction.
   - Status: confirmed by human technical decision.

2. **ADR-002: Anti-spam mechanism selection**
   - Decision: rate-limit-only strategy in v1.
   - Status: confirmed by human technical decision.

3. **ADR-003: Export access control for staff-triggered downloads**
   - Decision: `staff_auth_guard` for export endpoint.
   - Status: confirmed by human technical decision.

4. **ADR-004: Booking data retention and deletion policy**
   - Decision: enforce 12-month retention policy.
   - Status: confirmed by human technical decision.

5. **ADR-005: Definition of “valid booking” KPI rule set**
   - Decision: valid = server-validated + anti-spam-pass + persisted.
   - Status: confirmed by approved spec semantics (FR-010 / AC-1).

## 13) Proportionate Verification Plan

Given medium risk and public input surface:

- **Required automated checks**
  - Unit tests: validation rules, export row mapping.
  - Integration tests: submission API success/failure/anti-spam outcomes.
  - End-to-end test: staff form completion, confirmation rendering, export initiation.
- **Required non-functional checks**
  - Accessibility pass for keyboard and screen-reader error announcements.
  - Security checks for malformed input, duplicate submits, and export protection.
- **Operational checks**
  - KPI observability fields present for weekly valid-booking and export-quality measurement.

## 14) Coverage and Gaps

- Covered: FR-001..FR-012 and AC-1..AC-9 with mapped design elements.
- Recovery decisions are applied as confirmed inputs; no unresolved technical-decision blockers remain.
- No requirement is dropped.
