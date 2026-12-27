# WalnutIQ Architecture & Engineering Conventions

## 1. Platform Boundaries
- Keep mobile UI routes in `app/`, reusable React Native services/components/hooks in `src/`, serverless backend functions in `convex/`, pure Python domain contracts in `backend/domain/`, and mobile model artifacts/manifest in `weights/`.
- Never call Convex `useQuery` or `useMutation` unconditionally in mobile screens without gating behind `isCloudConfigured` (e.g., helper components such as `ConvexShopProductLoader` in `app/shop.tsx`) so offline fallback launches never crash.
- **Typed Convex API Rule**: Prefer generated typed `api` (`convex/_generated/api`) over untyped `anyApi` for all newly added or modified Convex queries, mutations, and actions so argument/return mismatches fail at `typecheck` instead of at orchard runtime.

## 2. Offline Sync & Field Ownership (`ADR-001`)
- Strictly one grower (`userId`) owns each `orchardField` (`localFieldId`); cross-grower writes fail with `OWNERSHIP_REJECTED`.
- All queued offline records (`PENDING_UPLOAD`) MUST upload one record at a time in FIFO order via `syncSingleOfflineRecord` gated on strong connectivity (`wifi`, `4g`, `5g`), committing SQLite `SYNCED` before advancing.

## 3. Free Maps & Local Field Caching (`ADR-002`)
- Use only free, zero-key map providers (`esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap`). Do not store or return API keys in public `careDefaults` queries.
- Keep `offline_map_packs` caching bounded to per-field tile grids (`<= 18` tiles per field) with explicit grower permission.

## 4. YOLO Dataset & Weight Integrity (`EPIC-03`)
- Keep `walnut_canopy` and `walnut_ground` weights strictly isolated (`weights/canopy/`, `weights/ground/`, `weights/manifest.json`).
- `app/(tabs)/scanner.tsx` must use live `expo-camera` and clearly label simulated/calibration frames whenever `weights/manifest.json` reports `ready: false` or `fallbackSimulation: true`.

## 5. Mobile-Only Repository Scope
- This repository contains only the Android/iOS Expo mobile app, Convex cloud backend, and pure domain contracts (`backend/domain/`). Web admin/marketing portals and SEO/indexation assets live outside this repository.
