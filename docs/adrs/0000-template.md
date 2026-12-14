---
id: ADR-0000
title: <Short Imperative Title>
status: Proposed # Proposed | Accepted | Superseded | Deprecated
date: YYYY-MM-DD
applies_to:
  - <relative/path/or/dir/>
epics:
  - <EPIC-01 / EP-01 / US-001>
moscow_tier: Must # Must (<=60% ceiling) | Should | Could | Wont_Fence
roadmap_horizon: Now # Now | Next | Later
pestel_invariants:
  - <Legal/Regulatory / Technological / Environmental / Economic constraint>
supersedes: null
---

# ADR-0000: <Short Imperative Title>

## Context
<What architectural force, bug risk, framework constraint, or security requirement motivated this decision?>
- **PESTEL, MoSCoW & WSJF Alignment**: <How this boundary enforces locked PESTEL invariants, protects the `<= 60%` Must-Have ceiling / `Won't Have` Negative Scope Fence, and matches the `Now` / `Next` / `Later` roadmap.>

## Decision
<Clear statement of the chosen design and file/module ownership boundaries.>

## Consequences
- **Positive**: <Maintainability, security, or performance benefit.>
- **Trade-offs**: <Explicit constraints or operational costs accepted.>

## Agent Guardrails (Non-Negotiable)
- **MUST**: <Mandatory invariant or verification gate whenever touching `applies_to`.>
- **MUST NOT**: <Explicitly forbidden anti-pattern, file placement, or scope-creep crossing into `Won't Have` / `Later` items.>
- **MUST**: Keep [docs/epic/README.md](../epic/README.md) and [docs/project-log.md](../project-log.md) synchronized when changing exported or scope boundaries.

## Verification
- <Exact lint, build, test, or runtime check used to confirm compliance.>
