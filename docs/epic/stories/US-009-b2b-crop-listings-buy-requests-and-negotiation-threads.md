---
id: US-009
epic: EPIC-05
title: B2B Buyer Directory, Lot CSV Export & Negotiation Threads
moscow: Could # EP-05 Read-Only Buyer Directory & Harvest Lot CSV Export (20% Could); live price_offer = Scope Creep
roadmap_horizon: Next
status: In Progress # Read-only directory built; Harvest Lot CSV Export missing; live multi-currency negotiation exceeds EP-05
priority: P1
required_adrs:
  - ADR-003
date: 2026-12-14
---

# US-009: B2B Crop Listings, Buy Requests & Negotiation Threads

## User Story
**As a** walnut producer or wholesale buyer,  
**I want** structured crop lot listings with 5 quality photo slots, buyer procurement requests, O(1) market pulse pricing metrics, and private 1-on-1 B2B threads supporting sample requests, price offers, and exact GPS pins,  
**So that** wholesale deals progress cleanly with verified caliber/moisture context before farm-gate pickup.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** a signed-in producer publishes a walnut lot linked to an optional verified orchard summary, **When** buyers filter by variety, form, kernel grade, or diameter, **Then** listings and `marketPulseStats` render accurate pricing/volume metrics.
- [x] **Given** a producer and wholesaler open a 1-on-1 `marketplaceThreads` conversation, **When** either sends a `sample_request`, `price_offer`, or `exact_gps_pin` message, **Then** `marketplaceMessages` persists the structured payload cleanly inside the private thread.

## Not Included (Negative Scope / Won't Have Guardrail)
- **Negative Scope Fence (`Won't Have — Phase 1`, `ADR-003`)**: In-app payment escrow, invoicing settlement, funds custody, and automated multi-currency wholesale auction bidding engines.
- **Scope Drift Note**: `EP-05` restricts `Could Have` (`Next`) scope to a **Read-Only Wholesale Buyer Contact Directory & Harvest Lot CSV Export**. Interactive multi-currency (`USD`/`TRY`/`EUR`) `price_offer` threads in `marketplace.tsx` exceed `EP-05`, while offline/local Harvest Lot CSV Export is not yet implemented.

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/(tabs)/marketplace.tsx`, `convex/marketplace.ts`, `convex/schema.ts` (`marketplaceListings`, `wholesalerProfiles`, `wholesalerBuyRequests`, `marketplaceThreads`, `marketplaceMessages`, `marketPulseStats`), `src/data/marketplaceDemo.ts`.
- **Contracts / ADRs / PESTEL**: `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md` (`EP-05` + Negative Scope Fence).

## Verification
- Run `npm run typecheck` cleanly and verify producer/wholesaler listing, buy request, and structured thread message flows in Convex.
