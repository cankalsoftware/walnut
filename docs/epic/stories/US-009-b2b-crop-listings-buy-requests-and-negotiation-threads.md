---
id: US-009
epic: EPIC-05
title: B2B Crop Listings, Buy Requests & Negotiation Threads
status: Done
priority: P1
date: 2026-12-11
---

# US-009: B2B Crop Listings, Buy Requests & Negotiation Threads

## User Story
**As a** walnut producer or wholesale buyer,  
**I want** structured crop lot listings with 5 quality photo slots, buyer procurement requests, O(1) market pulse pricing metrics, and private 1-on-1 B2B threads supporting sample requests, price offers, and exact GPS pins,  
**So that** wholesale deals progress cleanly with verified caliber/moisture context before farm-gate pickup.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** a signed-in producer publishes a walnut lot linked to an optional verified orchard summary, **When** buyers filter by variety, form, kernel grade, or diameter, **Then** listings and `marketPulseStats` render accurate pricing/volume metrics.
- [x] **Given** a producer and wholesaler open a 1-on-1 `marketplaceThreads` conversation, **When** either sends a `sample_request`, `price_offer`, or `exact_gps_pin` message, **Then** `marketplaceMessages` persists the structured payload cleanly inside the private thread.

## Not Included (Scope Guardrail)
- In-app payment escrow, Stripe/wire settlement, or carrier dispatch (`EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/(tabs)/marketplace.tsx`, `convex/marketplace.ts`, `convex/schema.ts` (`marketplaceListings`, `wholesalerProfiles`, `wholesalerBuyRequests`, `marketplaceThreads`, `marketplaceMessages`, `marketPulseStats`), `src/data/marketplaceDemo.ts`.
- **Contracts / ADRs**: Mutual reply-gated peer trust badges (`marketplaceTrustFeedback`).

## Verification
- Run `npm run typecheck` cleanly and verify producer/wholesaler listing, buy request, and structured thread message flows in Convex.
