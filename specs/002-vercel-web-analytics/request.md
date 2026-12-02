# Request

This web page will be deployed on vercel, so i need to apply vercel analytics in it 
Here is the vercel guiding page 
https://vercel.com/docs/analytics/quickstart#enable-web-analytics-in-vercel

# Clarifications

## Round 1: Analyst

**Q1:** Should feature 002 include the previously documented analytics consent banner, or should it preserve the current visitor experience and keep production analytics off until the OUEIN policy owner separately resolves that requirement?

**A1:** The analytics will be applied on the marketing page only, for now

## Round 2: Analyst

**Q1:** Should feature 002 include the previously documented analytics consent banner, or should it preserve the current visitor experience and keep production analytics off until the OUEIN policy owner separately resolves that requirement?

**A1:** Apply the analytics, no concent needed

## Round 3: Architect

**Q1:** Can you provide non-secret Vercel documentation or supported configuration establishing a delivery path that omits sensitive referrer data and credentials before transmission?

**A1:** okay we can add a very small consent banner

## Development-only follow-up

The project has not been created yes
I need so far to do the developement step, then I will continue on versel portal

## Repository integration correction

No I need to apply the vercel

The user supplied the [Vercel Web Analytics quickstart for Next.js App Router](https://vercel.com/docs/analytics/quickstart#enable-web-analytics-in-vercel) as the implementation reference. The earlier homepage-only, small consent banner, and user-owned portal setup decisions remain in this request.

## Round 4: Architect

**Q1:** May we count only homepage visits where the visitor opts in on that visit and their browser can safely isolate analytics? This means asking again after refresh or return to `/`, and showing no analytics prompt or collecting anything in unsupported browsers, including Safari on iPhone and Firefox. The site, pilot form, and operations would work as before.

**A1:** false

## Standard Vercel request handling

We don't have to keed the staff session cookies and sensitive referrer URLs out of its requests

## Local Node toolchain correction

checnge the approved plan to the running node

## Round 5: Architect

**Q1:** **Fonts:** The [unchanged layout](../../src/app/layout.tsx#L30) requests a Google Fonts stylesheet and declares two external preconnects. The stylesheet attempt must fail under the proposed rule, even when analytics is off. The [focused config](../../tests/e2e/analytics/playwright.config.ts#L93) currently returns empty CSS; that is not acceptable under the correction. May the harness explicitly record the exact font requests and fulfill them with verified offline assets, or must the strict rule remain? **Recommend the explicit offline exception** to preserve the unchanged baseline and intended-font comparisons. Keeping the strict rule would require a separately approved baseline change.

**A1:** Fonts: YES. Record the exact Google Fonts requests and fulfill them
with verified offline assets. Any other non-localhost request fails.

**Q2:** **Native SDK proof:** [T006](./tasks.md#L252) requires observing a real `/_vercel/insights/script.js` attempt, and T009 repeats that proof in the optimized build. May those named positive cases record and abort the expected local bootstrap without failing on that attempt? **Recommend yes**, while retaining failure on unexpected requests and requiring default-off and ineligible cases to initiate **zero** analytics requests independently of interception. No analytics request would be forwarded.

**A2:** Native SDK proof: YES. In the named positive cases, record the
/_vercel/insights/script.js attempt and abort it; never forward it.
Default-off and ineligible cases must initiate zero analytics requests.

**Q3:** **Runner and later gates:** Can the runner owner provide a credential-free checkout with verified browser **and** server egress denial, without Windows Firewall rules, while retaining [T007's pinned comparison](./tasks.md#L283) and [T009's fresh build and device lanes](./tasks.md#L344)? **Recommend that boundary over server reuse.** The [recorded HTTP 200](./execution-log.md#L715) came from a dotenv-loaded run, and the [root Playwright config](../../playwright.config.ts#L67) invokes DB hooks and starts the prototype. HTTP routing is not an egress boundary for DNS, preconnects, server traffic, service workers, or WebSockets. The exact Node `v26.13.1` and `npm.cmd` `11.20.0` toolchain remains required.

**A3:** Runner egress: NO OS-level egress denial and no Windows Firewall rules.
The approved boundary is test-level isolation:

- a dedicated Playwright config for analytics tests, with no DB
	globalSetup/teardown and no prototype server
- next dev started with non-secret placeholder env only, no dotenv
- context.route aborts every non-localhost request except the
	recorded offline font fulfilments; the test fails on any attempt
- serviceWorkers: 'block'; fail on any non-localhost WebSocket
- record DNS/preconnect resolution as an accepted limitation,
	since analytics data is sent only from the browser

Apply the same boundary to the later tasks that currently require
runner egress denial (tasks.md lines ~283 and ~344), so no task
needs firewall rules. Keep the exact Node and npm versions.
