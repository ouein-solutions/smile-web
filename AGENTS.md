# smile-web

Marketing website for OUEIN Smile Visualisation.

## Audience

- Dental clinics
- Clinic owners
- Decision makers

## Purpose and Boundaries

Explain the product, demonstrate value, and generate qualified enquiries or
pilot applications as defined by the current feature specification.

This repository contains the marketing website.

The actual product application belongs in a separate repository.

Supporting marketing capabilities, such as application submission and delivery,
must have explicitly defined scope and ownership.

Do not assume that a custom operations application, database, authentication
system, or reporting platform is automatically required.

If a requested capability conflicts with repository boundaries:

Stop and resolve the ownership decision through the shared workflow.

---

## Intended Stack

- Next.js
- TypeScript
- Tailwind CSS

Intended hosting:

- Vercel

These declarations describe the intended stack.

They do not prove that dependencies, configuration, infrastructure, or external
accounts already exist.

Inspect the actual repository before planning or implementation.

---

## Local Development

Use the package manager and exact commands defined by the current approved
plan and repository manifest.

For an established npm project, typical commands are:

```text
npm install
npm run dev
```

Do not run commands blindly when the manifest or required configuration is
missing.

If project foundations do not exist, implement them through an approved
bootstrap task before dependent feature work.

Preserve existing work when scaffolding.

---

## Verification

Run the applicable checks defined by the approved task, architecture, and
repository configuration.

The established pre-push baseline includes:

```text
npm run lint
npm run build
```

Type checking, automated tests, integration checks, and browser verification
must be included when required by the approved verification strategy.

Inspect exact script names rather than guessing them.

A missing or failed required check prevents successful implementation handoff.

Do not disable checks or introduce no-op scripts to manufacture success.

---

## Repository Structure

- src/: application code
- tests/: automated tests
- specs/NNN-feature-name/: authoritative feature artifacts
- docs/decisions/: architecture decision records
- docs/design/: design references and supporting documentation

Existing material under docs/spec/ and docs/plan/ may provide historical or
supporting context.

Do not maintain competing authoritative copies of feature requirements,
architecture, or task plans.

---

## Shared AI Workflow

This repository follows specification-first development.

The shared workflow contract is:

.ai/workflow/orchestrator.md

Shared specialist contracts are under:

.ai/roles/

The Orchestrator coordinates.

Specialists perform their bounded domain work.

Normal progression:

1. Feature intake
2. Requirements analysis
3. Architecture
4. Task planning
5. Human planning approval
6. Development
7. Independent testing
8. Independent review
9. Human pull-request review and merge

Follow the shared contract for exact transitions, recovery, and human gates.

Runtime adapters provide runtime-specific input handling and specialist names.

They must not redefine workflow rules.

---

## Constitution and Governance

Read .specify/memory/constitution.md before making changes.

The constitution is binding on:

- human contributors
- AI agents
- contractors
- future team members

This file does not override the constitution.

If governance, contracts, permissions, or scripts conflict:

Stop and report the exact conflict.

Do not bypass the restriction.

---

## Planning Approval

The human makes the approval decision.

The Orchestrator may record that decision only through the repository's
approved scripted process.

### Narrow Scripted Exception

The Orchestrator may run scripts/approve-feature.ps1 only after a valid human
Approval Trigger defined in .ai/workflow/orchestrator.md.

This exception permits the script to create or refresh APPROVED for the
reviewed artifact versions.

It does not permit:

- manual creation or editing of APPROVED by an agent
- approval inferred from casual wording
- approval on behalf of the human
- substitution of new hashes without renewed human review
- modification of the approval script by an agent
- bypassing tool permissions or constitutional restrictions

All other agents remain prohibited from creating or editing APPROVED.

Approval validation and continuation follow the shared Orchestrator contract.

If the constitution or runtime permissions prohibit this scripted action:

Stop and request the required human governance or permission change.

---

## Runtime State and Evidence

The Orchestrator owns runtime-state updates.

Specialists report outcomes and evidence.

Use workflow-state.json only according to its schema and the shared workflow
contract.

Do not add unsupported fields or task statuses.

Do not record mutable execution progress in tasks.md.

Use only approved evidence locations and recording mechanisms.

This file does not create a new evidence ledger or authorize an unsupported
state-repair procedure.

If evidence persistence or runtime reconciliation lacks an approved mechanism:

Stop and report the missing capability.

---

## Protected Boundaries

Agents must never:

- create or edit APPROVED manually
- create or edit APPROVED through a script except under the narrow
  Orchestrator exception above
- edit .specify/memory/constitution.md
- edit shared role or workflow contracts
- edit .github/, .githooks/, or .claude/settings.json
- modify approval or governance scripts
- read or print .env files
- expose secrets
- push directly to main or staging
- force-push
- use --no-verify
- change Git configuration
- merge pull requests
- bypass failed checks or human gates

If a task requires a protected change:

Stop and ask the human to perform or authorize the required governance process.

Do not use another tool, generator, or shell command to evade a restriction.

---

## Git Hooks

Repository hooks protect main and staging from direct pushes.

Follow the repository's human setup instructions after cloning.

Agents must not change Git configuration or disable hooks.

If hooks are missing or inactive:

Report the setup requirement to the human.

---

## Contract and Skill Precedence

The constitution and repository governance take precedence over optional
skills.

Shared .ai/ contracts define role and workflow behavior.

If these sources conflict, stop rather than silently choosing one.

- Do not run speckit-implement.
- Developer implements one delegated task at a time.
- Do not run speckit-constitution.
- Constitution changes are human-owned.
- Spec Kit skills may assist with spec.md, plan.md, or tasks.md only when
  permitted by the matching role contract.
- Skill output must follow the shared contracts.
- A skill must not bypass approval, change runtime state, or start downstream
  implementation automatically.

---

## Ownership

Repository owner: the human maintainer.

Business decisions, governance amendments, planning approval, risk acceptance,
and pull-request merge remain human responsibilities.