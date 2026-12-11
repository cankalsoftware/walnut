---
id: EPIC-05
title: B2B Marketplace, Grower Community & Sensor Shop
status: Done
priority: P1
date: 2026-12-11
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

## Explicit Out of Scope (Scope-Creep Lock)
- In-app payment gateway processing, B2B financial escrow, or automated invoicing/tax calculation (Tracked under `EPIC-08` / Phase 2 v2).
- Third-party freight/carrier API dispatch integration (Tracked under `EPIC-08` / Phase 2 v2).
- Open unmoderated anonymous posting without Clerk identity.

## Dependencies, Security & Architectural Guardrails
- **Dependencies**: Convex file storage (`_storage`), `convex/marketplace.ts`, `convex/shop.ts`, Clerk user verification.
- **Guardrails**: Google Play UGC policy compliance requires working `marketplaceReports`, `userBlocks`, and admin `moderationStatus` (`hidden_by_admin`) across all community and marketplace surfaces; marketplace/profile deletions preserve dispute audit integrity (`anonymizedPhoneHash`, scrubbed messages).

## Epic Acceptance Criteria
- [x] Producers can list verified orchard lots and negotiate directly with buyers using structured price offers and sample requests.
- [x] Users can report offensive UGC or block counterparties across community chat and marketplace threads.
- [x] Growers can browse admin-managed sensor kits and submit server-verified hardware orders persisted to `shopOrders` in Convex (`createOrder`, `listMyOrders`).

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-009 | B2B Crop Listings, Buy Requests & Negotiation Threads | Done | P1 | [US-009](./stories/US-009-b2b-crop-listings-buy-requests-and-negotiation-threads.md) |
| US-010 | Grower Community, UGC Safety & Sensor Shop | Done | P1 | [US-010](./stories/US-010-grower-community-ugc-moderation-and-sensor-shop.md) |
