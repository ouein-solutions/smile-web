# ADR-004: Operations Access Control Boundary for Retrieval, Filter, and Export

- **Status**: Proposed
- **Feature**: `001-ouein-marketing-website`
- **Date**: 2026-11-08

## Context

Submitted application records must be accessible only to authorized OUEIN operations users (FR-008) and must support retrieval/filter/export workflows (FR-009..FR-012).  
Access control must cover UI and API boundaries to prevent data leakage.

## Decision

Establish a protected operations boundary:

1. `/ops/*` UI routes and `/api/ops/*` API routes require valid Auth.js session authentication.
2. Server-side authorization requires role membership of `ops_reader` or `ops_admin` before retrieval, filtering, or export execution.
3. All retrieval/filter/export logic executes server-side after authorization; no direct client data access to protected records.
4. CSV/XLSX export uses the same validated filter contract as retrieval and logs successful export metadata to `ExportEvent`.
5. Unauthorized requests return non-data responses and never expose application records.

## Alternatives and Trade-offs

1. **Public or weakly protected ops endpoints**
   - Pros: simpler implementation.
   - Cons: violates FR-008 and security posture.
2. **Shared static password without user roles**
   - Pros: minimal setup.
   - Cons: poor accountability/least-privilege and limited revocation control.
3. **Separate admin application repository**
   - Pros: stronger isolation.
   - Cons: exceeds approved scope and delays required business outcome.

## Consequences

- Operations retrieval/export becomes dependent on session and role management.
- User-management policy ownership remains human-owned even though enforcement is in-repo.
- Authorization and audit behavior become core acceptance criteria for release.

## Operational and Testing Impact

- Operations: human-managed authorized user list/credential lifecycle is required.
- Testing: include unauthorized access denial, authorized retrieval success, filtered export parity, and export audit-event verification.

## Source of Decision

- `specs/001-ouein-marketing-website/spec.md` FR-008..FR-012 and acceptance criteria.
- Constitution security requirements.
- Architect rejection feedback requiring explicit operations access control boundary.

## Assumptions Requiring Confirmation

- Human confirms initial role mapping and user provisioning process.
- Auth.js-compatible secret/session configuration is available in deployment environments.
