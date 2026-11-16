# ADR-005: Environment and Onboarding Safety Contract for Infrastructure-Dependent Features

- **Status**: Proposed
- **Feature**: `001-ouein-marketing-website`
- **Date**: 2026-11-11

## Context

This feature depends on infrastructure (database + secrets).  
Upstream correction requires contributor UX to be non-technical (one setup command, one development command), with no manual `DATABASE_URL` creation and no manual Prisma contributor workflow.  
The correction also requires explicit production controls: protected production secrets, controlled migrations, backup/recovery, encrypted connectivity, logging, least-privilege, and explicit human authorization for production resource creation.

## Decision

Adopt a reusable environment/onboarding safety contract for infrastructure-dependent features:

1. Contributors perform onboarding with one setup command and one development command only.
2. Local infrastructure setup and local/test DB connection values are automation-owned, not manually entered by contributors.
3. Local/test automation enforces default protection against production targets (`APP_ENV=production` or non-local/non-disposable DB hosts).
4. Test automation must use isolated disposable DB instances with automated provision/migrate/verify/teardown.
5. Migrations are versioned in-repo and orchestrated by approved commands; production migration runs are deployment-controlled and human-authorized.
6. Production database secrets stay only in protected deployment configuration and never in git.
7. Production operations require backup/recovery capability, encrypted connectivity, access logging, and least-privilege DB credentials.
8. Production resource creation or consequential changes remain human-owned and require explicit authorization.

Feature-specific provider note: current managed PostgreSQL target is Azure Database for PostgreSQL.

## Alternatives and Trade-offs

1. **Manual per-developer environment setup**
   - Pros: lower up-front scripting effort.
   - Cons: inconsistent onboarding, secret handling mistakes, and higher production-risk exposure.
2. **Allow direct manual Prisma usage as normal workflow**
   - Pros: simpler early implementation.
   - Cons: undermines non-technical onboarding contract and weakens repeatability.
3. **Separate local/prod safety controls left to contributor discipline**
   - Pros: fewer automation constraints.
   - Cons: unacceptable risk of accidental production-impacting commands.

## Consequences

- Setup and test scripts become architecture-critical components and must be maintained as part of feature quality gates.
- Planner must schedule environment safety prerequisites before persistence feature tasks.
- Production operations remain intentionally gated by human authorization and platform controls.

## Operational and Testing Impact

- Operations: secret lifecycle, migration approval, backup/restore, connectivity encryption, logging, and least-privilege governance are explicit platform responsibilities.
- Testing: automated verification must prove setup command success, migration/connection verification, disposable test DB isolation, and production-guard behavior.
- Deployment: production migration steps and production resource changes require explicit approval checkpoints.

## Source of Decision

- `specs/001-ouein-marketing-website/request.md` Round 4 correction and upstream feature-correction directives.
- `specs/001-ouein-marketing-website/spec.md` FR-005, FR-008, FR-009, FR-010, FR-011, FR-012.
- Constitution requirements for significant architecture decisions and security posture.

## Assumptions Requiring Confirmation

- Human/platform owners will maintain approved deployment mechanisms that support explicit migration authorization and secret protection.
- Organization logging/backup retention policy details may be finalized without changing this architecture contract.
