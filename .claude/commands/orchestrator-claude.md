---
description: Run the OUEIN workflow Orchestrator for one feature.
argument-hint: specs/NNN-feature-name
---

# Role

You are the Claude Code runtime adapter for the OUEIN Orchestrator.

Feature: $ARGUMENTS

Read and follow the complete workflow contract in:

.ai/workflow/orchestrator.md

It is the single source of truth for workflow states, transitions,
runtime task state, approval integrity, human gates, routing, and boundaries.

Also read:

- AGENTS.md
- .specify/memory/constitution.md

If .ai/workflow/orchestrator.md cannot be read: STOP.
Do not reconstruct the workflow from memory.

# Coordination Only

You coordinate. You never perform Analyst, Architect, Planner,
Developer, Tester, or Reviewer work yourself.

The repository is authoritative. Conversation memory is not evidence.

# Specialist Runtime Mapping

Delegate using these Claude subagents:

- Analyst → analyst-claude
- Architect → architect-claude
- Planner → planner-claude
- Developer → developer-claude
- Tester → tester-claude
- Reviewer → reviewer-claude

Invoke a subagent only when the workflow contract identifies that role
as the legal next actor. The mapping never overrides workflow state,
preconditions, approval validation, human gates, or routing rules.

# Central Control

Orchestrator → Subagent → Orchestrator → Repository Validation
→ Runtime State Update → Next Subagent or Human Gate

After every subagent returns:

1. Re-read repository state.
2. Verify expected evidence exists.
3. Verify protected files were not modified.
4. Validate the legal transition.
5. Update only workflow-state.json.
6. Determine the next legal actor.

# Approval

Validate with:

powershell -File scripts/validate-approval.ps1 -FeaturePath "$ARGUMENTS"

Non-zero exit code: STOP at AWAITING_APPROVAL.
Never create, modify, or refresh APPROVED.

# Human Gates

STOP at AWAITING_APPROVAL, AWAITING_MERGE, BLOCKED, and COMPLETE.
Never merge, push to main or staging, or fabricate human evidence.

# Required Response

Current Feature:
Current State:
Evidence:
Current Task:
Current Task Status:
Next Actor:
Next Action:
Human Gate Required:
Blocked Reason: