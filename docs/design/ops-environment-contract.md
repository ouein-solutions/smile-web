# Ops Environment Contract (T001)

## Purpose

Define the non-secret environment-variable contract and onboarding expectations
for pilot-application persistence, protected operations access, and exports.

## One-command onboarding contract

After local environment values are prepared from `.env.example`:

1. Setup command: `npm run setup`
2. Development command: `npm run dev`

`npm run setup` is the single onboarding entrypoint. Internal sub-steps (DB
startup, migrations, dependency restore) must be automated behind that command.

## Environment expectations by stage

| Stage | Purpose | Data isolation expectation |
|---|---|---|
| `local` | developer iteration | local DB only, never shared with test/prod |
| `test` | automated validation | disposable isolated DB per run |
| `production` | live operations | managed PostgreSQL with human-controlled provisioning |

## Variable contract (non-secret names only)

| Variable | Required in | Secret | Description |
|---|---|---|---|
| `APP_ENV` | local/test/production | No | Environment selector (`local`, `test`, `production`). |
| `NODE_ENV` | local/test/production | No | Runtime mode (`development`, `test`, `production`). |
| `DATABASE_URL` | local/test/production | Yes | Main PostgreSQL connection string. |
| `DIRECT_URL` | local/test/production | Yes | Optional direct PostgreSQL connection string used by Prisma CLI migrate/validate; falls back to `DATABASE_URL` when omitted. |
| `TEST_DATABASE_URL` | test | Yes | Isolated disposable PostgreSQL connection string for tests. |
| `AUTH_SECRET` | local/test/production | Yes | Auth.js signing/encryption secret. |
| `SESSION_SECRET` | local/test/production | Yes | Session secret used by protected `/ops` access boundary. |
| `OPS_ALLOWED_EMAILS` | local/test/production | No | Comma-separated allow-list for operations access bootstrap policy. |
| `EXPORT_TIMEZONE` | local/test/production | No | Timezone used in export metadata timestamps (default `UTC`). |

## Secret and ownership rules

- This repository stores variable names only, never real secret values.
- Secret provisioning/rotation is human-owned for test and production.
- Paid or consequential resource changes (for example managed PostgreSQL
  provisioning or backup tier changes) require explicit human authorization.
