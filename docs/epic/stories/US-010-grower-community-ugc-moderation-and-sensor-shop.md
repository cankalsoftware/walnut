---
id: US-010
epic: EPIC-05
title: Grower Community, UGC Safety & Sensor Shop
status: Done
priority: P1
date: 2026-12-11
---

# US-010: Grower Community, UGC Safety & Sensor Shop

## User Story
**As a** walnut grower,  
**I want** topic community channels where I can share Tree Scan cards, report or block abusive users, and order orchard sensors or smart switches,  
**So that** I get peer agronomic help safely while sourcing compatible hardware in-app.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** a signed-in user posts in a community channel (`app/(tabs)/community.tsx`), **When** attaching a scan card or flagging offensive content, **Then** `messages`, `marketplaceReports`, and `userBlocks` persist in Convex and blocked/hidden content filters cleanly.
- [x] **Given** a grower opens `app/shop.tsx`, **When** viewing active `shopProducts` (`sensor`, `switch`, `kit`) and placing an order or inquiry with delivery details, **Then** `convex/shop.ts` (`createOrder`) computes authoritative server-side SKU prices and persists a `shopOrders` record (`pending` status, `orderRef`) visible under recent orders (`listMyOrders`).

## Not Included (Scope Guardrail)
- In-app credit card gateway processing or live carrier tracking webhooks (`EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/(tabs)/community.tsx`, `app/shop.tsx`, `convex/shop.ts`, `convex/marketplace.ts`, `convex/schema.ts` (`messages`, `marketplaceReports`, `userBlocks`, `shopProducts`, `shopOrders`).
- **Contracts / ADRs**: Google Play UGC reporting/blocking compliance.

## Verification
- Run `npm run typecheck` cleanly and verify community post, report/block action, and shop order creation against Convex schema.
