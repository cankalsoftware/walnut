---
id: US-012
epic: EPIC-06
title: Admin Care Broadcasts, Shop CRUD & Dispute Moderation
status: Done
priority: P1
date: 2026-12-11
---

# US-012: Admin Care Broadcasts, Shop CRUD & Dispute Moderation

## User Story
**As a** platform administrator,  
**I want** web controls to publish global orchard care defaults, send or schedule targeted grower broadcasts, manage shop sensor SKUs/orders, and adjudicate marketplace trust disputes and UGC reports,  
**So that** mobile growers receive timely guidance and the marketplace stays trustworthy.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** an authenticated admin opens Care Broadcasts (`MobileCareBroadcasts.tsx`), **When** updating `careDefaults` or scheduling `careNotifications` by experience level or selected users, **Then** Convex persists updated defaults and notification targets.
- [x] **Given** open `marketplaceReports` or `dispute_pending` feedback entries exist, **When** the admin reviews them in `MarketplaceDisputesTab.tsx` or updates SKUs in `ShopAdminTab.tsx`, **Then** dispute visibility (`cleared_unfounded` / `policy_removed` with `reDisputeLocked`), moderation status, and shop catalog changes apply atomically.

## Not Included (Scope Guardrail)
- Automated ML-based payment fraud scoring or external ERP accounting sync (`EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `web-app/src/App.tsx`, `web-app/src/components/MobileCareBroadcasts.tsx`, `web-app/src/components/ShopAdminTab.tsx`, `web-app/src/components/MarketplaceDisputesTab.tsx`, `web-app/src/components/LegalPages.tsx`, `convex/careBroadcasts.ts`, `convex/shop.ts`, `convex/marketplace.ts`.
- **Contracts / ADRs**: Admin role/Clerk verification on mutation handlers.

## Verification
- Run `npm run build` inside `web-app/` cleanly and verify admin broadcast publish, shop CRUD, and dispute resolution mutations.
