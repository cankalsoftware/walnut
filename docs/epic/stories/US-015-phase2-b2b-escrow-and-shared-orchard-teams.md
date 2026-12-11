---
id: US-015
epic: EPIC-08
title: Phase 2 B2B Escrow & Multi-User Orchard Teams
status: Deferred
priority: P2
date: 2026-12-11
---

# US-015: Phase 2 B2B Escrow & Multi-User Orchard Teams

## User Story
**As a** commercial walnut co-op or high-volume buyer in Phase 2 (v2),  
**I want** optional in-app financial escrow/invoicing for wholesale trades and multi-user farm-hand/agronomist role access on shared orchard blocks,  
**So that** large orchard teams and distant buyers can scale operations without custom workarounds.

## Acceptance Criteria (Given / When / Then)
- [ ] **Given** approved `ADR-002` team ownership model and payment compliance review, **When** an orchard owner invites a manager or agronomist, **Then** delegated permissions allow bounded field updates without violating harvest ledger audit trails.
- [ ] **Given** an agreed B2B `price_offer`, **When** buyer and producer opt into escrow settlement, **Then** milestone payment holds and invoice PDFs generate securely off-device.

## Not Included (Scope Guardrail)
- Strictly excluded from all v1 releases (`EPIC-01`–`EPIC-07`); requires superseding `ADR-001` single-grower ownership lock first.

## Technical & Architectural Touchpoints
- **Files / Modules**: Future extensions to `convex/orchardFields.ts`, `convex/marketplace.ts`, `convex/sync.ts`, `convex/schema.ts`.
- **Contracts / ADRs**: Must author `ADR-002` (Multi-Grower RBAC & Offline Merge) before implementation.

## Verification
- Deferred until v1 post-launch Phase 2 kickoff gate.
