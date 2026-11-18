# ADR-002: PostgreSQL and Prisma for Pilot-Application Persistence

- **Status**: Proposed
- **Feature**: `001-ouein-marketing-website`
- **Date**: 2026-11-11

## Context

The feature requires durable application storage (FR-005), authorized retrieval (FR-009/FR-010), and CSV/XLSX export parity (FR-011/FR-012).  
The repository already contains initial Prisma/compose scripting, but contributor onboarding safety and production-control requirements were corrected upstream: no manual `DATABASE_URL` onboarding, no manual Prisma contributor workflow, and stronger production safeguards.

## Decision

Use PostgreSQL as the system-of-record database for pilot applications and export audit events, with Prisma ORM + Prisma migrations as the data access and schema management layer.

Environment strategy for this persistence decision:

1. Local development uses PostgreSQL automated through in-repo Docker Compose.
2. Automated testing uses isolated disposable PostgreSQL instances per run.
3. Production uses managed PostgreSQL (current target: Azure Database for PostgreSQL).
4. Local/test `DATABASE_URL` handling is automation-owned; contributor onboarding does not require manual DB URL creation or editing.
5. Prisma commands (generate/migrate/connectivity checks) are executed through approved setup/test/deploy scripts, not manual contributor CLI steps.
6. Migrations are Prisma-managed and versioned in-repo, with production migration execution only through approved deployment steps.
7. Production `DATABASE_URL` exists only in protected deployment configuration (never in git).
8. Local/test automation includes default guards against production-target hosts and `APP_ENV=production`.
9. Production backup/recovery capability, encrypted connectivity, access logging, and least-privilege credentials are required platform controls.
10. Creation or modification of paid/consequential production database resources requires explicit human authorization and execution.

Data ownership in this repository:

- `PilotApplication` records (durable intake outcome).
- `ExportEvent` records (audit metadata for successful exports).
- `OpsUser` identity/role records used by operations authorization.

## Alternatives and Trade-offs

1. **SQLite/file-based persistence**
   - Pros: low local setup complexity.
   - Cons: unsuitable operational durability/concurrency posture for multi-user internal retrieval/export.
2. **Managed spreadsheet/airtable as primary store**
   - Pros: quick visibility.
   - Cons: weaker schema control, weaker transactional guarantees, and less reliable API boundary behavior.
3. **Raw SQL without ORM/migrations**
   - Pros: fewer dependencies.
   - Cons: slower iteration, higher schema drift risk, weaker type-safety across application code.

## Consequences

- Human provisioning is required for managed PostgreSQL environments, credentials, and backup/recovery settings.
- Prisma schema and migration history become required artifacts.
- Retrieval and export queries are built against one canonical database model.
- Local/test workflows gain deterministic setup at the cost of Docker/container prerequisites.
- Setup/test scripts must implement and enforce production-safety guards before migrations or resets run.

## Operational and Testing Impact

- Operations: production database URL and credentials are managed through protected deployment secrets only; production provisioning/changes are human-authorized.
- Testing: persistence and retrieval/export parity require integration tests against isolated disposable PostgreSQL with migration application in test setup.
- Deployment: migration application must be part of controlled release flow before application traffic cutover, with explicit human authorization.

## Source of Decision

- `specs/001-ouein-marketing-website/spec.md` FR-005, FR-009, FR-010, FR-011, FR-012.
- `specs/001-ouein-marketing-website/request.md` Round 4 + upstream correction directives.
- Constitution requirements on significant architecture decisions and security boundaries.
- Architect baseline inspection: persistence foundation exists but required safety/provisioning controls needed explicit closure.

## Assumptions Requiring Confirmation

- Human will provision managed PostgreSQL for production (current target Azure Database for PostgreSQL) and approve paid/consequential resource changes.
- Human/platform operations will own backup policy and restore-drill execution cadence.
- Data retention/deletion policy details may be added without changing this persistence architecture.
