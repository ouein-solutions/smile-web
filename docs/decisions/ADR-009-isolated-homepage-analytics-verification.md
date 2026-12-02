# ADR-009: Consent-gated first-party Vercel Web Analytics on the homepage

- **Status**: Proposed
- **Feature**: `002-vercel-web-analytics`
- **Date**: 2026-11-29
- **Dependency note**: New runtime dependency `@vercel/analytics`, exactly `2.0.1`, through its official `@vercel/analytics/next` export. Commit reproducible npm resolution/integrity after approval; re-review runtime and regression evidence on any upgrade.

## Context

The updated [request](../../specs/002-vercel-web-analytics/request.md) and [specification](../../specs/002-vercel-web-analytics/spec.md) require the real App Router SDK in the repository now and native homepage reporting only on a future authorized Vercel deployment. Standard browser/SDK metadata on the intended first-party path is permitted; app collection or forwarding of private data, auth changes and unrelated origins are not. Ordinary remembered choices, including on iPhone Safari and Firefox, are required. FR-021 requires all applicable refusal/invalidation safeguards and fail-closed behavior while failure is observable; it does not promise persistence when no witness can be saved and the active context is lost. This replaces the earlier substitute-only decision in this ADR.

## Decision

- Keep the SDK and its resource loads off by default and before verified opt-in. Use only a lazy, gated mount on the actual `/`, not the root layout. Require an explicit, exact-origin isolated or owner-authorized build target. Force production SDK mode to select the first-party bootstrap, validate the native default or documented managed v2 config before import, and refuse unsafe/unknown endpoint overrides. No new app API, proxy or separate transport.
- Remember the two explicit choices locally and offer compact review/change controls. Withdraw synchronously in memory, then verify refusal or invalidate the old grant by targeted removal/denial witness; use a tab witness for observable storage failures. No app cookie, identifier, or consent field in analytics or pilot requests.
- Make the initial SDK mount after the lazy load a gated synchronous commit on the locked framework: injection itself is not covered by `beforeSend`. Register one stable `beforeSend` per eligible generation; expired tokens never reopen, even when FIFO SDK command draining happens on a later eligible homepage. Reject non-pageviews and anything stale/off-route/unverified; allow at most one canonical view (`/`, absolute same-origin root event URL) per visit. Leave the SDK-owned head/queue alone on teardown. Fail closed for the narrow empty-effective-query-value case where v2's Next route computation could expose a query key in the route label; URL redaction alone cannot fix it. No navigation rewriting.
- Drive the delivered app in an isolated Playwright context, intercepting downstream of the real SDK. Observe the actual bootstrap and queued view, then verify the registered filter and intended view destination separately. No fake view receipt, bot bypass, real Vercel project or DB for source proof. Physical iPhone Safari is a separate required evidence lane from WebKit emulation, not an initial code prerequisite.

## Alternatives and trade-offs

| Alternative | Disposition |
|---|---|
| Quickstart layout mount; detect only `NODE_ENV` or portal setting | Simple but fetches or starts collection before the route/opt-in gate and is not authorized by the owner. |
| Fixed custom endpoints, proxy, credentialless context or changed auth/referrer policies | Not needed under FR-019; expands surface, may break normal browsers or the provider's managed v2 path, and changes scope. |
| Globally remove/reinitialize the SDK on withdrawal or reuse one latest-consent callback | Breaks the SDK lifecycle or admits stale queued work. Permanently revoked per-mount callbacks and a per-visit budget reject it without touching SDK internals. |
| Unsupported `route` override, strip all query variants, or rewrite URLs | Public Next integration does not expose a route-label override. Suppress only variants that can corrupt the label; preserve safe variants and visitor navigation. |
| Per-visit/restricted consent or test-only receiver | Rejected by the human; neither delivers normal consent plus real App Router source integration. |

## Consequences, evidence and ownership

- **Operational:** No provisioning in source delivery, no new database/migration/service, and no analytics impact on the existing site/pilot/ops. Owner verifies the platform's first-party route/config, privacy/disclosure requirements, chosen project and dashboard access before separate activation. Rollback is owner removal of the target and an off rebuild/redeploy, with provider intake disabled if needed to contain already-open clients.
- **Verification:** Exact pin and ordinary build proof, actual SDK import/queue/filter/destination evidence, no ineligible resource attempts, storage/lifecycle and browser checks, bounded reference comparison. An offline attempt is not transmission or reporting. Target script semantics, actual native intake and at least one attributable dashboard view still require separately authorized evidence. No deployment, human UI acceptance, or release claim is made here.
- **Sources and remaining prerequisites:** [Authoritative plan](../../specs/002-vercel-web-analytics/plan.md), [Vercel quickstart](https://vercel.com/docs/analytics/quickstart), [v2 dynamic configuration](https://vercel.com/docs/analytics/package#dynamic-configuration), [Resilient Intake](https://vercel.com/docs/analytics/privacy-policy#resilient-intake), [pinned SDK implementation](https://github.com/vercel/analytics/tree/v2.0.1/packages/web/src). Build-time config must match the documented first-party profile on the chosen project; incompatible configuration remains off. Planning approval, scoped visitor-facing acceptance, and live authorization are separate human decisions.
