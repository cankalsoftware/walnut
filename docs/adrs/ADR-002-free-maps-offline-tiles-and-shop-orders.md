---
id: ADR-002
title: Free-Only Maps, Offline Field Tile Packs, Shop Orders & Live Camera Readiness
status: Accepted
date: 2026-12-11
applies_to:
  - convex/careBroadcasts.ts
  - convex/shop.ts
  - convex/marketplace.ts
  - convex/schema.ts
  - src/utils/mapTileProviders.ts
  - src/services/offlineMapCacheService.ts
  - src/services/sqliteCache.ts
  - src/components/OrchardFieldsSection.tsx
  - src/components/FieldNeighborhoodSnapshot.tsx
  - src/components/FieldGoogleMapPicker.tsx
  - app/shop.tsx
  - app/(tabs)/scanner.tsx
  - src/services/yoloService.ts
  - backend/yolo/scripts/export_weights.py
  - .gitignore
epics:
  - EPIC-02
  - EPIC-03
  - EPIC-05
  - EPIC-07
moscow_tier: Must / Could # Free offline field map packs support EP-01 (Must); shop/CV remain gated under ADR-003
roadmap_horizon: Now / Next
pestel_invariants:
  - Economic: Zero paid third-party map API key exposure
  - Legal/Regulatory: Authoritative server SKU pricing; Phase 1 negative scope review flagged under ADR-003 for commerce/weather feeds
supersedes: null
---

# ADR-002: Free-Only Maps, Offline Field Tile Packs, Shop Orders & Live Camera Readiness

## Context
During pre-release EGM Brainstorm review, five release blockers were identified:
1. `careDefaults` stored an optional Google Maps API key queried publicly by clients.
2. Rural walnut growers need offline map guidance immediately when creating orchard fields, even without stable cellular service, before syncing field records to Convex.
3. `app/shop.tsx` used a client-only Stripe test form without persisting orders in `convex/shop.ts`.
4. `app/(tabs)/scanner.tsx` did not bind `expo-camera`, and `export_weights.py` marked `weights/manifest.json` `ready: True` even when `.tflite` conversion failed.
5. `docs/` was ignored in `.gitignore` in full, hiding `docs/adrs/` and `docs/epic/` from Git handover.

## Decision
1. **Free Zero-Key Maps Everywhere**: Restrict mobile and web map selection strictly to the 4 free providers (`esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap`), strip `googleMapsApiKey` from public `getCareDefaults` queries, and remove paid map key inputs from `MobileCareBroadcasts.tsx`.
2. **Permissioned Offline Field Map Packs**: Allow users during field creation/editing (and from field cards) to permit caching up to 18 free map tiles (`z15` + `z17`) per orchard block into SQLite `offline_map_packs` (`PRAGMA user_version = 4`) so map guidance works offline while queued field data syncs when strong signal returns.
3. **Authoritative Persisted `shopOrders`**: Add `createOrder`, `listMyOrders`, `listAllOrders`, and `updateOrderStatus` in `convex/shop.ts` computing SKU prices strictly server-side; replace client-only fake card forms in `app/shop.tsx` with inquiry/invoice or Stripe-configured checkout persistence and add `.env.example` / `web-app/.env.example` templates.
4. **Live Camera & Fail-Hard TFLite Export**: Wire `CameraView` + `useCameraPermissions` (`expo-camera`) into `app/(tabs)/scanner.tsx`, explicitly label calibration vs live TFLite runs in `yoloService.ts`, register `.tflite`/`.onnx` assets in `metro.config.js`, and fail hard (`sys.exit(1)`) in `export_weights.py` if mobile weight conversion fails.
5. **Selective `.gitignore` for Shared Governance Docs**: Share only `docs/adrs/` and `docs/epic/` via `.gitignore` (`docs/*`, `!docs/adrs/`, `!docs/epic/`) while keeping all other files under `docs/` local-only. Also cover `thread_message` moderation in `convex/marketplace.ts`.

## Consequences
- **Positive**: Eliminates public API key exposure, fake checkout receipts, deceptive scanner states, and rural map blackouts; shares architecture/epic guardrails in Git cleanly without exposing internal docs.
- **Trade-offs & Phase 1 Scope Alignment**: Local map packs store up to 18 base64 tiles per permitted field (`EP-01` / `Now` utility). Note that live Stripe/invoice checkout in `app/shop.tsx`, external live weather/sensor telemetry (`EPIC-02`), and ML CV capture (`EPIC-03`) exceed the strict Phase 1 `Now` negative-scope fence and are governed by [ADR-003](./ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md) for `Next` / `Later` / `Won't Have` gating prior to public release.

## Agent Guardrails (Non-Negotiable)
- **MUST**: Use only free zero-key map tile providers in `mapTileProviders.ts`, `careBroadcasts.ts`, and Web Admin map controls; NEVER return third-party API keys from public Convex queries.
- **MUST**: Compute `shopOrders` prices strictly server-side from `shopProducts` (`by_sku`) in `convex/shop.ts`; NEVER store raw card numbers in app state or trust client-submitted order totals.
- **MUST**: Keep `export_weights.py` failing with non-zero exit code if requested `.tflite`/`.onnx` export does not produce a non-empty target artifact, and keep calibration UI clearly labeled whenever `ready: false` or `fallbackSimulation: true`.
- **MUST NOT**: Un-ignore arbitrary top-level `docs/` files in `.gitignore`—keep only `docs/adrs/`, `docs/epic/`, and explicitly approved public project docs tracked.

## Verification
- `npm run typecheck`, `npm test`, `pnpm --prefix web-app run typecheck`, `pnpm --prefix web-app run build`, `python -m py_compile backend/yolo/scripts/export_weights.py`, and `git check-ignore -v`.
