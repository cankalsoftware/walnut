---
id: US-015
epic: EPIC-08
title: Phase 2 Regulated Settlement, Auction Limits & Orchard Teams
moscow: Wont # Negative Scope Fence (Won't Have Phase 1) & Later partner settlement
roadmap_horizon: Later
status: Deferred
priority: P2
required_adrs:
  - ADR-003
date: 2026-12-14
---

# US-015: Phase 2 B2B Escrow & Multi-User Orchard Teams

## User Story
**As a** commercial walnut co-op or high-volume buyer in Phase 2 (v2),  
**I want** optional in-app financial escrow/invoicing for wholesale trades and multi-user farm-hand/agronomist role access on shared orchard blocks,  
**So that** large orchard teams and distant buyers can scale operations without custom workarounds.

## Acceptance Criteria (Given / When / Then)
- [ ] **Given** approved `ADR-002` team ownership model and payment compliance review, **When** an orchard owner invites a manager or agronomist, **Then** delegated permissions allow bounded field updates without violating harvest ledger audit trails.
- [ ] **Given** an agreed B2B `price_offer`, **When** buyer and producer opt into escrow settlement, **Then** milestone payment holds and invoice PDFs generate securely off-device.

## Not Included (Negative Scope / Won't Have Guardrail)
- Strictly excluded from all Phase 1 (`Now`) releases (`ADR-003` Negative Scope Fence: no funds custody, escrow, invoicing settlement, or automated multi-currency wholesale auction bidding); any `Later` settlement must use a licensed 3rd-party payment provider, never custom custody.

## Technical & Architectural Touchpoints
- **Files / Modules**: Future extensions to `convex/orchardFields.ts`, `convex/marketplace.ts`, `convex/sync.ts`, `convex/schema.ts`.
- **Contracts / ADRs / PESTEL**: Must author `ADR-004+` superseding `ADR-001` / `ADR-003` before implementation.

## Verification
- Deferred until v1 post-launch Phase 2 kickoff gate.
