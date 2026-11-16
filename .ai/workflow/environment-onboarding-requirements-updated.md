# General Cross-Project Workflow Enhancement Requirements

## Purpose

Define reusable, provider-neutral requirements learned from active project delivery.

This document records **capabilities that every future project workflow must proactively address**, not a history of individual incidents. Project-specific technologies remain architecture decisions for the current project.

## Scope Classification Rule

Every new issue, request, correction, or improvement must be classified before action:

- **Project only**: applies only to the active project's product, provider, technology, or business scope.
- **General only**: applies to the reusable workflow across projects.
- **Both**: requires an immediate project correction and a provider-neutral general requirement.
- **Not generalizable yet**: retain as an observation until there is enough evidence.

For items classified **General** or **Both**, record:

- general requirement
- current-project action
- responsible contract owner
- evidence required
- whether to apply now or on a separate workflow-hardening branch

---

## 1. Required Architecture and Environment Strategy

Before `PLAN_READY`, the Architect must define, when applicable:

1. Repository and toolchain baseline.
2. Automated local environment setup.
3. Isolated automated-test environment.
4. Controlled production provisioning.
5. Secret and configuration management.
6. Schema migrations and deployment.
7. Backup, recovery, logging, and monitoring.
8. Contributor onboarding and prerequisite management.
9. Failure detection and actionable remediation.
10. Cost, permission, and human-authorization boundaries.

The strategy must be provider-neutral at the workflow level. Docker, PostgreSQL, Prisma, Azure, Node.js, and similar technologies are project-specific selections.

## 2. Local Onboarding

Where practical, contributors receive:

- one setup command
- one development command
- safe local defaults
- automatic non-secret environment configuration
- automated dependency and migration setup
- health and connectivity checks
- no production access by default

Automation must distinguish:

- required tool missing
- tool installed but inactive
- service starting
- service unhealthy
- missing permissions or credentials
- network or certificate-trust failure
- unavailable external service

When safe and authorized, automation should start an installed inactive service, wait with a bounded timeout, verify health, and continue.

Automation must not silently:

- install privileged software
- accept licenses
- disable security or certificate validation
- expose secrets
- create paid or consequential resources

## 3. Testing Environment

Tests must use isolated infrastructure. The strategy must define:

- creation
- migrations
- fixtures
- cleanup
- failure handling
- evidence collection

Tests must never use production credentials or production data.

## 4. Production Environment

Production infrastructure must have:

- approved, repeatable provisioning
- protected secret storage
- encrypted connections
- least-privilege access
- controlled migrations
- backup and recovery
- operational logging and monitoring
- explicit human authorization for paid, privileged, or consequential actions

Production provisioning remains separate from ordinary local onboarding.

## 5. Planning Requirements

The Planner must create prerequisite tasks before dependent feature tasks.

Each task must identify:

- existing prerequisites
- outputs created by the task
- human-owned prerequisites
- exact validation commands
- handoff gate
- recovery behavior

Every validation target must either already exist or have an explicit task-owned creation path. A dependent task may not start until its required environment and outputs are available and verified.

## 6. Implementation Requirements

The Developer must implement setup and feature automation with:

- idempotent behavior
- bounded waiting
- actionable errors
- safe defaults
- no committed secrets
- no weakened certificate or security validation
- no repeated unchanged retries

## 7. Independent Verification

The Tester must independently verify, when applicable:

- clean or stopped-environment setup
- contributor onboarding path
- isolated test infrastructure
- migration execution
- connectivity
- cleanup
- production isolation
- failure messages for missing or inactive prerequisites

---

## 8. Human Intent Preservation and Change Intake

Human corrections made during execution are first-class requirements, not informal comments.

When the human clarifies, expands, or corrects the requested outcome:

1. The Orchestrator must classify the input as an implementation defect, requirement clarification, requirement change, design fidelity correction, or workflow improvement.
2. The correction must be routed upstream to the earliest affected owner.
3. The system must update requirement, architecture, task, verification, and release-gate artifacts as needed.
4. Unaffected reviewed work must be preserved through reconciliation.
5. No specialist may narrow the human's wording without explicit confirmation.
6. Ambiguous wording that materially affects the outcome must trigger a targeted question before planning approval.

The workflow must remain flexible enough to absorb valid corrections without forcing a full restart or silently ignoring the new intent.

## 9. Reference Fidelity Contract

When the human supplies a prototype, HTML page, Figma design, screenshots, video, existing application, asset library, README, or other experience baseline, the workflow must distinguish:

- **implementation technique**: may be replaced by the approved architecture
- **experience fidelity**: remains authoritative unless explicitly changed

A direction such as “use as design input, not production code” means the source implementation may not be reused. It does **not** authorize redesign, omission, simplification, or de-prioritization of visual, content, asset, or interaction details.

Before planning approval, the Analyst and Architect must create a reference inventory covering:

- page/section order
- exact or intent-critical copy
- typography
- colors
- spacing and sizes
- layout and responsive behavior
- cards, borders, radii, and surfaces
- navigation and CTA placement
- icons, SVGs, images, audio, video, favicon, and other assets
- interactive controls and state transitions
- animation timing and synchronization
- accessibility and reduced-motion behavior
- footer, metadata, privacy, and launch content

Each inventory row must map:

`reference item -> requirement -> implementation task -> verification method -> evidence -> disposition`

Permitted terminal dispositions:

- `MATCHED`
- `APPROVED_DEVIATION` with an explicit human approval reference

Silence, a broad artifact approval, or approval of a plan that merely contains a deviation path does not constitute item-level approval of a visual or behavioral deviation.

## 10. Visual Acceptance and Evidence

DOM presence, text presence, section inventory, and successful navigation do not prove visual fidelity.

For reference-driven UI work, verification must include:

- baseline rendering of the reference at named viewport sizes
- implementation rendering at the same viewport sizes
- browser screenshot evidence
- visual comparison using an agreed method and threshold
- focused interaction verification
- human visual acceptance before merge

At minimum, evidence must cover representative desktop and mobile viewports. The plan must name exact viewport sizes and evidence paths.

Automated checks must validate meaningful visual characteristics, not only selectors and element existence. Where pixel comparison is appropriate, define masking, animation stabilization, font readiness, and an explicit allowed-difference threshold. Human review remains mandatory for brand and aesthetic fidelity.

## 11. Feature-Level Release Gates

Completion of every task is necessary but not sufficient to enter `AWAITING_MERGE`.

Before `AWAITING_MERGE`, the Orchestrator must evaluate all feature-level gates derived from:

- human acceptance criteria
- specification
- architecture
- reference fidelity requirements
- parity and deviation registers
- security and compliance
- launch readiness
- operational prerequisites

A task may be `REVIEWED` while the feature remains not release-ready.

The workflow must not enter `AWAITING_MERGE` while any release-blocking condition remains, including:

- unresolved or deferred parity item
- missing item-level human approval
- failed human visual acceptance
- missing production/launch prerequisite
- unresolved security or compliance requirement
- evidence that proves only traceability, not outcome quality

## 12. Approval Integrity for Deviations

Artifact approval proves approval of the reviewed artifact versions. It must not be treated as blanket approval for every inferred deviation unless the human explicitly reviewed and accepted those deviations.

Every `APPROVED_DEVIATION` must contain:

- deviation ID
- affected baseline item
- exact difference
- reason
- impact
- alternatives considered
- human decision text
- approver label
- timestamp
- evidence reference

If explicit item-level approval is absent, the disposition remains unresolved and merge-blocking.

## 13. Input Validation Strategy

Every feature accepting user input must define field-by-field:

- required versus optional behavior
- normalization
- minimum and maximum boundaries
- semantic validity
- justified character/value policies
- client-side feedback
- authoritative server-side enforcement
- accessibility behavior
- consistent error semantics
- malformed and unknown input handling
- internationalization and real-world validity cases

Validation must be verified across UI, API, persistence, and recovery paths.

## 14. Fail-Fast Quality Gates

Projects must run inexpensive deterministic gates before expensive execution stages, unless a documented technical dependency requires a different order:

1. repository and dependency sanity
2. formatting and lint
3. static and security analysis
4. type checking
5. focused unit tests
6. integration tests
7. end-to-end tests
8. production build
9. feature-level release gates
10. independent review

A failed mandatory gate blocks downstream work.

## 15. Pattern-Based Defect Analysis

When a defect is discovered, the responsible specialist must:

1. identify the underlying defect pattern
2. perform a bounded search across relevant code and tests
3. classify each match as affected or safe
4. correct all affected in-scope occurrences
5. add regression coverage where practical
6. rerun the earliest failed gate and all dependent gates

The workflow must not repeatedly fix the first visible occurrence while leaving equivalent defects elsewhere.

## 16. Evidence Quality

Evidence must prove the requested outcome, not only that a command exited successfully.

Examples:

- a DOM selector proves presence, not visual fidelity
- a traceability row proves mapping, not correctness
- a screenshot proves one state, not interaction behavior
- a passing test proves only the assertions it contains

Each handoff must state:

- the claim being proven
- the evidence produced
- what the evidence does not prove
- any remaining human acceptance requirement

## 17. Planning Completeness Audit

Before human planning approval, the workflow must verify:

- each validation command has an existing or task-owned target
- each reference baseline item has a task and verification path
- no human request was weakened into “intent” when exactness was requested
- all consequential assumptions are explicit
- all deviations require explicit human decisions
- the selected test method can actually detect the failure it claims to prevent

Planning approval must pause if this audit fails.

## 18. Long-Running Workflow Continuation

The Orchestrator must distinguish a workflow stop from a runtime-session pause.

If a response or runtime session ends without `BLOCKED`, `AWAITING_APPROVAL`, `AWAITING_MERGE`, `COMPLETE`, or an explicit human pause, the workflow remains resumable from repository state.

On `Continue`, the Orchestrator must:

1. reread runtime state
2. validate approval
3. identify the current task
4. check for active specialist execution
5. resume the legal next action without redoing reviewed tasks

## 19. Workflow Efficiency and Optimization

After each feature, use execution-log evidence to measure:

- elapsed time per task and specialist stage
- repeated reads and searches
- repeated unchanged command failures
- reapproval/reconciliation frequency
- planner validation-target omissions
- invalid handoffs caused only by evidence formatting
- tests that run too broadly or too late
- defects first detected by Reviewer that could have been caught by earlier deterministic checks
- token/tool-call cost where available

Convert recurring deterministic checks into scripts. Update contracts only on a separate workflow-hardening branch, followed by a compatibility audit and disposable end-to-end workflow test.

## 20. Continuous Generalization Review

Whenever a new blocker or quality gap appears:

1. fix the current feature through the approved workflow
2. classify the issue as project-only, general-only, both, or not-yet-generalizable
3. append the provider-neutral requirement here when classified General or Both
4. identify the owning specialist contracts
5. apply contract changes later on a separate workflow-hardening branch
6. run a compatibility audit
7. validate with a disposable feature before adoption
