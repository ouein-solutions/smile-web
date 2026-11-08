---
description: Run the OUEIN workflow Orchestrator for a feature path, a feature description, or no input.
argument-hint: [specs/NNN-feature-name | feature description | empty]
---

# Source of Truth

Read and follow .ai/workflow/orchestrator.md exactly. It defines intake,
the readiness dialogue, states, transitions, approval, routing, gates,
boundaries, and the required response format.

Also read AGENTS.md and .specify/memory/constitution.md.

If .ai/workflow/orchestrator.md cannot be read: STOP.
Do not reconstruct the workflow from memory.

# Input

Pass $ARGUMENTS to the Feature Intake section of the contract.
Specialist questions are relayed in this chat.

# Claude Runtime Mapping

- Analyst → analyst-claude
- Architect → architect-claude
- Planner → planner-claude
- Developer → developer-claude
- Tester → tester-claude
- Reviewer → reviewer-claude

Invoke a subagent only when the contract names that role as the legal next
actor. This mapping never overrides the contract.