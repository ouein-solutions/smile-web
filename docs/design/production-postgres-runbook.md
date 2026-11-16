# Production Managed PostgreSQL Runbook (T005)

## Purpose

Document the production database handoff boundary for this feature:

- developer-owned: application code + migration artifacts
- human/platform-owned: managed service provisioning, secrets, approvals,
  backup policy, and restore drills

This runbook is provider-neutral, with the current feature target noted as
**Azure Database for PostgreSQL**.

## Ownership Boundary

| Area | Owner | Notes |
|---|---|---|
| Prisma schema + migration files in repo | Developer | Versioned with application code. |
| Managed PostgreSQL instance lifecycle (create/resize/network/delete) | Human/Platform Ops | Paid/consequential changes require explicit human authorization. |
| Production credentials/secrets (`DATABASE_URL`, auth/session secrets) | Human/Platform Ops | Provisioned outside repository; never committed. |
| Production migration execution approval window | Human release owner | Run only in approved release/change window. |
| Backup schedule, retention, and restore testing | Human/Platform Ops | Must exist before go-live and remain active. |

## Managed Production Flow (Provider-Neutral)

1. **Provision managed PostgreSQL (human-owned)**
   - Create/confirm production managed PostgreSQL resource and connectivity.
   - Confirm HA/tier configuration and budget approval.
   - Feature-specific target currently: Azure Database for PostgreSQL.
2. **Provision secrets (human-owned)**
   - Set production secrets in approved platform secret manager.
   - Expose only non-secret variable names in repo documentation.
3. **Pre-migration safety checks (shared readiness, human-governed)**
   - Confirm latest approved application revision is selected.
   - Confirm maintenance/release window and rollback contacts.
   - Confirm a recent backup/restore point exists and retention policy is active.
   - Confirm migration impact review is complete (especially destructive changes).
4. **Execute migrations in controlled deployment flow**
   - Apply Prisma migrations using approved production command path.
   - Gate application traffic/startup on migration success.
   - If migration fails, stop release progression and use rollback/restore path.
5. **Post-migration verification**
   - Verify schema compatibility and core application health checks.
   - Record release evidence and operator signoff.

## Migration Handoff Checklist (Go/No-Go)

- [ ] Managed PostgreSQL resource exists and is human-approved.
- [ ] Production secrets are provisioned outside repo.
- [ ] Backup schedule + retention policy are configured and verified.
- [ ] Restore drill procedure is documented and owner assigned.
- [ ] Release window approved by human owner.
- [ ] Migration command and rollback contact path confirmed.

## Backup and Restore Expectations

- Backups are platform/human-operated, not application-automated in this repo.
- Production must have scheduled backups and defined retention.
- A restore drill must be executed before go-live and periodically thereafter.
- Restore drill evidence should capture:
  - restore objective and dataset/timepoint
  - restore completion result
  - validation that restored data is usable
  - owner/date/signoff

## Non-Goals / Explicit Exclusions

- No secrets, credentials, or connection strings in repository files.
- No delegated AI execution of paid resource provisioning.
- No automatic approval bypass for production migrations or restores.
