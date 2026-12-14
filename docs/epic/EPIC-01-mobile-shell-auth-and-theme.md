---
id: EPIC-01
title: Mobile App Shell, Auth & Theme System
moscow: Must # Supports EP-01..EP-03 (<=60% Must ceiling)
roadmap_horizon: Now
status: Done
priority: P0
required_adrs:
  - ADR-003
date: 2026-12-14
---

# EPIC-01: Mobile App Shell, Auth & Theme System

## Business Goal & User Value
Provide a fast, reliable mobile entry point for walnut producers and wholesale buyers with role-aware navigation, Clerk authentication (Google/Email/Phone), system-aware light/dark/system theming, and clean legal documentation links across auth and settings flows.

## Target Personas
- Walnut Producer / Grower
- Wholesale Buyer
- Dual-Role Producer-Wholesaler

## In Scope
- Expo Router root layout (`app/_layout.tsx`) and role-protected bottom tab navigation (`app/(tabs)/_layout.tsx`) supporting pure grower, pure wholesaler (`!enableOrchardTools`), and dual-role compact layouts.
- Clerk sign-in / sign-up (`app/auth.tsx`) with hero open-walnut photography (`WalnutLoginHero.tsx`), splash visual (`WalnutSplashScreen.tsx`), and recovery-code account flows (`convex/users.ts`).
- Global `ThemeProvider` (`src/providers/ThemeProvider.tsx`) supporting `system` (default for new users), `light`, and `dark` across all tabs and modals (`ThemeModeSelectorCard.tsx`).
- Unified clickable legal text links (`LegalLinksRow.tsx` + `app/legal.tsx`) matching footer styling across landing and auth views.

## Explicit Out of Scope (Scope-Creep Lock)
- Enterprise SSO / SAML authentication (Deferred to v2).
- Full multi-locale i18n and RTL translation across all mobile screens (Tracked under `EPIC-08` / Phase 2 v2).
- Custom white-label branding per commercial farm co-op (Deferred to v2).

## Dependencies, PESTEL Invariants & Architectural Guardrails
- **Dependencies**: Clerk Expo SDK (`@clerk/expo`), `expo-secure-store`, `convex/users.ts`.
- **PESTEL & Negative Scope Guardrails**: Must keep offline/signed-in orchard tabs accessible in dead zones without pulling `Won't Have` multi-currency bidding or hardware checkout flows into core navigation.
- **Required ADR Boundaries**: `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Epic Acceptance Criteria
- [x] New accounts default to `system` theme preference and propagate live updates across all screens and modals.
- [x] Role flags (`accountType`, `enableOrchardTools`) gate orchard vs. wholesaler tabs cleanly without layout clipping.
- [x] Legal pages open cleanly from both main orchard settings and `/auth` using consistent clickable footer links.

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-001 | Clerk Auth & Role-Based Mobile Navigation | Done | P0 | [US-001](./stories/US-001-clerk-auth-and-role-based-tabs.md) |
| US-002 | Unified Theme Preference & Legal Links Row | Done | P1 | [US-002](./stories/US-002-theme-preference-and-legal-footer-links.md) |
