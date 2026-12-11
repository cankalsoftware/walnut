# Project Scope, Epics & Developer Handover (`WalnutIQ: Tree Care & AI Count`)

> **Last Verified**: 2026-12-11  
> **Lifecycle Mode**: As-Built Reverse-Mapped  
> **Purpose**: Authoritative baseline for project boundaries, epics, user stories, scope-creep prevention, and developer handover.

## 1. Project Story & Problem Statement

**WalnutIQ: Tree Care & AI Count** (`Walnut Tree Care & AI Counter`) is a 4-tier walnut orchard companion platform built for commercial walnut growers, homestead orchardists, wholesale walnut buyers, Dual-Role Producer-Wholesalers, and platform ML/content administrators. It solves fragmented rural orchard operations by uniting an offline-first Expo React Native mobile app (`app/`, `src/`), a real-time Convex + Clerk cloud backend (`convex/`), a companion React/Vite Web Admin & ML Studio (`web-app/` for `walnut.pinarlik.com`), and a Python YOLO curation/training worker (`backend/`)—enabling year-round agronomic care, AI walnut canopy/ground counting, reliable single-grower offline sync, B2B harvest trading, and smart sensor telemetry even in cellular dead zones.

---

## 2. In-Scope (v1) vs. Explicitly Out-of-Scope (Planned for Phase 2 / v2)

All **7 observed core domains (`EPIC-01` through `EPIC-07`) remain in v1 scope**. Per [ADR-002](../adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md), `expo-camera` live camera feed (`scanner.tsx`), server-priced `shopOrders` (`convex/shop.ts`), free zero-key maps with optional offline field tile packs (`offlineMapCacheService.ts`), `thread_message` moderation, and selective `.gitignore` tracking (`docs/adrs/`, `docs/epic/`) are now implemented; remaining pre-Play gates (`weights/manifest.json` `.tflite` export, native TFLite runtime linking, `netinfo`, `eas.json`, app icons) remain tracked inside `EPIC-03` and `EPIC-07`. Items outside v1 boundaries are locked below under **`EPIC-08` (Phase 2 / v2)** so new features do not create unreviewed scope creep.

| Area / Capability | Status (`In Scope` / `Out of Scope` / `Deferred`) | Owner / Location | Notes |
| :--- | :--- | :--- | :--- |
| Mobile Shell, Clerk Auth, Role Tabs & Theme (`system`/`light`/`dark`) | In Scope (v1) | [EPIC-01](./EPIC-01-mobile-shell-auth-and-theme.md) | Shipped across `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/auth.tsx`, `src/providers/ThemeProvider.tsx` |
| Orchard Field Mapping, 4-Quadrant Yield Sampling, Care Calendar & Sensor Telemetry | In Scope (v1) | [EPIC-02](./EPIC-02-orchard-fields-care-and-sensors.md) | Shipped across `app/(tabs)/index.tsx`, `app/(tabs)/calendar.tsx`, `app/(tabs)/analytics.tsx`, `app/sensor-settings.tsx`, `convex/orchardFields.ts` |
| AI Walnut Vision (Canopy Counter, Ground Finder, Growth & YOLO Export) | In Scope (v1) | [EPIC-03](./EPIC-03-ai-walnut-vision-pipeline.md) | In Progress: live `expo-camera`, `metro.config.js`, and fail-hard `export_weights.py` wired; `CALIBRATION` preview active until `.tflite` weights & native delegate are bundled |
| Offline-First Field & Harvest Sync (`ADR-001` Sequential FIFO + Signal Gate + 14-Day Purge) | In Scope (v1) | [EPIC-04](./EPIC-04-offline-first-harvest-and-field-sync.md) | Shipped & test-verified (`npm test` 6/6 pass); native cellular-generation hardening (`netinfo`) flagged pre-release |
| B2B Walnut Marketplace, Grower Community, UGC Safety & Sensor Shop | In Scope (v1) | [EPIC-05](./EPIC-05-b2b-marketplace-community-and-shop.md) | Shipped (`app/(tabs)/marketplace.tsx`, `app/(tabs)/community.tsx`, `app/shop.tsx`, `convex/shop.ts` `createOrder`/`listMyOrders` + Stripe env templates) |
| Web Admin Portal & Hardware-Aware ML Training Studio (`Tab 5`) | In Scope (v1) | [EPIC-06](./EPIC-06-web-admin-and-ml-training-studio.md) | Shipped across `web-app/src/` and `backend/server.py` |
| Google Play Compliance, Production Weights & Portal Release Readiness | In Scope (v1) | [EPIC-07](./EPIC-07-google-play-and-production-release.md) | In Progress / Planned release hardening prior to production EAS build (`eas.json`, icons, `weights/manifest.json`, `thread_message` moderation) |
| In-app B2B financial escrow, invoicing & automated payment settlement | Out of Scope (v1) → Deferred (v2) | [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) / [US-015](./stories/US-015-phase2-b2b-escrow-and-shared-orchard-teams.md) | v1 performs B2B offers/negotiation in-app with off-platform payment settlement |
| Multi-user shared orchard editing, farm-hand RBAC & multi-grower co-ownership | Out of Scope (v1) → Deferred (v2) | [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) / [US-015](./stories/US-015-phase2-b2b-escrow-and-shared-orchard-teams.md) | v1 strictly locks one grower per `orchardField` (`ADR-001` Decision 1) |
| Live two-way Tuya actuator / smart irrigation valve hardware control | Out of Scope (v1) → Deferred (v2) | [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) / [US-016](./stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md) | v1 is read-only sensor telemetry, snapshots, and threshold alerts |
| Multi-crop / non-walnut orchard species expansion | Out of Scope (v1) → Deferred (v2) | [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) / [US-016](./stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md) | v1 agronomic lifecycle and YOLO classes are walnut-specific |
| Automated cloud GPU training orchestration & OTA mobile `.tflite` model hot-swapping | Out of Scope (v1) → Deferred (v2) | [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) / [US-016](./stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md) | v1 trains locally/Colab via Tab 5 & bundles weights under `weights/` |
| Full multi-locale mobile UI internationalization (i18n) & RTL support | Out of Scope (v1) → Deferred (v2) | [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) / [US-016](./stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md) | Full localization deferred beyond v1 English baseline |

---

## 3. Epic Index

| Epic ID | Title | Status | Priority | Linked Stories |
| :--- | :--- | :--- | :--- | :--- |
| [EPIC-01](./EPIC-01-mobile-shell-auth-and-theme.md) | Mobile App Shell, Auth & Theme System | Done | P0 | [US-001](./stories/US-001-clerk-auth-and-role-based-tabs.md), [US-002](./stories/US-002-theme-preference-and-legal-footer-links.md) |
| [EPIC-02](./EPIC-02-orchard-fields-care-and-sensors.md) | Orchard Fields, Annual Care Calendar & Sensors | Done | P0 | [US-003](./stories/US-003-orchard-field-mapping-and-quadrant-sampling.md), [US-004](./stories/US-004-year-round-care-calendar-and-sensor-telemetry.md) |
| [EPIC-03](./EPIC-03-ai-walnut-vision-pipeline.md) | AI Walnut Vision (Canopy, Ground & YOLO Export) | In Progress | P0 | [US-005](./stories/US-005-canopy-yield-count-and-ground-finder-scanner.md), [US-006](./stories/US-006-isolated-canopy-and-ground-yolo-export.md) |
| [EPIC-04](./EPIC-04-offline-first-harvest-and-field-sync.md) | Offline-First Harvest & Field Sync (`ADR-001`) | Done | P0 | [US-007](./stories/US-007-sequential-offline-harvest-sync-with-signal-gate.md), [US-008](./stories/US-008-single-grower-ownership-and-14-day-local-purge.md) |
| [EPIC-05](./EPIC-05-b2b-marketplace-community-and-shop.md) | B2B Marketplace, Grower Community & Sensor Shop | Done | P1 | [US-009](./stories/US-009-b2b-crop-listings-buy-requests-and-negotiation-threads.md), [US-010](./stories/US-010-grower-community-ugc-moderation-and-sensor-shop.md) |
| [EPIC-06](./EPIC-06-web-admin-and-ml-training-studio.md) | Web Admin Portal & ML Training Studio | Done | P1 | [US-011](./stories/US-011-dataset-curation-and-tab5-local-training-studio.md), [US-012](./stories/US-012-admin-care-broadcasts-shop-and-dispute-moderation.md) |
| [EPIC-07](./EPIC-07-google-play-and-production-release.md) | Google Play Compliance & Production Release | In Progress | P0 | [US-013](./stories/US-013-google-play-compliance-ugc-safety-and-eas-build.md), [US-014](./stories/US-014-production-weights-readiness-and-web-portal-deployment.md) |
| [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) | Phase 2 (v2) Deferred Expansion Scope | Deferred | P2 | [US-015](./stories/US-015-phase2-b2b-escrow-and-shared-orchard-teams.md), [US-016](./stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md) |

---

## 4. Scope-Creep Change Control Protocol

1. Do **not** implement unapproved features or UI/API additions outside the linked Epics and Stories (`EPIC-01`–`EPIC-07`).
2. Any new request must be checked against **Section 2 (`Out of Scope`)** and **`EPIC-08`** first:
   - **Deferred / Phase 2 Idea**: Record or refine it under [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) (and `docs/project-log.md` once initialized) without touching `app/`, `src/`, `convex/`, `web-app/`, or `backend/`.
   - **Approved Scope Expansion for v1**: Run `/grill-me` on impact & trade-offs, update the numbered Epic/Story in `docs/epic/`, and record a matching ADR in `docs/adrs/` before writing code.
3. Update story `status` (`Planned` → `In Progress` → `Done`) in the same commit that ships or modifies the feature.

---

## 5. Local 4-Process Quickstart & Verification

Copy `.env.example` → `.env.local` (and `web-app/.env.example` → `web-app/.env.local`) before starting processes (requires Node 22.6+ for native type-stripped tests, Python 3.8+, and `pnpm` for `web-app/` overrides):

1. **Convex Backend**: `npx convex dev`
2. **Python ML Worker**: `python backend/server.py` (reads optional `ADMIN_WORKER_TOKEN`, default port `8000`)
3. **Web Admin & ML Studio**: `pnpm --prefix web-app dev` (Vite dev server on port `5173`)
4. **Expo Mobile App**: `npx expo start --clear`
5. **Checks**:
   - Mobile typecheck: `npm run typecheck`
   - Offline sync tests (`ADR-001`): `npm test`
   - Web admin typecheck & build: `pnpm --prefix web-app run typecheck` and `pnpm --prefix web-app run build`

---

## 6. Developer Handover Checklist & Reading Order

1. Read [00_Running_processes.md](../00_Running_processes.md) and [00-MASTER-PLAN.md](../00-MASTER-PLAN.md) *(note: `INTERNAL-ARCHITECTURE-OVERVIEW.md` and `00_Running_processes.md` contain legacy `web-app/backend/` and `web-app/yolo/` references; actual Python & YOLO paths are `backend/server.py` and `backend/yolo/`)*.
2. Read [INTERNAL-ARCHITECTURE-OVERVIEW.md](../INTERNAL-ARCHITECTURE-OVERVIEW.md) for overall platform topology across Expo, Convex, Clerk, Vite Web Admin, and Python YOLO.
3. Read [ADR-001](../adrs/ADR-001-offline-harvest-batch-sync.md) and [ADR-002](../adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md) (`## Agent Guardrails (Non-Negotiable)`) before altering offline sync, ownership, free maps/tile caching, shop orders, or YOLO export.
4. Review [concepts-brief.md](./concepts-brief.md) (`§3` Risk Matrix and `§6` Pre-Launch Blockers) before cutting any release binary.
5. Review [Trainnin_local_setup.md](../Trainnin_local_setup.md) before changing `backend/yolo/`, `web-app/src/components/LocalTrainingTab.tsx`, or `weights/manifest.json`.
6. Review [02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md](../02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md) before building Android/iOS production binaries via EAS.
7. **Handover Repository Notes**:
   - Root `.gitignore` shares only `docs/adrs/`, `docs/epic/`, `docs/project-log.md`, and `docs/ai-customizations-guide.md` (`docs/*` with explicit `!` exceptions); all other files in `docs/` remain local-only.
   - Root [AGENTS.md](../../AGENTS.md), `.agents/rules/`, `.agents/skills/`, and [docs/project-log.md](../project-log.md) are initialized and ready for contributors.

---

## 7. Project Glossary

| Term | Meaning in WalnutIQ |
| :--- | :--- |
| **ADR-001** | Architecture Decision Record locking 1-grower-per-field ownership, strict 1-by-1 FIFO sync on Wi-Fi/4G/5G, and 14-day post-sync local purge. |
| **ASO / EAS** | App Store Optimization (Play Store title/description copy) / Expo Application Services (cloud build & submission service). |
| **CLIP** | Contrastive Language-Image Pre-Training zero-shot classifier used in `backend/yolo/dataset_builder/2_clip_filter_and_classify.py` to filter scraped walnut photos. |
| **EGM / `/grill-me`** | Engineering Goldfish Methodology (multi-lens fresh-context architectural review) and interactive decision-alignment interview workflow. |
| **Tab 5** | Step 5 in the Web Admin Portal (`LocalTrainingTab.tsx`): hardware detection + YOLOv8/YOLO11/YOLO26 local/Colab training launcher with `?` guidance modals. |
| **Tuya** | IoT smart orchard sensor ecosystem (soil moisture, air/soil temp, UV/lux) surfaced as read-only telemetry cards in v1. |
| **WAL** | SQLite Write-Ahead Logging mode (`PRAGMA journal_mode = WAL`) used for crash-safe offline queueing in `src/services/sqliteCache.ts`. |
| **WalnutData** | Public Hugging Face walnut dataset imported by `backend/yolo/dataset_builder/4_import_walnutdata_hf.py`. |
