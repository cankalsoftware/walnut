---
id: US-010
epic: EPIC-05
title: Grower Community, UGC Safety & Sensor Shop
moscow: Wont # Exceeds EP-05 Read-Only Buyer Directory (app/shop.tsx & Stripe keys conflict with Phase 1 Won't Have Fence)
roadmap_horizon: Later
status: Done # Built & Convex-persisted, flagged as Phase 1 Scope Creep under ADR-003
priority: P2
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# US-010: Grower Community, UGC Safety & Sensor Shop

## User Story
**As a** walnut grower,  
**I want** topic community channels where I can share Tree Scan cards, report or block abusive users, and order orchard sensors or smart switches,  
**So that** I get peer agronomic help safely while sourcing compatible hardware in-app.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** a signed-in user posts in a community channel (`app/(tabs)/community.tsx`), **When** attaching a scan card or flagging offensive content, **Then** `messages`, `marketplaceReports`, and `userBlocks` persist in Convex and blocked/hidden content filters cleanly.
- [x] **Given** a grower opens `app/shop.tsx`, **When** viewing active `shopProducts` (`sensor`, `switch`, `kit`) and placing an order or inquiry with delivery details, **Then** `convex/shop.ts` (`createOrder`) computes authoritative server-side SKU prices and persists a `shopOrders` record (`pending` status, `orderRef`) visible under recent orders (`listMyOrders`).

## Not Included (Negative Scope / Won't Have Guardrail)
- **Phase 1 Negative Scope Fence (`ADR-003`)**: In-app payment escrow, invoicing settlement, funds custody, and IoT soil-probe ingestion. `app/shop.tsx` checkout and open real-time chat (`app/(tabs)/community.tsx`) were prototyped ahead of `ADR-003` governance and must be Launch-Ring gated for strict Phase 1 releases.

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/(tabs)/community.tsx`, `app/shop.tsx`, `convex/shop.ts`, `convex/marketplace.ts`, `convex/schema.ts` (`messages`, `marketplaceReports`, `userBlocks`, `shopProducts`, `shopOrders`).
- **Contracts / ADRs / PESTEL**: Google Play UGC compliance, `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Verification
- Run `npm run typecheck` cleanly and verify community post, report/block action, and shop order creation against Convex schema.
