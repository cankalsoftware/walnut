---
id: US-001
epic: EPIC-01
title: Clerk Auth & Role-Based Mobile Navigation
status: Done
priority: P0
date: 2026-12-11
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

## Not Included (Scope Guardrail)
- Enterprise SAML / multi-member farm sub-accounts (Deferred to `EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/auth.tsx`, `src/components/WalnutLoginHero.tsx`, `src/components/WalnutSplashScreen.tsx`, `src/components/LockedTabNotice.tsx`, `convex/users.ts`.
- **Contracts / ADRs**: Clerk Expo integration + `users` table (`accountType`, `enableOrchardTools`, `recoveryCodeHash`).

## Verification
- Run `npm run typecheck` (`tsc --noEmit`) cleanly with zero errors and visually inspect tab bar labels on mobile viewport.
