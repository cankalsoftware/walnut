---
id: ADR-004
title: Mobile Repository Split, Launch-Ring Gating, NetInfo Enforcement & Drift Reconciliation
status: Accepted
date: 2026-12-29
applies_to:
  - convex/sync.ts
  - src/services/sqliteCache.ts
  - src/services/offlineSyncService.ts
  - src/services/networkQualityService.ts
  - src/domain/contracts/launchRing.ts
  - src/domain/contracts/harvestCsv.ts
  - src/domain/privacy/exifStripper.ts
  - src/services/photoUploadSanitizer.ts
  - src/config/launchRing.ts
  - app.config.ts
  - app.json
  - eas.json
  - .gitignore
epics:
  - EP-01
  - EP-02
  - EP-03
  - EP-04
  - EP-05
  - EPIC-04
  - EPIC-05
  - EPIC-07
moscow_tier: Must / Should / Could
roadmap_horizon: Now / Next
pestel_invariants:
  - Technological: Real OS connectivity gating via @react-native-community/netinfo (fail-closed unknown)
  - Legal/Privacy: Client-side JPEG EXIF/GPS/IPTC/COM stripping prior to Convex Storage uploads; strict Phase 1 scope gating
  - Economic: Zero paid map API key hooks in app.config.ts
supersedes: null
---

# ADR-004: Mobile Repository Split, Launch-Ring Gating, NetInfo Enforcement & Drift Reconciliation

- **Status**: Accepted
- **Date**: 2026-12-29
- **Context**: Amends operational details of `ADR-001`, `ADR-002`, and `ADR-003` without deleting or rewriting historical Accepted ADR records, reconciling all repository-side divergences logged in `docs/egm/2026-12-29_DRIFT_REPORT.md`.

## Decisions

### 1. Amendments to `ADR-001` (Offline Sync Runtime & Schema)
- SQLite schema version is standardized at `PRAGMA user_version = 4` (adding `offline_map_packs` and metadata table `walnutiq_meta`, replacing the SQLite-reserved `sqlite_meta` identifier).
- Native connectivity detection uses `@react-native-community/netinfo` mapped through pure `mapNetInfoStateToConnectionQuality()`, failing closed to `'unknown'` (never assuming static `'4g'`).
- Deprecated bulk mutation `syncOfflineBatch` is removed from `convex/sync.ts`; `syncSingleOfflineRecord` is the sole sync mutation.

### 2. Amendments to `ADR-002` (Mobile-Only Repository & Zero-Key Build Config)
- `web-app/`, `backend/server.py`, and `backend/yolo/scripts/export_weights.py` live in a separate repository; `WalnutIQ` owns Expo mobile, Convex, pure Python `backend/domain/`, and read-only `weights/manifest.json`.
- Removed the optional `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` injection hook from `app.config.ts` so no paid map API key can be accidentally bundled.
- Updated `.gitignore` tracks `docs/adrs/`, `docs/architecture/`, `docs/personas/`, `docs/ux/`, `docs/testing/`, `docs/security/`, `docs/egm/`, `docs/epic/`, `docs/project-log.md`, `docs/ai-customizations-guide.md`, and `.gitkeep` stubs only inside `docs/test-results/` and `docs/security-results/`.

### 3. Amendments to `ADR-003` (Phase 1 Launch-Ring Gating & `EP-05` CSV Export)
- `EXPO_PUBLIC_LAUNCH_RING` (`src/domain/contracts/launchRing.ts` + `src/config/launchRing.ts`) defaults fail-closed to `'phase1'`, hiding/gating `app/shop.tsx`, `app/(tabs)/community.tsx`, B2B `price_offer` actions (`app/(tabs)/marketplace.tsx`), and live weather/sensor telemetry cards (`app/(tabs)/index.tsx`, `app/sensor-settings.tsx`). Only explicit `EXPO_PUBLIC_LAUNCH_RING=full` unlocks them for internal preview builds.
- Implemented `EP-05` **Harvest Lot CSV Export** (`src/domain/contracts/harvestCsv.ts`, RFC 4180 + OWASP formula-injection neutralization) inside `app/sensor-settings.tsx` -> `Orchard Data Sync`.

### 4. Client-Side JPEG EXIF/GPS Stripping & EAS Packaging
- Added pure `stripJpegExifMetadata()` (`src/domain/privacy/exifStripper.ts`) wired via `src/services/photoUploadSanitizer.ts` into both Convex Storage upload paths (`attachQuadrantEvidenceBlob`, `publishOrUpdateCropListing`) to strip `APP1` (EXIF/GPS/XMP), `APP13` (IPTC), and `COM` segments before upload.
- Added `eas.json` and `1024x1024` Play icons (`assets/images/icon.png`, `assets/images/adaptive-icon.png`) referenced in `app.json`.

## Agent Guardrails (Non-Negotiable)
- **MUST**: Keep `EXPO_PUBLIC_LAUNCH_RING` defaulting fail-closed to `'phase1'` so ADR-003 fenced surfaces stay disabled unless explicitly opted into `'full'`.
- **MUST**: Keep `detectConnectionQuality()` failing closed to `'unknown'` on native when NetInfo has not reported live state (never restore a static `'4g'` fallback).
- **MUST NOT**: Re-introduce `syncOfflineBatch` in `convex/sync.ts` or `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` in `app.config.ts`.
- **MUST**: Route Convex photo uploads through `fetchSanitizedImageBlob()` so JPEG EXIF/GPS metadata is stripped before leaving the handset.

## Verification
- `npm run test:all`, `npm run test:mutation`, `tests/offlineSync.adr001.test.ts`, `tests/launchRingAndCsv.test.ts`, and `tests/exifStripper.test.ts`.
