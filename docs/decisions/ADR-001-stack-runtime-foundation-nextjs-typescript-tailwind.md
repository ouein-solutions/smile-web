# ADR-001: Stack and Runtime Foundation for smile-web

- **Status**: Proposed
- **Feature**: `001-ouein-marketing-website`
- **Date**: 2026-11-08

## Context

The repository currently has no application manifest, lockfile, or framework configuration, while the feature requires a production marketing site plus intake and protected operations flows.  
AGENTS.md states the intended stack as Next.js, TypeScript, Tailwind CSS, and intended hosting on Vercel.

## Decision

Adopt a single Next.js application with TypeScript and Tailwind CSS as the runtime foundation for this repository, targeting Node.js 22 parity with CI and Vercel deployment.

Architecture shape:

- Static-first public marketing routes.
- Server routes only where required for intake and protected operations behavior.
- One repository, one web application boundary for this feature outcome.

## Alternatives and Trade-offs

1. **Raw React/Vite SPA**
   - Pros: lighter setup.
   - Cons: weaker built-in server-route and deployment alignment for required intake/ops routes; diverges from repository intended stack.
2. **Custom Node/Express backend + separate frontend**
   - Pros: strict separation.
   - Cons: unnecessary complexity and operational overhead for approved scope.

## Consequences

- Bootstrap must create manifest, lockfile, framework configs, and scripts before feature logic.
- Public content can remain static-first while still enabling required server-side boundaries.
- Developer implementation and verification commands become standardized around Next.js toolchain.

## Operational and Testing Impact

- Operations: deployable as a single Vercel project with environment-based configuration.
- Testing: lint, typecheck, Vitest, Playwright, and production build checks become required readiness gates.

## Source of Decision

- AGENTS.md intended stack and repository boundary guidance.
- `.specify/memory/constitution.md` principles (documentation-first, KISS/YAGNI, ADR requirement).
- `specs/001-ouein-marketing-website/spec.md` FR-001..FR-012 scope.

## Assumptions Requiring Confirmation

- Human accepts Node.js 22 as team baseline for local/dev parity with CI.
- Vercel remains approved deployment target for this repository.
