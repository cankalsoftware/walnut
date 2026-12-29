# Architecture Decision Records (ADRs)

This directory stores machine-readable Architecture Decision Records for **WalnutIQ: Tree Care & AI Count**. Every accepted ADR includes YAML frontmatter (`applies_to`) and a mandatory `## Agent Guardrails (Non-Negotiable)` section defining hard invariants that engineers and AI agents must obey.

## Index

| ID | Title | Status | Applies To | Primary Agent Guardrail |
| :--- | :--- | :--- | :--- | :--- |
| [ADR-001](./ADR-001-offline-harvest-batch-sync.md) | Single-Grower Offline-First Harvest & Field Sync Protocol | Accepted | `convex/schema.ts`, `convex/orchardFields.ts`, `convex/sync.ts`, `src/services/sqliteCache.ts`, `src/services/offlineSyncService.ts`, `src/services/networkQualityService.ts`, `src/providers/ConvexClerkProvider.tsx` | One grower per field (`OWNERSHIP_REJECTED`); strict 1-by-1 FIFO sync gated on `wifi`/`4g`/`5g`; 14-day purge of `SYNCED` rows only. |
| [ADR-002](./ADR-002-free-maps-offline-tiles-and-shop-orders.md) | Free-Only Maps, Offline Field Tile Packs, Shop Orders & Live Camera Readiness | Accepted | `convex/careBroadcasts.ts`, `convex/shop.ts`, `convex/marketplace.ts`, `src/utils/mapTileProviders.ts`, `src/services/offlineMapCacheService.ts`, `src/services/sqliteCache.ts`, `app/shop.tsx`, `app/(tabs)/scanner.tsx`, `backend/yolo/scripts/export_weights.py` | Zero paid/leaked map keys; optional permissioned offline tile pack (`<= 18` tiles/field); server-priced `shopOrders`; fail-hard `.tflite` export & honest calibration badge (subject to `ADR-003` Phase 1 gating). |
| [ADR-003](./ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md) | Portfolio MoSCoW Boundaries (`<= 60%` Must Ceiling), WSJF Roadmap & PESTEL Invariants | Accepted | `docs/epic/`, `app/`, `src/`, `convex/` | Enforce `55%` Must (`EP-01`–`EP-03`), `25%` Should (`EP-04`), `20%` Could (`EP-05`), `Now`/`Next`/`Later` horizons, and `Won't Have` Negative Scope Fence (no custody/escrow, IoT/drone ingestion, or multi-currency auctions in Phase 1). |
| [ADR-004](./ADR-004-mobile-repo-split-launch-ring-gating-and-drift-reconciliation.md) | Mobile Repository Split, Launch-Ring Gating, NetInfo Enforcement & Drift Reconciliation | Accepted | `convex/sync.ts`, `src/services/networkQualityService.ts`, `src/domain/contracts/launchRing.ts`, `src/domain/contracts/harvestCsv.ts`, `src/domain/privacy/exifStripper.ts`, `app.config.ts`, `eas.json` | Fail-closed `EXPO_PUBLIC_LAUNCH_RING=phase1`, NetInfo `'unknown'` fail-closed, `syncOfflineBatch` removed, zero paid map hooks, client JPEG EXIF strip, `EP-05` CSV export. |

## Lifecycle Rules
- **Statuses**: `Proposed` | `Accepted` | `Superseded` | `Deprecated`.
- **Immutability**: Never delete or silently rewrite an `Accepted` ADR decision; record architectural pivots via a new numbered ADR (`ADR-003-...`) with `supersedes: ADR-XXXX`.
- **Agent Execution Rule**: Before editing files matching an ADR's `applies_to` paths, read that ADR's `## Agent Guardrails (Non-Negotiable)` section and obey every `MUST` / `MUST NOT` rule.
