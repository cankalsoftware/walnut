---
id: ADR-0000
title: <Short Imperative Title>
status: Proposed # Proposed | Accepted | Superseded | Deprecated
date: YYYY-MM-DD
applies_to:
  - <relative/path/or/dir/>
supersedes: null
---

# ADR-0000: <Short Imperative Title>

## Context
<What architectural force, bug risk, framework constraint, or security requirement motivated this decision?>

## Decision
<Clear statement of the chosen design and file/module ownership boundaries.>

## Consequences
- **Positive**: <Maintainability, security, or performance benefit.>
- **Trade-offs**: <Explicit constraints or operational costs accepted.>

## Agent Guardrails (Non-Negotiable)
- **MUST**: <Mandatory invariant or verification gate whenever touching `applies_to`.>
- **MUST NOT**: <Explicitly forbidden anti-pattern, file placement, or coupling.>
- **MUST**: Keep [docs/project-log.md](../project-log.md) and [docs/epic/README.md](../epic/README.md) synchronized when changing product scope or exported boundaries.

## Verification
- <Exact lint, build, test, or runtime check used to confirm compliance.>
