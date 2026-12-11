---
id: US-013
epic: EPIC-07
title: Google Play Compliance, UGC Safety & EAS Build Prep
status: In Progress
priority: P0
date: 2026-12-11
---

# US-013: Google Play Compliance, UGC Safety & EAS Build Prep

## User Story
**As a** release owner publishing `com.walnutiq.analysis` on Google Play and iOS,  
**I want** Data Safety declarations, permission rationales (`CAMERA`, `POST_NOTIFICATIONS`, `ACCESS_FINE_LOCATION`), Privacy/Terms routes, account deletion/recovery, and UGC report/block controls verified end-to-end before creating the EAS production binary,  
**So that** Play Console review succeeds on the first submission.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** mobile app config and store copy in `app.json`, `app.config.ts`, and `docs/02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md`, **When** reviewing title, subtitle, permissions, and UGC report/block hooks, **Then** metadata aligns with Google Play ASO and safety rules.
- [ ] **Given** release candidate environment variables and signing credentials, **When** running production EAS Android build checks, **Then** a signed AAB artifact builds without missing config or secret leaks.

## Not Included (Scope Guardrail)
- Third-party ad SDK integration or external OTA self-updating APK binaries.

## Technical & Architectural Touchpoints
- **Files / Modules**: `app.json`, `app.config.ts`, `app/legal.tsx`, `convex/marketplace.ts`, `docs/02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md`.
- **Contracts / ADRs**: Google Play User-Generated Content (UGC) and Account Deletion policies.

## Verification
- Complete pre-submission Play Console checklist in `docs/02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md`, run `npm run typecheck`, and verify signed EAS release build succeeds.
