# Concepts Brief & Alignment Decisions (`WalnutIQ: Tree Care & AI Count`)

- **Author / Maintainer**: WalnutIQ Engineering Team
- **Date**: 2026-12-14
- **Stage**: Aligned via As-Built Reverse-Mapping + EGM 7-Lens Brainstorm + Portfolio MoSCoW / WSJF / PESTEL Consolidation ([ADR-003](../adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md))

## 1. Anchored Project Hypothesis

WalnutIQ solves fragmented rural walnut orchard management by giving walnut growers and wholesale buyers an offline-first mobile companion (`app/`, `src/`) backed by Convex + Clerk (`convex/`). Phase 1 (`Now`) locks in core offline plot/tree-block mapping, seasonal care/frost logging, local-first harvest batch queueing, and sequential single-grower reconnect sync (`EP-01`–`EP-04`), protecting capacity for read-only wholesale buyer directory + harvest lot CSV export (`EP-05`) and field-validated CV prototyping in `Next`, while excluding payment custody, drone/multispectral/IoT probe ingestion, and multi-currency auction bidding behind a strict **Negative Scope Fence**.

## 2. Target Personas

- **Persona A (`Walnut Producer / Grower`)**: Commercial or homestead walnut grower managing mapped orchard blocks (`EP-01`), seasonal care & frost logs (`EP-02`), offline harvest batches (`EP-03`/`EP-04`), and CSV lot exports (`EP-05`) in cellular dead zones.
- **Persona B (`Wholesale Buyer`)**: Listed in the read-only wholesale buyer directory (`EP-05` / `Next`) with optional B2B negotiation workflows gated beyond Phase 1 `Now` commitments.
- **Persona C (`Dual-Role Producer-Wholesaler`)**: Operates as a wholesaler with `enableOrchardTools` enabled.
- **Persona D (`Platform & ML Admin`)**: Operates Web Admin Studio (`walnut.pinarlik.com`) for `Next` dataset curation/Tab 5 training (`walnut_canopy`, `walnut_ground`), care broadcasts, and moderation.

## 3. EGM 7-Lens Brainstorm Risk Matrix

Synthesized from fresh-context Goldfish audits across Contrarian/YAGNI (`egm-zoom-out`), Architecture Economics/Migration/SRE/Tech Debt (`egm-design`), Developer Handover Comprehension (`egm-comprehension`), Launch Implementation Readiness (`egm-implementation-readiness`), and TRIZ Inventive Catalyst (`egm-inventive-catalyst`):

| Lens | Top Objection / Risk | Mitigation / Boundary Chosen |
| :--- | :--- | :--- |
| **1. Contrarian / YAGNI** | Building 7 broad domains (`shop.tsx`, B2B negotiation, community chat, read-only CV preview, external weather/Tuya telemetry) before validating offline grower retention created severe pre-PMF surface bloat and crossed the `Won't Have` / `Later` boundaries. | Enforce `ADR-003` Portfolio MoSCoW (`55% Must / 25% Should / 20% Could / Won't Have` Negative Scope Fence) + Launch-Ring gating so Phase 1 ships `EP-01`–`EP-04` cleanly while deferring/gating premature `Next`/`Later`/`Won't` surfaces. |
| **2. Cost & Economics** | Public `googleMapsApiKey` in `careDefaults` risked quota abuse; root Convex subscriptions mounted 11+ marketplace/chat queries everywhere; Open-Meteo mount polling & unlimited `_storage` blobs lacked TTL/caps. | Stripped `googleMapsApiKey` & `google_hybrid` (`ADR-002`); keep free zero-key maps with `<= 18` offline tiles/field; external weather/sensor feeds deferred to `Later` horizon (`ADR-003`). |
| **3. UX & Ergonomics** | Brand-new devs hit ignored `docs/` and missing bootstrap scaffolding (`AGENTS.md`, `.agents/`, `docs/adrs/`, `docs/project-log.md`). | Bootstrapped `AGENTS.md`, `.agents/`, `docs/adrs/`, `docs/project-log.md`, and `docs/ai-customizations-guide.md`; added selective `.gitignore` exceptions (`!docs/adrs/`, `!docs/epic/`, `!docs/project-log.md`, `!docs/ai-customizations-guide.md`). |
| **4. Migration & Compatibility** | Unordered `sqliteCache.ts` version upgrades; unversioned `yoloScans` mixing simulated vs `.tflite` frames; missing `schemaVersion` on rural payloads. | Fixed ordered SQLite `PRAGMA user_version` (`< 3`, `< 4`) migration runner; labeled `CALIBRATION` vs `TFLITE LIVE` in `yoloService.ts`/`scanner.tsx`. |
| **5. Observability & SRE** | `networkQualityService.ts` defaults to `'4g'` on native RN when `navigator.connection` is undefined (bypassing `2g`/`3g` gate); silent fallback when `.tflite` weights are missing; `backend/server.py` lacked token/CORS enforcement. | Enforced `ADMIN_WORKER_TOKEN` + explicit CORS allowlist in `backend/server.py`, fail-hard `export_weights.py`, explicit `CALIBRATION` badge in `scanner.tsx`; native `@react-native-community/netinfo` remains an open pre-Play blocker. |
| **6. Tech Debt & Maintenance** | Monolithic 3,081-line `ConvexClerkProvider.tsx` using untyped `anyApi`; legacy path drift in local architecture notes. | Added typed `convex/_generated/api` guardrail in `.agents/rules/architecture-and-conventions.md` for all new/updated calls; handled `thread_message` moderation (`ADR-002`). |
| **7. Inventive Catalyst (TRIZ)** | Contradiction between keeping built code vs clean Phase 1 release compliance (`Won't Have` fence & unready `.tflite` weights). | Retain built code in-repo where safe behind `appConfig` Launch Rings / calibration capture while launching `Now` offline grower core first, and implementing missing `EP-05` Harvest Lot CSV Export without multi-currency auction engines. |

## 4. PESTEL Invariants & Required ADR Boundaries

| Dimension | Non-Negotiable Constraint / Trigger | Linked ADR / Target Guardrail |
| :--- | :--- | :--- |
| **Political / Legal** | Zero in-app payment escrow, invoicing settlement, or funds custody in Phase 1 (regulatory/KYC perimeter trigger). Partner settlement only via licensed 3rd-party provider in `Later`. | `ADR-003` / `Won't Have` Negative Scope Fence |
| **Economic** | Enforce `<= 60%` DSDM Must-Have effort ceiling (`55%` Must / `25%` Should / `20%` Could contingency); zero paid map API keys. | `ADR-002`, `ADR-003` |
| **Social / Technological** | Remote orchards lack cellular coverage: offline-first plot mapping, seasonal logs, local map tiles, and SQLite WAL 1-by-1 FIFO sync (`wifi`/`4g`/`5g`) with single-grower field lock (`OWNERSHIP_REJECTED`). | `ADR-001`, `ADR-002`, `ADR-003` |
| **Environmental / Operational** | Strict walnut focus; prohibit live drone imagery, multispectral satellite telemetry, and IoT soil-probe ingestion from Phase 1 core (`Won't Have`). | `ADR-003` |

## 5. Portfolio MoSCoW (`<= 60%` Must Ceiling) & WSJF Now–Next–Later Roadmap

- **Must Have (`55%` planned effort — under `60%` DSDM ceiling)**:
  - `EP-01` Offline Orchard Plot & Tree-Block Registry (`Now`)
  - `EP-02` Seasonal Tree Care, Irrigation & Frost-Event Field Log (`Now`)
  - `EP-03` Harvest Batch & Yield Weight Recording with Offline Queueing (`Now`)
- **Should Have (`25%` planned effort)**:
  - `EP-04` Sync-on-Reconnect Cloud Backup & Multi-Device Conflict Resolution (`Now`)
- **Could Have (`20%` planned effort — protected delivery contingency)**:
  - `EP-05` Read-Only Wholesale Buyer Contact Directory & Harvest Lot CSV Export (`Next`)
  - Assisted CV Yield Estimation Prototyping once real orchard photo baselines exist (`Next`)
- **Later (`Exploratory — Uncommitted`)**:
  - Regulated partner-hosted wholesale settlement (licensed third-party provider, never custom custody) and external live weather/sensor API feeds.
- **Won't Have — Phase 1 (`Explicit Negative Scope Fence`)**:
  - In-app payment escrow, invoicing settlement, or funds custody; live drone imagery, multispectral satellite telemetry, or IoT soil-probe ingestion; automated multi-currency wholesale auction bidding engine.

## 6. `/grill-me` Resolved Decision Log

| # | Decision Branch / Trade-Off | Resolved Choice | Rationale |
| :--- | :--- | :--- | :--- |
| 1 | Authoritative Phase 1 Scope Cut vs Unbounded Feature Set | **Lock `ADR-003` (`55% Must / 25% Should / 20% Could / Won't Have` Fence)** | Keeps core offline grower utility (`EP-01`–`EP-04`) shippable now without regulatory/custody or IoT/CV scope creep. |
| 2 | Orchard field ownership under offline sync | **Strictly one grower per `orchardField` (`ADR-001`)** | Eliminates offline merge conflicts via `by_local_field_id` + `OWNERSHIP_REJECTED`. |
| 3 | Rural offline upload strategy | **Strict 1-by-1 FIFO upload on Wi-Fi / 4G / 5G (`ADR-001`)** | Avoids bulk poison-pill failures and 2G/3G stalls while confirming per-record ACKs. |
| 4 | Map provider economics & offline guidance | **Free zero-key maps + permissioned `<= 18` tile cache/field (`ADR-002`)** | Eliminates leaked API keys while giving growers zero-signal map guidance. |

## 7. Pre-Launch Scope-Creep & Readiness Action Checklist

Tracking details, unit economics, scored risks, and sprint slices live in [feasibility-study.md](./feasibility-study.md), [swot-risk-register.md](./swot-risk-register.md), and [delivery-plan.md](./delivery-plan.md):

1. **Gate/Reconcile Scope Creep (`ADR-003`, `RSK-005`)**: Disable or feature-gate premature `Won't Have` / `Later` surfaces before v1 release (`app/shop.tsx` hardware checkout, multi-currency `price_offer` marketplace negotiations, open `community.tsx` chat, `app/sensor-settings.tsx` Tuya slots, and external weather polling) unless promoted via a new ADR.
2. **Deliver Missing `Could Have` Item (`EP-05`)**: Add pure offline/local **Harvest Lot CSV Export** & keep buyer directory read-only for `Next`.
3. **Production CV Gate (`EPIC-03` / `EPIC-07`, `RSK-001`)**: Keep `scanner.tsx` in explicit `CALIBRATION` preview (`Next`) until real trained `.tflite` weights (`weights/manifest.json` `ready: true`) and native TFLite binding exist.
4. **Native Network Gate & Packaging (`EPIC-04` / `EPIC-07`, `RSK-002` / `RSK-003`)**: Install `@react-native-community/netinfo` for real cellular generation checks, add `eas.json` + missing app icons (`icon.png`, `adaptive-icon.png`), and set `targetSdkVersion: 35`.
