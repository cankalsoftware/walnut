---
id: EPIC-05
title: B2B Marketplace, Grower Community & Sensor Shop
moscow: Could # EP-05 Read-Only Buyer Directory & Lot CSV Export = Could (Next); Shop/Multi-Currency Trading = Won't Have Creep
roadmap_horizon: Next
status: In Progress # Blocked by scope-creep reconciliation (missing CSV export; over-built shop & live negotiation)
priority: P1
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# EPIC-05: B2B Marketplace, Grower Community & Sensor Shop

## Business Goal & User Value
Connect verified walnut producers directly with wholesale buyers for structured lot negotiation while providing peer grower topic channels, Google Play-compliant UGC reporting/blocking, and an integrated hardware storefront for orchard sensors and smart switches.

## Target Personas
- Walnut Producer / Grower
- Wholesale Buyer
- Dual-Role Producer-Wholesaler

## In Scope
- Producer crop listings (`marketplaceListings`) with lot stage, form (`in_shell`, `shelled_kernel`), grade, moisture %, packaging, drying method, and 5 structured photo slots (`pile`, `caliber`, `crack_test`, `kernel_color`, `storage`).
- Wholesaler public buyer profiles (`wholesalerProfiles`) and buy requests (`wholesalerBuyRequests`), O(1) `marketPulseStats`, and 1-on-1 B2B threads (`marketplaceThreads`, `marketplaceMessages`) supporting `sample_request`, `price_offer`, and `exact_gps_pin` cards (`convex/marketplace.ts`, `app/(tabs)/marketplace.tsx`).
- Mutual peer trust badges & dispute status (`marketplaceTrustFeedback`), real-time grower channels (`messages` in `app/(tabs)/community.tsx`), and UGC safety (`marketplaceReports`, `userBlocks`).
- Orchard Sensor & Smart Switch Shop UI (`app/shop.tsx`) and Convex persistence (`shopProducts`, `shopOrders` with server-verified pricing in `createOrder`, `listMyOrders`, `listAllOrders`, `updateOrderStatus` in `convex/shop.ts`), supporting inquiry/off-platform checkout or Stripe-configured `.env` checkout.

## Explicit Out of Scope (Negative Scope Fence & `ADR-003` Drift)
- **Negative Scope Fence (`Won't Have — Phase 1`)**:
  - In-app payment escrow, invoicing settlement, or funds custody (regulatory perimeter trigger).
  - Automated multi-currency wholesale auction bidding engine.
  - Physical IoT sensor e-commerce & fulfillment inside Phase 1.
- **Scope Creep Audit Flag**: Currently built code in `app/shop.tsx` (`convex/shop.ts` hardware checkout), multi-currency `price_offer` (`TRY`/`USD`/`EUR`) interactive threads in `app/(tabs)/marketplace.tsx`, and open real-time chat in `app/(tabs)/community.tsx` exceed `EP-05` (**Read-Only Wholesale Buyer Contact Directory & Harvest Lot CSV Export**) and must be Launch-Ring gated or pruned prior to a strict `ADR-003` release, while **Harvest Lot CSV Export** remains to be added.

## Dependencies, PESTEL Invariants & Architectural Guardrails
- **Dependencies**: Convex file storage (`_storage`), `convex/marketplace.ts`, `convex/shop.ts`, Clerk user verification.
- **PESTEL & Negative Scope Guardrails**: Google Play UGC policy compliance (`marketplaceReports`, `userBlocks`, `hidden_by_admin`); `ADR-003` prohibits funds custody and multi-currency auction engines in Phase 1.
- **Required ADR Boundaries**: `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Epic Acceptance Criteria
- [x] Producers can list verified orchard lots and negotiate directly with buyers using structured price offers and sample requests.
- [x] Users can report offensive UGC or block counterparties across community chat and marketplace threads.
- [x] Growers can browse admin-managed sensor kits and submit server-verified hardware orders persisted to `shopOrders` in Convex (`createOrder`, `listMyOrders`).

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-009 | B2B Crop Listings, Buy Requests & Negotiation Threads | Done | P1 | [US-009](./stories/US-009-b2b-crop-listings-buy-requests-and-negotiation-threads.md) |
| US-010 | Grower Community, UGC Safety & Sensor Shop | Done | P1 | [US-010](./stories/US-010-grower-community-ugc-moderation-and-sensor-shop.md) |
