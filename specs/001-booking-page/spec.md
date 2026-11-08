# Feature Specification: Clinic Consultancy Booking Page

**Feature Branch**: `001-booking-page`  
**Created**: 2026-11-07  
**Status**: Ready  
**Input**: User description: "Build a booking page for clinics."

## Readiness

| # | Element | Status | Evidence / Note |
|---|---|---|---|
| 1 | Problem: what is painful today, and for whom | Assumption | [ASSUMPTION] Current consultancy booking is insufficiently captured in a structured channel, causing manual handling and missed/unclear requests. |
| 2 | Users: who uses it, who decides or pays | Clear | "clinic staff" is primary user; "Dential click owner" is decision maker. |
| 3 | Goal: the single outcome to achieve | Clear | "Enable booking for a consultancy session." |
| 4 | Success measure: observable or measurable result | Assumption | Original target numbers were not provided; proceeding with proposed launch targets from Round 4. |
| 5 | Scope: what this version must include | Clear | Include booking data capture items confirmed in clarifications. |
| 6 | Out of scope: what it must not do | Clear | Round 2 includes explicit out-of-scope list, marked "Approved". |
| 7 | Constraints: deadline, budget, languages, platforms, existing assets | Clear | Launch language scope is English only for v1; no explicit deadline or budget constraint provided. |
| 8 | Data and risk: personal, payment, or sensitive data; public exposure | Assumption | "No sensetive data" provided; proceeding with basic contact-data-only classification and consent text assumption from Round 4. |
| 9 | Dependencies: other systems, people, or decisions | Assumption | Proceeding with Round 4 assumption that v1 includes manual export to CSV/XLSX by staff. |
| 10 | Open decisions that could change the requirements | Clear | Valid booking is defined as a submission that passes server-side validation, passes anti-spam checks, and is successfully persisted. |

## Problem

Clinic staff need a reliable way to capture consultancy booking requests in structured records. Current intake is assumed to be inconsistent or manual, which limits tracking and operational follow-up.

## Target User

- Primary user: clinic staff who submit booking information.
- Business owner / decision maker: Dental click owner.
- Beneficiary: clinic operations team that needs complete booking records and usable exports.

## Goal

Enable clinic staff to submit consultancy booking requests through a dedicated page so requests are consistently recorded and available for spreadsheet extraction.

## Success Measure

- Booking requests are captured as valid booking records.
- Records can be extracted into spreadsheet format for clinic use.
- Launch KPI targets are defined in Success Criteria (using Round 4 proceed-with-gaps assumptions).

## User Stories

1. **As clinic staff, I want to submit consultancy booking details in one form, so that each request is captured consistently.**
2. **As clinic staff, I want to receive confirmation after submission, so that I know the booking request was accepted.**
3. **As clinic staff, I want booking records to be exportable to spreadsheet format, so that I can report and process requests offline.**

## Acceptance Criteria

1. **Given** clinic staff open the booking page, **when** required booking fields are completed and submitted, **then** one valid booking record is stored only if it passes server-side validation, passes anti-spam checks, and is successfully persisted.
2. **Given** clinic staff submit the form with missing required fields, **when** validation runs, **then** submission is blocked and clear correction guidance is shown.
3. **Given** a submission succeeds, **when** processing completes, **then** a confirmation message is shown to the submitter.
4. **Given** contact details are entered in invalid format, **when** form validation runs, **then** invalid values are rejected until corrected.
5. **Given** anti-spam checks detect non-human or abusive behavior, **when** submission is attempted, **then** the request is blocked and not recorded as a valid booking.
6. **Given** booking records exist, **when** clinic staff trigger export, **then** records are available in CSV/XLSX-compatible format with row-level data completeness preserved for valid records.
7. **Given** records are exported in v1, **when** export completes, **then** at least 95% of valid bookings appear in export rows without manual correction (assumption target).
8. **Given** clinic staff use the booking experience at launch, **when** viewing booking-page content and form labels, **then** content is provided in English only.
9. **Given** the booking form displays consent information, **when** users review submission terms, **then** only generic consent text is required and no additional clinic-specific privacy notice is shown.

## Edge Cases

- Empty submission attempt (all required fields missing).
- Duplicate submission attempt within a short interval.
- Invalid preferred date/time format or date/time in the past.
- Very long input values in free-text fields.
- Submission interrupted by network error after user input.
- Export attempt when there are zero booking records.
- High-volume submission window (many staff submissions close together).
- Mobile viewport form completion and validation visibility.
- Keyboard-only navigation and screen-reader compatibility for form controls and errors.

## Requirements

### Functional Requirements

- **FR-001**: The system MUST provide a dedicated booking page for consultancy session requests.
- **FR-002**: The system MUST capture booking fields including appointment type, preferred date/time, patient contact information, and clinic branch selection.
- **FR-003**: The system MUST validate required fields before accepting submission.
- **FR-004**: The system MUST enforce server-side anti-spam validation before creating a valid booking record.
- **FR-005**: The system MUST show a clear confirmation message after successful submission.
- **FR-006**: The system MUST persist each valid submission as a booking record retrievable for reporting/export.
- **FR-007**: The system MUST support staff-initiated export of booking records into spreadsheet-compatible output (CSV/XLSX in v1 assumption).
- **FR-008**: The system MUST include explicit consent acknowledgement before submission.
- **FR-009**: The system MUST retain booking records for the assumed v1 retention period unless superseded by policy.
- **FR-010**: The system MUST classify a submission as a valid booking only when it passes server-side validation, passes anti-spam checks, and is successfully persisted.
- **FR-011**: The system MUST provide booking-page content and form labels in English only for v1 launch.
- **FR-012**: The system MUST use generic consent text only and MUST NOT require additional clinic-specific privacy notice text in v1.

### Key Entities

- **Booking Request**: A consultancy request containing appointment type, preferred date/time, contact details, clinic branch, consent flag, submission timestamp, and validation status.
- **Export Record**: A row representation of a valid booking request included in CSV/XLSX output.

## Data and Risk

- Data collected: contact and booking preference data required to process consultancy requests.
- Data sensitivity: declared as non-sensitive by requester; no medical history is included in scope.
- Public exposure risk: booking form is publicly reachable; validation and anti-spam are required to reduce abuse and low-quality submissions.
- Privacy handling: generic consent text is required; no additional clinic-specific privacy notice is required in v1.
- Retention baseline: include consent acknowledgement and a 12-month retention baseline pending policy confirmation.

## Out of Scope

- Online payment.
- Account creation.
- Calendar synchronization.
- Admin scheduling dashboard.
- Collection of medical history or sensitive health records.

## Success Criteria

1. **SC-001**: At least 20 valid booking submissions are captured per week within the first launch period. **[ASSUMPTION]**
2. **SC-002**: At least 95% of valid booking submissions are exported to spreadsheet rows without manual correction. **[ASSUMPTION]**
3. **SC-003**: 100% of successful submissions display immediate confirmation to the submitting staff member.
4. **SC-004**: 100% of accepted booking records include all required booking fields.

## Assumptions and Open Questions

- [ASSUMPTION] v1 launch target is 20 valid bookings per week.
- [ASSUMPTION] v1 export quality target is 95% row correctness without manual correction.
- [ASSUMPTION] Only basic personal contact data is collected; no medical history is collected.
- [ASSUMPTION] Consent acknowledgement is mandatory before submission.
- [ASSUMPTION] Booking records are retained for 12 months.
- [ASSUMPTION] Export is manual and initiated by clinic staff in v1.
- [ASSUMPTION] No explicit deadline or budget constraint has been provided.
