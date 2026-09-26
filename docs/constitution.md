# Engineering Constitution — OUEIN

Binding for every contributor: human or AI.

## Stack
- No new dependency without a note in docs/decisions/
- Keep the site static where possible. No backend unless justified.

## Code
- Functions under 50 lines. Files under 400.
- No hardcoded text that changes often — keep copy in one place.
- No `any` in TypeScript. No disabled lint rules without a reason comment.
- Images optimized before commit. No files over 500 KB.

## Content rules (marketing specific)
- No medical claims we cannot support.
- No patient photos without written consent on file.
- Arabic and English copy must stay in sync.

## Security — never violate, not even to fix an error
- Never commit secrets, API keys, or .env files.
- Never disable validation, auth, or security checks to make something work.
- Contact form submissions must be validated server-side.

## Branches
- main      = production. Live for clinics. Never commit directly.
- staging   = testing. Merge target for all features.
- feat/*    = short-lived. Delete after merge.

## Flow
    feat/* â†’ PR â†’ staging â†’ test â†’ PR â†’ main â†’ live

## Git rules (honor system until we upgrade to the paid plan)
- Never push directly to main or staging.
- Every change goes through a Pull Request.
- Test on the staging preview URL before promoting to main.
- If checks are red, do not merge.
- Delete feature branches after merge.

## Branch naming
    feat/12-hero-section
    fix/15-mobile-nav
    chore/18-bump-next
    docs/20-readme

## Commit format
    <type>(<scope>): <summary> (#<issue>)

    feat(hero): add clinic testimonial section (#12)
    fix(nav): mobile menu not closing (#15)
    chore(deps): bump next to 15.1 (#18)

Types: feat, fix, chore, docs, style, refactor, test

## Definition of Done
- [ ] Builds without errors
- [ ] Lint clean
- [ ] Looks correct on mobile and desktop
- [ ] Copy proofread (EN + AR)
- [ ] PR reviewed by a human