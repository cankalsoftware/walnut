---
id: EPIC-07
title: Google Play Compliance & Production Release
moscow: Must # Core launch wrapper for Now scope (EP-01..EP-04)
roadmap_horizon: Now
status: In Progress
priority: P0
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# EPIC-07: Google Play Compliance & Production Release

## Business Goal & User Value
Prepare both mobile binaries (`com.walnutiq.analysis` on Google Play / iOS) and the companion web admin portal (`walnut.pinarlik.com`) for public release with verified on-device AI weights, ASO-compliant Play Console assets, complete Data Safety / UGC compliance, and clean release verification checks.

## Target Personas
- Walnut Producer / Grower
- Wholesale Buyer
- Platform & ML Admin

## In Scope
- Google Play ASO store listing copy, permissions justification (`CAMERA`, `POST_NOTIFICATIONS`, `ACCESS_FINE_LOCATION`), app icons (`assets/images/icon.png`, `adaptive-icon.png`), `eas.json` build profile, `targetSdkVersion: 35`, Data Safety alignment, and UGC `thread_message` moderation coverage (`convex/marketplace.ts`).
- Production YOLO weights readiness: training and exporting `.tflite` weights for both `walnut_canopy` and `walnut_ground` and flipping `weights/manifest.json` from `fallbackSimulation: true` (`ready: false`) to production-ready (`ready: true`, `fallbackSimulation: false`).
- Native network gate hardening: wire `@react-native-community/netinfo` for `networkQualityService.ts` so native Android/iOS cellular generation detection (`2g`/`3g` vs `4g`/`5g`) does not rely on web fallbacks (`googleMapsApiKey` removal, `thread_message` moderation, and fail-hard `export_weights.py` already shipped per `ADR-002`).

## Explicit Out of Scope (Scope-Creep Lock)
- Automated OTA binary/model self-updating outside Play Store / App Store release channels (Tracked under `EPIC-08` / Phase 2 v2).
- Custom telemetry / third-party ad networks inside the mobile app.

## Dependencies, PESTEL Invariants & Architectural Guardrails
- **Dependencies**: Completion of `Now` scope gating (`ADR-003`) or `EPIC-03` weight export (`US-006`), Clerk/Convex production env vars, EAS credentials, Google Play Console Data Safety & account deletion verification.
- **PESTEL & Negative Scope Guardrails**: Never commit `.env*`, signing keystores, or API keys; Play Store listing copy (`docs/02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md`) must match only features actually enabled and verified in the `Now` binary (avoid advertising unready CV or blocked `Won't Have` commerce/IoT capabilities).
- **Required ADR Boundaries**: `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Epic Acceptance Criteria
- [ ] Both `canopy` and `ground` entries in `weights/manifest.json` reference verified `.tflite` artifacts with `ready: true` and `fallbackSimulation: false`.
- [ ] Google Play Data Safety, store screenshots, Privacy Policy (`legal.tsx`), and UGC safety controls pass pre-submission checklist.
- [ ] Mobile `npm run typecheck`, `tests/offlineSync.adr001.test.ts`, and `web-app` `vite build` pass on the release candidate commit.

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-013 | Google Play Compliance, UGC Safety & EAS Build Prep | In Progress | P0 | [US-013](./stories/US-013-google-play-compliance-ugc-safety-and-eas-build.md) |
| US-014 | Production YOLO Weights Readiness & Portal Release | Planned | P0 | [US-014](./stories/US-014-production-weights-readiness-and-web-portal-deployment.md) |
