\# Engineering Constitution — OUEIN



Binding for every contributor: human or AI.



\## Stack

\- No new dependency without a note in docs/decisions/

\- Keep the site static where possible. No backend unless justified.



\## Code

\- Functions under 50 lines. Files under 400.

\- No hardcoded text that changes often — keep copy in one place.

\- No `any` in TypeScript. No disabled lint rules without a reason comment.

\- Images optimized before commit. No files over 500 KB.



\## Content rules (marketing specific)

\- No medical claims we cannot support.

\- No patient photos without written consent on file.

\- Arabic and English copy must stay in sync.



\## Security — never violate, not even to fix an error

\- Never commit secrets, API keys, or .env files.

\- Never disable validation, auth, or security checks to make something work.

\- Contact form submissions must be validated server-side.



\## Git rules (honor system until we upgrade to the paid plan)

\- Never push directly to main. Ever.

\- Every change goes through a Pull Request.

\- The other person reviews before merge.

\- If checks are red, do not merge.



\## Commit format

&#x20;   <type>(<scope>): <summary> (#<issue>)



&#x20;   feat(hero): add clinic testimonial section (#12)

&#x20;   fix(nav): mobile menu not closing (#15)

&#x20;   chore(deps): bump next to 15.1 (#18)



Types: feat, fix, chore, docs, style, refactor, test



\## Branch naming

&#x20;   feat/12-hero-testimonials

&#x20;   fix/15-mobile-nav



\## Definition of Done

\- \[ ] Builds without errors

\- \[ ] Lint clean

\- \[ ] Looks correct on mobile and desktop

\- \[ ] Copy proofread (EN + AR)

\- \[ ] PR reviewed by a human

