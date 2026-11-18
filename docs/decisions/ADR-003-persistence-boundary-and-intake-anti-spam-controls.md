# ADR-003: Persistence Boundary and Intake Anti-Spam Controls

- **Status**: Proposed
- **Feature**: `001-ouein-marketing-website`
- **Date**: 2026-11-08

## Context

The intake endpoint must create durable records for valid submissions (FR-005) while rejecting invalid/non-scope inputs (FR-004, FR-007) and providing safe retry behavior on failure (FR-006).  
Without a clear intake boundary, spam and out-of-scope payloads can pollute storage and degrade operations data quality.

## Decision

Define a strict persistence boundary at `POST /api/pilot-applications`:

1. Persist only explicitly whitelisted clinic/business-contact fields defined by strict Zod schemas.
2. Reject unknown/unapproved fields and reject all file uploads.
3. Enforce patient-data exclusion contract in schema and validation messaging.
4. Apply anti-spam controls before durable write:
   - hidden honeypot field must remain empty;
   - minimum form-completion-time threshold;
   - rolling rate limits by IP and normalized email identity;
   - duplicate-submission suppression window by normalized clinic/email identity.
5. Return success only after durable write completes.

## Alternatives and Trade-offs

1. **No anti-spam controls in v1**
   - Pros: simplest initial implementation.
   - Cons: unacceptable abuse/data-quality risk at intake boundary.
2. **Third-party CAPTCHA service**
   - Pros: stronger bot defense.
   - Cons: extra dependency, UX friction, and operational setup overhead not required for approved pilot scope.
3. **Store everything then clean later**
   - Pros: minimal upfront validation.
   - Cons: violates data-boundary discipline and creates operational cleanup burden.

## Consequences

- Intake failures can increase for abusive/automated requests; this is intentional.
- Server-side validation and anti-spam checks become part of business-critical flow.
- Persistence layer receives cleaner, in-scope business records.

## Operational and Testing Impact

- Operations: documented retry messaging and rejection reasons are needed for support clarity.
- Testing: unit/integration coverage must include honeypot rejection, timing threshold, rate-limit behavior, duplicate suppression, and success-after-durable-write semantics.

## Source of Decision

- `specs/001-ouein-marketing-website/spec.md` FR-004, FR-005, FR-006, FR-007 and related acceptance criteria.
- Constitution security requirements and persistence-ignorance architecture principles.
- Architect rejection feedback requiring explicit persistence boundary and anti-spam design.

## Assumptions Requiring Confirmation

- Human accepts non-CAPTCHA anti-spam posture for initial release.
- Exact threshold values (timing/rate window) can be tuned without changing boundary architecture.
