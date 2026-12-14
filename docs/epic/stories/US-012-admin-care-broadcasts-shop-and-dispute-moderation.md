---
id: US-012
epic: EPIC-06
title: Admin Care Broadcasts, Shop CRUD & Dispute Moderation
moscow: Could
roadmap_horizon: Next
status: Done
priority: P1
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# US-012: Admin Care Broadcasts, Shop CRUD & Dispute Moderation

## User Story
**As a** platform administrator,  
**I want** web controls to publish global orchard care defaults, send or schedule targeted grower broadcasts, manage shop sensor SKUs/orders, and adjudicate marketplace trust disputes and UGC reports,  
**So that** mobile growers receive timely guidance and the marketplace stays trustworthy.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** an authenticated admin opens Care Broadcasts (`MobileCareBroadcasts.tsx`), **When** updating `careDefaults` or scheduling `careNotifications` by experience level or selected users, **Then** Convex persists updated defaults and notification targets.
- [x] **Given** open `marketplaceReports` or `dispute_pending` feedback entries exist, **When** the admin reviews them in `MarketplaceDisputesTab.tsx` or updates SKUs in `ShopAdminTab.tsx`, **Then** dispute visibility (`cleared_unfounded` / `policy_removed` with `reDisputeLocked`), moderation status, and shop catalog changes apply atomically.

## Not Included (Negative Scope / Won't Have Guardrail)
- Payment escrow settlement reconciliation or external ERP accounting sync (`Won't Have — Phase 1` per `ADR-003`).

## Technical & Architectural Touchpoints
- **Files / Modules**: `web-app/src/App.tsx`, `web-app/src/components/MobileCareBroadcasts.tsx`, `web-app/src/components/ShopAdminTab.tsx`, `web-app/src/components/MarketplaceDisputesTab.tsx`, `web-app/src/components/LegalPages.tsx`, `convex/careBroadcasts.ts`, `convex/shop.ts`, `convex/marketplace.ts`.
- **Contracts / ADRs / PESTEL**: Admin role/Clerk verification, `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Verification
- Run `npm run build` inside `web-app/` cleanly and verify admin broadcast publish, shop CRUD, and dispute resolution mutations.
