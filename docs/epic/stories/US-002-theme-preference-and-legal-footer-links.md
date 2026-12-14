---
id: US-002
epic: EPIC-01
title: Unified Theme Preference & Legal Links Row
moscow: Must
roadmap_horizon: Now
status: Done
priority: P1
required_adrs:
  - ADR-003
date: 2026-12-14
---

# US-002: Unified Theme Preference & Legal Links Row

## User Story
**As a** mobile app user working outdoors or indoors,  
**I want** new accounts to default to my device `system` theme while letting me switch between `system`, `light`, and `dark` across every screen and access Privacy/Terms via clean clickable footer links,  
**So that** readability stays consistent everywhere without heavy button chrome cluttering legal navigation.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** a newly created user account without an explicit preference, **When** `ThemeProvider` loads, **Then** `themePreference` defaults to `system` and adapts to OS appearance across all tabs and modals.
- [x] **Given** a signed-in user selects `dark` or `light` in `ThemeModeSelectorCard`, **When** the preference saves, **Then** `ThemeProvider` updates all open screens and modal overlays and persists `themePreference` to `convex/users.ts`.
- [x] **Given** a user views the main orchard settings or `/auth` screen, **When** looking at legal navigation, **Then** `LegalLinksRow` renders clean borderless clickable text links without right-hand arrows linking to `app/legal.tsx`.

## Not Included (Negative Scope / Won't Have Guardrail)
- Per-screen custom color themes or full multi-locale RTL/i18n translation (`EPIC-08`).

## Technical & Architectural Touchpoints
- **Files / Modules**: `src/providers/ThemeProvider.tsx`, `src/theme/colors.ts`, `src/components/ThemeModeSelectorCard.tsx`, `src/components/LegalLinksRow.tsx`, `app/legal.tsx`, `app/auth.tsx`, `app/(tabs)/index.tsx`.
- **Contracts / ADRs / PESTEL**: `users.themePreference` schema field (`convex/schema.ts`), `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Verification
- Run `npm run typecheck` cleanly and toggle `system` / `light` / `dark` across tabs, modals, and `/auth` verifying `LegalLinksRow` consistency.
