---
doc_id: FEAS-WALNUTIQ-001
date: 2026-12-16
adrs_enforced: [ADR-001, ADR-002, ADR-003]
epics_assessed: [EPIC-01, EPIC-02, EPIC-03, EPIC-04, EPIC-05, EPIC-06, EPIC-07, EPIC-08]
nfrs_assessed: [NFR-001, NFR-002, NFR-005, NFR-008, NFR-011]
status: active
---

# WalnutIQ Technical, Operational & Commercial Feasibility Study

## 1. Technical Feasibility & Benchmark Targets

Evaluated against WalnutIQ's live 4-tier codebase (`Expo SDK 57` / `React Native 0.86`, `Convex`, `Clerk`, `Vite` Web Admin, and `Ultralytics YOLO` Python backend):

| Option Assessed | Target Epic / ADR / NFR | Observed / Target Hardware Behavior (Mid-Range Android) | Verdict |
| :--- | :--- | :--- | :--- |
| Cloud-only remote YOLO inference | `EPIC-03` / `ADR-001` | Unusable in zero-signal rural walnut blocks; violates offline-first orchard requirement | **Rejected** |
| On-device quantised YOLO (`YOLOv8` / `YOLO11` / `YOLO26` exported to `.tflite`, isolated `walnut_canopy` & `walnut_ground` weights in `weights/`) + live `expo-camera` (`CALIBRATION` mode until `ready: true`) | `EPIC-03` (`Next` CV Horizon) / `ADR-002` / `NFR-002` | Target `< 2.0s` frame/capture latency, `<= 220 MB` peak RAM, `<= 2–3%` mAP delta vs FP16 cloud model, `100%` offline once `.tflite` weights bundle via `metro.config.js` (pending baseline orchard dataset export; `CALIBRATION` preview enforced safely today) | **Selected (`Next` Horizon)** |
| `expo-sqlite` (`PRAGMA journal_mode = WAL`, `user_version = 4`) + collision-resistant `generateOfflineRecordId()` + 1-by-1 FIFO sync gated on `Wi-Fi / 4G / 5G` (`ADR-001`) | `EPIC-04` (`EP-03` / `EP-04`) / `ADR-001` / `NFR-001` | Supports extended `72h+` offline orchard bursts (`4,500` structured JSON rows + `300` compressed field/quadrant thumbnails `< 80 MB`) with compound `(userId, localRecordId)` idempotency, single-grower field lock (`OWNERSHIP_REJECTED`), `NEEDS_REVIEW` poison-pill isolation, and 14-day post-sync local auto-purge (`6/6` tests passing in `tests/offlineSync.adr001.test.ts`) | **Selected (`Now` — Shipped & Verified)** |
| Free Zero-Key Tile Providers (`esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap`) + SQLite per-field tile packs (`<= 18` tiles/field) vs Paid Google Maps API | `EPIC-02` (`EP-01`) / `ADR-002` / `NFR-005` | Zero API key leakage, zero metered map billing, and `~200–600 KB` cached tiles per permitted orchard block for offline field pin guidance | **Selected (`Now` — Shipped)** |

### Key Technical Gaps Open Before Production Release
1. **Production `.tflite` Export (`EPIC-03` / `EPIC-07`)**: `weights/manifest.json` currently has `ready: false` / `fallbackSimulation: true`; `export_weights.py` now fails hard on conversion errors, while trained `.tflite` artifacts and native TFLite tensor delegate linking remain open.
2. **Native Signal Detection (`EPIC-04`)**: `src/services/networkQualityService.ts` needs `@react-native-community/netinfo` on native Android/iOS so cellular generation detection (`2g`/`3g` vs `4g`/`5g`) does not rely on web `navigator.connection` fallback.
3. **Harvest Lot CSV Export (`EP-05`)**: Local `.csv` export for offline/synced `harvestBatches` has not yet been implemented (`0` CSV export paths in `app/` or `src/`).

---

## 2. Operational Feasibility
- **Orchard & Gloved Field Ergonomics (`EPIC-01` / `EPIC-02` / `NFR-008`)**:
  - Bottom tab bar uses explicit bottom insets and `tabBarAllowFontScaling: false` to eliminate label/descender clipping; minimum `48dp` interactive targets and `system` (default) / `light` / `dark` high-contrast themes support sunlight and dusk use.
  - Dual-role gating (`accountType`, `enableOrchardTools`) cleanly isolates grower orchard tabs from pure wholesale buyer tabs.
- **Support, UGC Compliance & Data Privacy (`EPIC-05` / `EPIC-07` / `NFR-011`)**:
  - Pilot operations stay capped at `<= 25` partner orchards in Harvest Year 1 to fit solo-lead support and verification capacity.
  - Google Play UGC reporting/blocking (`marketplaceReports`, `userBlocks`, and `thread_message` scrubbing in `convex/marketplace.ts`) plus privacy/account deletion routes (`app/legal.tsx`, `walnut.pinarlik.com`) satisfy GDPR/Play compliance without manual SQL edits.
  - Internal Web Admin & ML Studio (`walnut.pinarlik.com`) stays `noindex, nofollow` and `ADMIN_WORKER_TOKEN`-protected (`backend/server.py`), separate from the public companion landing site (`pinarlik.com/walnutIQ`).

---

## 3. Commercial & Economic Feasibility (Bootstrap-to-Scale Unit Economics)

| Infrastructure Tier | Workload Scope | Est. Monthly Cost (GBP) | Marginal Cost / Active Orchard |
| :--- | :--- | :---: | :---: |
| **Launch Pilot** (`<= 25` orchards) | Vercel Hobby/Pro (`web-app/` + companion site) + Clerk Free/Starter + Convex Starter + Free Zero-Key Maps + on-device `.tflite` | `£38 – £65 / month` | `£1.52 – £2.60 / orchard` |
| **Scale-Out** (`250` orchards) | Convex Pro + Clerk scaled MAU + optional fixed-cost Docker/VPS worker (`backend/server.py` batch/reconciliation) + Free Zero-Key Maps | `£140 – £210 / month` | `£0.56 – £0.84 / orchard` |

- **Commercial Ceiling**: Target grower subscription `£19/orchard/month`; infrastructure COGS remains capped below the `15%` gross margin threshold (`£2.85/orchard`).
- **Scope-Creep Cost Protection (`ADR-003`)**: Removing public `googleMapsApiKey` (`ADR-002`) eliminates unbounded map billing, and enforcing the `ADR-003` **Negative Scope Fence** keeps payment escrow/custody, automated multi-currency auction engines, drone/multispectral telemetry, and live IoT soil-probe ingestion out of Phase 1 (`Now`). Live hardware checkout (`app/shop.tsx`), multi-currency `price_offer` threads, open chat (`community.tsx`), and live external weather/Tuya telemetry must be Launch-Ring gated or deferred until validated.
