---
id: US-001
epic: EPIC-01
title: Clerk Auth & Role-Based Mobile Navigation
moscow: Must # Core shell for EP-01..EP-03
roadmap_horizon: Now
status: Done
priority: P0
required_adrs:
  - ADR-003
date: 2026-12-14
---

# US-001: Clerk Auth & Role-Based Mobile Navigation

## User Story
**As a** walnut grower or wholesale buyer,  
**I want** to sign in with Google, email, or phone and see navigation tabs tailored to my account role without clipped bottom labels,  
**So that** I immediately reach orchard tools or marketplace trading flows cleanly on Android and iOS.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** an unauthenticated user taps a locked tab (`calendar`, `scanner`, `marketplace`), **When** the tab press fires, **Then** navigation stops and routes directly to `/auth` featuring the open-walnut hero banner (`WalnutLoginHero`).
- [x] **Given** a signed-in wholesaler with `enableOrchardTools: false`, **When** `TabsLayout` renders, **Then** orchard-only tabs are hidden via `Tabs.Protected` and bottom labels fit cleanly on a single line with generous bottom insets preventing descender (`y`, `g`) clipping.
- [x] **Given** a dual-role wholesaler with `enableOrchardTools: true`, **When** `TabsLayout` renders, **Then** both orchard tabs and marketplace/analytics/community tabs appear in compact typography sizing without truncation.

## Not Included (Negative Scope / Won't Have Guardrail)
- Enterprise SAML / multi-member farm sub-accounts (`EPIC-08` / `Later`).
- Pulling `Won't Have` multi-currency auctions or hardware checkout into core grower navigation (`ADR-003`).

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/auth.tsx`, `src/components/WalnutLoginHero.tsx`, `src/components/WalnutSplashScreen.tsx`, `src/components/LockedTabNotice.tsx`, `convex/users.ts`.
- **Contracts / ADRs / PESTEL**: Clerk Expo integration + `users` table + `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Verification
- Run `npm run typecheck` (`tsc --noEmit`) cleanly with zero errors and visually inspect tab bar labels on mobile viewport.
