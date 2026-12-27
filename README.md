# WalnutIQ: Tree Care & AI Count

**WalnutIQ: Tree Care & AI Count** (*Walnut Tree Care & AI Counter*) is an offline-first mobile orchard companion app built with **Expo / React Native** and **Convex** for walnut growers, home orchardists, and wholesale buyers.

Designed with a high-contrast, sunlight-readable **Light Walnut Green** interface, WalnutIQ combines year-round agronomic tree care, local-first harvest queueing, free offline orchard mapping, and assisted on-device computer-vision prototyping.

> **Development Status**: This repository contains the **WalnutIQ Mobile App** (`Android` & `iOS`) only. On-device AI `.tflite` walnut detection and Expo production store packaging (`eas.json`, store icons) are **currently in active development** — `weights/manifest.json` runs in explicit **`CALIBRATION` preview** mode (`ready: false`, `fallbackSimulation: true`) until trained `.tflite` weights are verified on-device.

---

## Key Features

### 1. Assisted AI Walnut Canopy Counter & Ground Finder *(In Development — `CALIBRATION` Preview)*
- Live camera workflow (`expo-camera`) structured across 4 canopy quadrants (North, East, South, West) and post-harvest ground sweeping.
- Calculates whole-tree yield estimates adjusted for canopy density and leaf occlusion behind a replaceable `YieldInferencePort` / `YieldInferenceAdapter` boundary.
- Displays explicit `CALIBRATION` preview labeling and `< 75%` amber override controls while production `.tflite` weights remain pending (`ADR-002`).

### 2. Year-Round Walnut Care Calendar & Cycle Countdowns
- Guided annual care plans covering **Pruning, Watering, NPK & Micronutrient (Zinc/Boron) Feeding, Blight & Husk Fly Prevention, Harvesting, and Winter Dormancy Care**.
- Interactive daily & weekly guidance popups with countdown timers for irrigation intervals, fertilizer windows, hull-split readiness, and winter chill hours (`< 7°C`).

### 3. Free-Only Orchard Mapping & Offline Field Tile Packs
- Zero-key map providers (`esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap`) with bounded per-field offline tile caching (`<= 18` tiles/field) stored locally in SQLite (`ADR-002`).

### 4. Offline-First Field Reliability + Cloud Sync (`ADR-001`)
- Works offline in remote walnut groves using SQLite WAL persistence (`walnutiq_cache.db`).
- Uploads queued records strictly 1-by-1 in FIFO order to Convex when strong connectivity (`Wi-Fi`, `4G`, or `5G`) returns, with single-grower ownership protection (`OWNERSHIP_REJECTED`) and idempotent replay.
- Built-in **14-day local storage auto-purge** removes expired records **only** after cloud `SYNCED` confirmation.

### 5. Grower Community & B2B Directory / Harvest Lot Flows
- Role-gated tabs for growers and wholesale buyers backed by Clerk authentication and Convex real-time sync.

---

## Platform & Verification

- **Mobile App**: Android & iOS (`Expo 57`, `React Native 0.86`, `TypeScript`)
- **Cloud Backend**: Convex + Clerk JWT auth (`convex/`)
- **Testing & Quality**: `npm run test:all` (TypeScript, Convex, `5×` determinism across `35` Node tests including `fast-check`, real `node:sqlite` WAL & YAML contracts, `4` Python domain tests, `dependency-cruiser` `arch:check`); Stage 6/7 docs live in [docs/testing/README.md](./docs/testing/README.md).
