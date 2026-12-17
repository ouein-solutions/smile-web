# Feature 004: Delivery Plan

Status: Draft. Route: direct GitHub Copilot Agent only under adopted, unexpired `EX-004 v1.0`. See the [exception text](../../docs/design/marketing-evidence-and-pilot-intake-proposal.md#proposed-exception-ex-004-v10), [specification](spec.md), and [tasks](tasks.md).

## Authorization

The product baseline is `844e764`. Confirm the adopted exception, the maintainer's authorization for `feat/004-marketing-evidence-intake`, and exact approval of all three artifact hashes before implementation. Use the current worktree only. Record approval with the existing chat recorder and validate it before work or resumption. No orchestration, runtime state, production access, or autonomous commit, push, merge, or deployment.

## Implementation Boundaries

- **Homepage:** Compose a small Evidence section after Value Gap in the existing Next.js/TypeScript/Tailwind composition. Keep copy and chart data together, use CSS and semantic HTML for the labels and bars, and reuse the disclosure and focus styling. Compare against just the supplied HTML evidence section and the existing project prototype elsewhere. Do not add a charting dependency or require the external file at runtime or in CI.
- **Intake:** Extend the existing shared Zod contract and field issue mapping used by the form and API. Accept `city`, `state`, and optional `phone`, not the legacy `location` key. City uses the existing place-name normalization and 2-120 character bounds. State is selected by full name, normalized to the uppercase postal code, and validated against the allowed US destinations. Reuse the text input with `address-level2` and `tel` autocomplete; distinguish absent phone from invalid phone, accept common +1 and domestic formatting, and normalize to E.164. Validate number plausibility, not reachability. If US numbering metadata is needed and not already available, document the choice and dependency in the ADR before pinning it. Preserve all other rules and coordinate the new frontend/API contract; there is no silent fallback to the old request.
- **Data and Ops:** Add nullable `practiceCity`, `state`, and `contactPhone` with one additive Prisma migration and no backfill. The existing `phone` column continues to store consult volume. Preserve every old `city` value. For new rows store the structured values separately and retain derived `City, ST` in legacy `city` for Location and existing search. Add optional values to authorized retrieval and display only when present. Append `city`, `state`, and `contactPhone` to CSV only, using a spreadsheet-safe display value for the phone that preserves all digits. Keep the existing XLSX schema, retrieval/export guards, search, ordering, and metadata. No public contact data, new telemetry, or log fields.
- **Docs and reference:** Update the privacy notice and validation decision record for this version. Record the two adopted deviations in the existing parity records with the human adoption reference and desktop/mobile evidence. Preserve the original prototype and baseline verification for all unchanged sections and interactions. Do not mark visual acceptance before the human decision.

## Verification

Use the existing [check runner](../../scripts/run-check.ps1) with the task IDs below. Run the repository's required sanity, lint/static/security, type checking, unit, integration, E2E, visual/accessibility, and build gates in fail-fast order. The existing required CI checks also apply. Keep append-only evidence with synthetic data only. Test migration by inserting synthetic rows after the initial migration and before applying the additive one, then verify preservation in the database, authorized Ops and CSV. Do not point setup, tests, or migrations at production. Match evidence to the evaluated revision and report any required check that cannot run as a blocker.

Compare desktop `1366 x 768` and mobile `390 x 844` screenshots, including the sources open and the form in error/success states. Check keyboard, labels, focus, contrast and wrapping. Use the existing parity and visual-readiness commands and thresholds for unaffected surfaces; isolate only the two approved deviations and verify them against their approved behavior. Obtain the fresh `ACCEPT VISUAL 001-ouein-marketing-website` decision required by the existing readiness gate after showing Feature 004 evidence. Do not treat a prior acceptance as clearance for Feature 004.

| Quality attribute | Release target |
| --- | --- |
| Scalability | Static evidence section makes zero extra API or DB requests; accepted intake still makes one application write with the existing anti-spam checks. |
| Reliability | Invalid and rejected requests write zero rows; retry retains all input; sampled synthetic legacy rows retain their original location and volume after migration. |
| Maintainability | One shared client/server field contract, one additive migration, and no new charting library or workflow mechanism. |
| Security | Zero new fields in public responses or analytics; retrieval/export auth checks and strict validation pass; no production DB contact or real contact data in evidence. |