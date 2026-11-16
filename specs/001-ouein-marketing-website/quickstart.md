# Quickstart — Environment and Onboarding Contract (T001)

## Audience

Non-technical and technical contributors onboarding this feature.

## Prerequisites

- Node.js 22 installed
- Docker Desktop/Compose installed (for local PostgreSQL automation)
- Local environment file prepared from `.env.example` with real local values
  (do not commit secrets)

## One-command onboarding flow

Run from repository root:

1. `npm run setup`
2. `npm run dev`

Contract:

- `npm run setup` is the single setup command. Any required sub-steps
  (dependency restore, local DB startup, migrations) must run behind it.
- `npm run dev` is the single daily development startup command after setup.

## Environment contract summary

- Local uses `APP_ENV=local` and a local PostgreSQL `DATABASE_URL`.
- Automated tests must use isolated disposable `TEST_DATABASE_URL`.
- Production uses `APP_ENV=production` with managed PostgreSQL and
  human-owned secret provisioning.
- Variable names are documented in `.env.example` and
  `docs/design/ops-environment-contract.md`; secret values are never committed.

## Production managed PostgreSQL handoff (human-governed)

Reference: `docs/design/production-postgres-runbook.md`

- The production database is a managed PostgreSQL service (current target:
  Azure Database for PostgreSQL), provisioned and changed by human/platform
  operations only.
- Application contributors own migration artifacts (Prisma schema/migrations)
  in source control, but production migration execution is approved and run in
  a controlled human release window.
- Production secrets (`DATABASE_URL`, auth/session secrets) are provisioned via
  platform secret management outside this repository.
- Backup schedule/retention and restore drill ownership remain human/platform
  responsibilities and must be verified before production go-live.

## Prototype parity release gate (FR-016 / AC-019 / AC-020)

Reference artifacts:

- `docs/design/prototype-parity-matrix.md`
- `docs/design/prototype-deviations.md`

Release-gate procedure:

1. Confirm baseline parity matrix covers prototype `index.html`, `assets/*`, and
   `README.md` inputs.
2. Confirm each matrix item status is one of:
   - `MATCHED`
   - `APPROVED_DEVIATION`
   - `DEFERRED_BY_SPEC`
3. For every `APPROVED_DEVIATION`, verify an explicit human approval reference
   exists in the deviation register.
4. `DEFERRED_BY_SPEC` is a tracking-only state and is **not** release-ready by
   itself.
5. Before release-candidate approval, resolve each `DEFERRED_BY_SPEC` item to:
   - `MATCHED`, or
   - `APPROVED_DEVIATION` with an explicit human approval reference recorded in
     `docs/design/prototype-deviations.md`.
6. Treat any proposed/unregistered/unapproved deviation, or any unresolved
   `DEFERRED_BY_SPEC` item at release-candidate time, as release-blocking until
   disposition and documentation are complete.

### Non-bypassable pre-`AWAITING_MERGE` visual acceptance gate (FR-031 / AC-028 / AC-029)

- This gate is **non-bypassable** and applies before any workflow transition to
  `AWAITING_MERGE`.
- Readiness stays blocked unless both conditions are true:
  1. Every parity difference is closed as `MATCHED` or explicit
     `APPROVED_DEVIATION`.
  2. Human visual acceptance is captured with the exact phrase:
     `ACCEPT VISUAL 001-ouein-marketing-website`.
- The required readiness command enforces the exact phrase through
  `VISUAL_ACCEPTANCE_PHRASE`; any missing/mismatched value keeps release
  readiness blocked.

Current correction-cycle closure notes (T036, T038):

- `PM-016` and `PM-019` are resolved from `DEFERRED_BY_SPEC` to
  `APPROVED_DEVIATION` under `DEV-006` with explicit human approval references
  recorded in `docs/design/prototype-deviations.md`.
- `PM-021`, `PM-022`, and `PM-023` are resolved from `DEFERRED_BY_SPEC` to
  `APPROVED_DEVIATION` under `DEV-008` with explicit human approval reference
  evidence recorded in `docs/design/prototype-deviations.md`.
