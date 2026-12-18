# Detailed Persona Dossiers (`WalnutIQ: Tree Care & AI Count`)

> **Last Verified**: 2026-12-18  
> **Companion Index**: [README.md](./README.md)

---

## P-01 — Commercial & Homestead Walnut Grower (`Core Primary End-User`)
- **Context & Environment**: Commercial or homestead walnut producer operating Android/iOS mobile devices across rural orchard blocks with intermittent or absent cellular service. Year-1 pilot operations are capped at `<= 25` partner orchards (`FEAS-WALNUTIQ-001`) under a target `£19/orchard/month` subscription and `£2.85/orchard` COGS cap.
- **Jobs-to-be-Done (Goals)**:
  - Authenticate via Google, email, or phone (`Clerk`) and map individual orchard plots and tree blocks (`EP-01`).
  - Cache free, zero-key map tiles locally (`<= 18` tiles/field across `esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap`) for offline field orientation (`ADR-002`).
  - Log seasonal walnut phenology, pruning, irrigation notes, and frost-event checklists (`EP-02`) and read targeted admin care broadcasts.
  - Record harvest batch weights and field observations offline in `expo-sqlite` WAL (`user_version = 4`) and sync reliably 1-by-1 in FIFO order when `wifi`/`4g`/`5g` returns (`EP-03`, `EP-04`, `ADR-001`).
- **Pain Points & Constraints**:
  - Cellular dead zones, `2g`/`3g` stalls, and captive farm Wi-Fi portals cause bulk upload failures or lost harvest records without `ADR-001` sequential FIFO ACKs and `OWNERSHIP_REJECTED` tenant isolation.
  - Uncontrolled scope bloat (e.g., premature hardware checkout or uncalibrated CV) distracts from core harvest and care logging; requires clear calibration status (`CALIBRATION` badge while `weights/manifest.json` `ready: false`).
  - Needs GDPR/Google Play account deletion and privacy transparency (`app/legal.tsx`).
- **Primary Channels & Touchpoints**: `app/auth.tsx`, `app/(tabs)/index.tsx` (`OrchardFieldsSection.tsx`, `FieldNeighborhoodSnapshot.tsx`), `app/(tabs)/calendar.tsx`, `app/(tabs)/analytics.tsx`, `app/legal.tsx`, `src/services/sqliteCache.ts`, `src/services/offlineSyncService.ts`.
- **Traced Epics, Stories & ADRs**: `EPIC-01`, `EPIC-02`, `EPIC-04`, `EPIC-07`, `US-001`, `US-002`, `US-003`, `US-004`, `US-007`, `US-008`, `US-013`, `ADR-001`, `ADR-002`, `ADR-003` (`EP-01`–`EP-04`).
- **Diagram Actor Role**: `U_GROWER` (`01-c4-system-context.mmd`), `ACT_GROWER` (`04-uml-use-case.mmd`), `Lane 1: Walnut Grower (Field / Offline)` (`11-bpmn-swimlane.mmd`), `E_GROWER` (`12-dfd-level-0-and-1.mmd`).
- **Negative Scope / Guardrails**: No multi-user shared orchard team RBAC (`EPIC-08` / `US-015`; strictly one grower per `localFieldId` via `ADR-001`), no live Tuya irrigation valve actuation or drone/multispectral/soil-probe telemetry (`ADR-003` Negative Scope Fence), and no unlabelled simulated YOLO counts passed off as production `.tflite` inference (`ADR-002`).

---

## P-02 — Dual-Role Producer-Wholesaler (`High-Value / Commercial / Power User`)
- **Context & Environment**: Larger commercial walnut producer or grower-cooperative lead configured as a wholesaler with `enableOrchardTools: true` in `convex/users.ts`, managing both field operations and wholesale buyer outreach from a single mobile account.
- **Jobs-to-be-Done (Goals)**:
  - Use full orchard mapping, care calendar, analytics, and offline harvest batch logging (`Now` `EP-01`–`EP-04`) without tab label truncation or clipping (`app/(tabs)/_layout.tsx`).
  - Preview canopy and ground walnut counting (`app/(tabs)/scanner.tsx`) in explicit `CALIBRATION` mode while real orchard photo baselines are collected for `Next` assisted CV prototyping (`EPIC-03`).
  - Export structured harvest lot records (planned `EP-05` Harvest Lot CSV Export, currently a tracked gap in `FEAS-WALNUTIQ-001`) and publish verified opt-in crop listings (`app/(tabs)/marketplace.tsx`).
- **Pain Points & Constraints**:
  - Must navigate both orchard tools and wholesale tabs cleanly on compact mobile viewports (`tabBarAllowFontScaling: false`).
  - Needs transparent separation between validated `Now` harvest weights and `Next` `CALIBRATION` preview counts (`yoloService.ts`) so commercial lot estimates are never overstated.
  - Note: Existing live multi-currency `price_offer` threads (`marketplace.tsx`) and `app/shop.tsx` hardware checkout are flagged under `ADR-003` as over-built prototypes requiring Launch-Ring gating in Phase 1.
- **Primary Channels & Touchpoints**: `app/(tabs)/_layout.tsx` (`enableOrchardTools: true`), `app/(tabs)/index.tsx`, `app/(tabs)/scanner.tsx`, `app/(tabs)/analytics.tsx`, `app/(tabs)/marketplace.tsx`, `convex/marketplace.ts`.
- **Traced Epics, Stories & ADRs**: `EPIC-01`, `EPIC-02`, `EPIC-03`, `EPIC-04`, `EPIC-05`, `US-001`, `US-003`, `US-005`, `US-007`, `US-009`, `ADR-001`, `ADR-002`, `ADR-003`.
- **Diagram Actor Role**: Dual-role path across `U_GROWER` & `U_BUYER` (`01-c4-system-context.mmd`), `ACT_GROWER` & `ACT_BUYER` (`04-uml-use-case.mmd`), `Lane 1` + `Lane 4` (`11-bpmn-swimlane.mmd`), `E_GROWER` / `E_BUYER` (`12-dfd-level-0-and-1.mmd`).
- **Negative Scope / Guardrails**: No automated multi-currency wholesale auction bidding, in-app payment escrow, or invoicing settlement in Phase 1 (`ADR-003` Negative Scope Fence); `EP-05` remains scoped to read-only buyer discovery and local Harvest Lot CSV Export (`Next`) until promoted by a superseding ADR.

---

## P-03 — Wholesale Walnut Buyer (`Secondary / Adjacent / Next-Horizon User`)
- **Context & Environment**: Regional or export walnut buyer signed in via Clerk with `accountType: wholesaler` and `enableOrchardTools: false`, operating on stable office/warehouse connectivity during `Next` (`EP-05`) validation and `Later` (`EPIC-08`) commercial expansion.
- **Jobs-to-be-Done (Goals)**:
  - Access a streamlined buyer-only mobile shell with orchard-only tabs hidden via `Tabs.Protected` (`US-001`).
  - Browse the read-only wholesale buyer/grower directory and published walnut lots by variety, form, kernel grade, and caliber (`EP-05`, `US-009`).
  - Initiate opt-in off-platform contact (`showPhone` / `showWhatsapp` / `showEmail`) and request harvest lot provenance/CSV sheets prior to farm-gate inspection.
- **Pain Points & Constraints**:
  - Cluttered orchard care/scanner tabs degrade buyer usability when `enableOrchardTools` is false.
  - Contact privacy and UGC safety require strict opt-in visibility flags (`wholesalerProfiles` / `users`), user blocking (`userBlocks`), and abuse reporting (`marketplaceReports` in `convex/marketplace.ts`, `RSK-008`).
  - Live multi-currency `price_offer` (`TRY`/`USD`/`EUR`) negotiation threads exceed the `EP-05` (`Could Have` / `Next`) read-only directory boundary and await Launch-Ring gating or Phase 2 promotion.
- **Primary Channels & Touchpoints**: `app/auth.tsx`, `app/(tabs)/_layout.tsx` (`enableOrchardTools: false`), `app/(tabs)/marketplace.tsx`, `convex/marketplace.ts`, `convex/users.ts`.
- **Traced Epics, Stories & ADRs**: `EPIC-01`, `EPIC-05`, `EPIC-08`, `US-001`, `US-009`, `US-010`, `US-015`, `ADR-003` (`EP-05`).
- **Diagram Actor Role**: `U_BUYER` (`01-c4-system-context.mmd`), `ACT_BUYER` (`04-uml-use-case.mmd`), `Lane 4: Wholesale Buyer (Directory & Inquiry)` (`11-bpmn-swimlane.mmd`), `E_BUYER` (`12-dfd-level-0-and-1.mmd`).
- **Negative Scope / Guardrails**: No in-app funds custody, escrow settlement, invoicing, or automated multi-currency auction bidding in Phase 1 (`ADR-003` Won't Have Fence); licensed third-party partner settlement is deferred to `Later` (`EPIC-08` / `US-015`).

---

## P-04 — Gloved Dead-Zone Rural Orchardist (`Accessibility / Mobile-Only / Low-Connectivity Edge User`)
- **Context & Environment**: Field grower working outdoors in bright sunlight, dusk, or harvest dust while wearing work gloves on mid-range Android hardware (`NFR-002`, `NFR-008`), enduring `72h+` offline orchard bursts (`4,500` structured rows / `300` thumbnails `< 80 MB`) and `2g`/`3g` cell-edge handoffs.
- **Jobs-to-be-Done (Goals)**:
  - Tap navigation tabs, field map downloads, and harvest log actions effortlessly with gloved hands (`48dp+` minimum interactive targets and non-clipped single-line tab labels).
  - Read orchard status clearly under glare or dusk via `system` (default), `light`, or `dark` high-contrast themes (`US-002`).
  - Capture harvest weights and field blocks without signal loss, pausing automatically on `2g`/`3g`/`offline` and recovering cleanly from stale `IN_FLIGHT` leases (`> 60_000 ms`) or OS app kills (`ADR-001`).
- **Pain Points & Constraints**:
  - Open pre-Play blocker (`RSK-002` / `FEAS-WALNUTIQ-001`): `networkQualityService.ts` currently defaults to `'4g'` on native React Native when `navigator.connection` is undefined; `@react-native-community/netinfo` integration is required before field release.
  - Mid-range Android devices face thermal/RAM pressure (`<= 220 MB` target ceiling, `RSK-007`) during multi-frame CV capture, requiring single-frame processing and compressed (`quality: 0.4`) image capture.
  - Font scaling or small tap targets break gloved usability (`NFR-008`, `RSK-009`).
- **Primary Channels & Touchpoints**: `app/(tabs)/_layout.tsx`, `src/components/OrchardFieldsSection.tsx`, `src/services/networkQualityService.ts`, `src/services/offlineSyncService.ts`, `src/services/offlineMapCacheService.ts`, `src/services/sqliteCache.ts`, `app/(tabs)/scanner.tsx`.
- **Traced Epics, Stories & ADRs**: `EPIC-01`, `EPIC-02`, `EPIC-04`, `US-001`, `US-002`, `US-003`, `US-007`, `US-008`, `ADR-001`, `ADR-002` (`NFR-001`, `NFR-002`, `NFR-008`, `RSK-002`, `RSK-007`, `RSK-009`).
- **Diagram Actor Role**: Covered by `U_GROWER` (`01-c4-system-context.mmd`), `ACT_GROWER` (`04-uml-use-case.mmd`), `Lane 1` -> `Lane 2` `wifi / 4g / 5g?` signal gate (`11-bpmn-swimlane.mmd`), `E_GROWER` -> `B1_NET` Strong Signal Gate (`12-dfd-level-0-and-1.mmd`).
- **Negative Scope / Guardrails**: No background bulk uploads over `2g`/`3g` (`ADR-001`), no paid map tile APIs (`ADR-002`), no unbounded local tile hoarding (`<= 18` tiles/field cap), and no deletion of unsynced (`PENDING_UPLOAD`, `IN_FLIGHT`, `NEEDS_REVIEW`) SQLite rows during the 14-day local purge.

---

## P-05 — Platform & ML Studio Admin / Solo Tech Lead (`Internal Operator / Maintainer / Business Owner`)
- **Context & Environment**: Solo technical lead and platform administrator managing the 4-tier WalnutIQ stack (`Expo`, `Convex`, `web-app/` internal Vite portal, and local `backend/server.py` FastAPI + Ultralytics YOLO worker) under strict `WIP: 2` verification and `<= £2.85/orchard` COGS guardrails (`RSK-004`, `RSK-006`).
- **Jobs-to-be-Done (Goals)**:
  - Publish global `careDefaults` (restricted to the 4 free map providers per `ADR-002`) and schedule targeted `careNotifications` (`MobileCareBroadcasts.tsx`).
  - Moderate UGC reports (`marketplaceReports`), user blocks, `thread_message` violations, and disputes (`cleared_unfounded` / `policy_removed` with `reDisputeLocked` in `MarketplaceDisputesTab.tsx`).
  - Curate isolated `walnut_canopy` and `walnut_ground` datasets via `2_clip_filter_and_classify.py`, validate class balance (`GET /api/training/dataset-check`), train `YOLOv8`/`YOLO11`/`YOLO26` (`POST /api/jobs/train`), and run fail-hard `.tflite` export (`POST /api/jobs/export-weights`, `export_weights.py`) in `LocalTrainingTab.tsx` (`EPIC-03`, `EPIC-06`).
  - Execute Google Play closed testing, EAS Android AAB builds (`eas.json`, `targetSdkVersion: 35`, app icons), and release verification (`npm run typecheck`, `npm test`, `pnpm --prefix web-app run build`, `py_compile`).
- **Pain Points & Constraints**:
  - Solo verification bandwidth risks bottlenecks across 3,081-line `ConvexClerkProvider.tsx` (`anyApi` legacy calls) and multi-tier releases (`RSK-004`).
  - `weights/manifest.json` currently has `ready: false` / `fallbackSimulation: true`, and `eas.json` + app icons + `@react-native-community/netinfo` remain open pre-Play blockers (`RSK-001`, `RSK-003`).
  - Must enforce Launch-Ring gating on premature `Won't Have` / `Later` prototypes (`app/shop.tsx`, `community.tsx`, multi-currency offers, Tuya/weather polling) before Phase 1 release (`RSK-005`).
- **Primary Channels & Touchpoints**: `web-app/src/App.tsx`, `web-app/src/components/LocalTrainingTab.tsx`, `web-app/src/components/MobileCareBroadcasts.tsx`, `web-app/src/components/MarketplaceDisputesTab.tsx`, `web-app/src/components/ShopAdminTab.tsx`, `backend/server.py`, `backend/yolo/scripts/export_weights.py`, `weights/manifest.json`, `convex/careBroadcasts.ts`, `convex/marketplace.ts`, `convex/shop.ts`.
- **Traced Epics, Stories & ADRs**: `EPIC-03`, `EPIC-06`, `EPIC-07`, `US-006`, `US-011`, `US-012`, `US-013`, `US-014`, `ADR-002`, `ADR-003`.
- **Diagram Actor Role**: `U_ADMIN` (`01-c4-system-context.mmd`), `ACT_ADMIN` (`04-uml-use-case.mmd`), `Lane 3: Platform & ML Admin (Web Studio + FastAPI)` (`11-bpmn-swimlane.mmd`), `B1_WORKER` -> `TB2` / `TB3` (`12-dfd-level-0-and-1.mmd`).
- **Negative Scope / Guardrails**: Internal `web-app/` must remain `noindex, nofollow` (`web-app/index.html`, `robots.txt`); `backend/server.py` must enforce `ADMIN_WORKER_TOKEN` and explicit `ALLOWED_CORS_ORIGINS` (never `*`); no paid `googleMapsApiKey` fields or raw card custody (`ADR-002`, `ADR-003`).

---

## P-06 — Store Reviewers, Auth/Map/Dataset Providers & Discovery Crawlers (`Automated Ecosystem / Discovery Actor`)
- **Context & Environment**: External automated verification pipelines, identity/tile/dataset providers, and public search/AI crawlers interacting with WalnutIQ's release artifacts, public metadata, and zero-key external endpoints.
- **Jobs-to-be-Done (Goals)**:
  - **Google Play / App Store Reviewers**: Audit `com.walnutiq.analysis` Data Safety declarations, permission rationales (`CAMERA`, `POST_NOTIFICATIONS`, `ACCESS_FINE_LOCATION`), Privacy/Account Deletion links (`app/legal.tsx`), and UGC report/block enforcement during 14-day closed testing (`US-013`).
  - **Clerk & Convex Auth**: Verify JWT sessions (`convex/auth.config.ts`) across mobile Expo and `web-app/` without exposing server secrets.
  - **Free Tile & Dataset Providers**: Serve zero-key map tiles (`esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap` per `ADR-002`) and public training image sources (Hugging Face `WalnutData` / web image sources via `backend/yolo/`).
  - **Search & AI Discovery Crawlers**: Respect `Disallow: /` and `noindex, nofollow` on internal `web-app/`, while indexing public `MobileApplication` JSON-LD, `llms*.txt`, `sitemap.xml`, and IndexNow updates on the companion marketing site (`pinarlik.com/walnutIQ`).
- **Pain Points & Constraints**:
  - Play Console rejects binaries that misrepresent unready AI (`CALIBRATION` vs live TFLite), omit UGC report/block controls, or fail API 35 / Data Safety alignment (`RSK-003`, `RSK-008`).
  - Unbounded tile scraping or paid map API keys risk provider throttling and cost overruns (`ADR-002`, `RSK-006`).
  - Internal `web-app/` (`walnut-ml-datasets.odcs.yaml` / Studio UI) must never leak into public search indices.
- **Primary Channels & Touchpoints**: `app.json`, `app.config.ts`, `app/legal.tsx`, `convex/auth.config.ts`, `src/utils/mapTileProviders.ts`, `web-app/index.html`, `web-app/public/robots.txt`, `docs/02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md`, `pinarlik.com/walnutIQ` companion pages.
- **Traced Epics, Stories & ADRs**: `EPIC-02`, `EPIC-06`, `EPIC-07`, `US-011`, `US-013`, `ADR-002`, `ADR-003`.
- **Diagram Actor Role**: `EXT_CLERK`, `EXT_MAPS`, `EXT_HF`, `EXT_PLAY` (`01-c4-system-context.mmd`), External Actors supporting `UC-01` / `UC-07` / `UC-08` (`04-uml-use-case.mmd`), `Lane 3` dataset import (`11-bpmn-swimlane.mmd`), `E_WEB` & `B1_CLERK` (`12-dfd-level-0-and-1.mmd`).
- **Negative Scope / Guardrails**: Zero third-party ad SDKs (`US-013`), zero paid Google Maps keys (`ADR-002`), zero indexing of internal `web-app/` admin/ML studio (`noindex, nofollow` + `Disallow: /`), and zero raw grower PII or EXIF GPS coordinates passed into public/ML datasets (`TB3` CRISP-ML(Q) anonymisation gate in `12-dfd-level-0-and-1.mmd`).

---

## P-07 — Cross-Tenant Tamperer, UGC Spammer & Phase-1 Fence Demand (`Adversarial / Misuse / Anti-Persona`)
- **Context & Environment**: Malicious actors, buggy/tampered clients, spam accounts, or out-of-scope feature demand attempting to exploit multi-tenant sync, client-side pricing, unauthenticated ML worker routes, UGC channels, or Phase 1 scope boundaries.
- **Jobs-to-be-Done (Misuse / Blocked Vectors)**:
  - Attempt cross-grower writes or overwrites against another grower's `orchardFields` (`localFieldId`) or replay duplicate offline `harvestBatches` to inflate yields (`ADR-001`).
  - Submit malformed/poison-pill sync records to stall sequential FIFO queues, tamper with client-submitted `shopOrders` totals, or inject raw card data (`ADR-001`, `ADR-002`).
  - Flood `marketplaceMessages`, `marketplaceListings`, or `community.tsx` with spam/abusive UGC, or re-open resolved disputes (`RSK-008`).
  - Call `backend/server.py` training/export endpoints without `ADMIN_WORKER_TOKEN` or from unauthorized CORS origins, or push `Won't Have` features (payment escrow, multi-currency auction bidding, drone/multispectral/IoT soil-probe ingestion) into Phase 1 (`ADR-003`).
- **Pain Points & Constraints (System Defenses)**:
  - Blocked by `by_local_field_id` single-grower ownership lock (`OWNERSHIP_REJECTED`) and compound `(userId, localRecordId)` deduplication in `convex/orchardFields.ts` & `convex/sync.ts`.
  - Poison-pill payloads are isolated to `NEEDS_REVIEW` without halting valid queued batches (`ADR-001`).
  - `convex/shop.ts` computes prices strictly server-side from `shopProducts` (`by_sku`); `convex/marketplace.ts` enforces `marketplaceReports`, `userBlocks`, `thread_message` scrubbing, and `reDisputeLocked`.
  - `backend/server.py` enforces `ADMIN_WORKER_TOKEN` + explicit `ALLOWED_CORS_ORIGINS`, while `ADR-003` blocks escrow/custody, multi-currency auctions, and IoT/drone ingestion via the Negative Scope Fence.
- **Primary Channels & Touchpoints**: `convex/orchardFields.ts`, `convex/sync.ts`, `convex/shop.ts`, `convex/marketplace.ts`, `backend/server.py`, `src/services/offlineSyncService.ts`, `tests/offlineSync.adr001.test.ts`.
- **Traced Epics, Stories & ADRs**: `EPIC-04`, `EPIC-05`, `EPIC-07`, `EPIC-08`, `US-008`, `US-010`, `US-012`, `US-013`, `US-015`, `US-016`, `ADR-001`, `ADR-002`, `ADR-003`.
- **Diagram Actor Role**: `FENCE` (`NF_PAY`, `NF_IOT`, `NF_AUCTION` in `01-c4-system-context.mmd`), blocked outside `SYS_UC` (`04-uml-use-case.mmd`), `OWNERSHIP_REJECTED` -> `NEEDS_REVIEW` quarantine path in `Lane 2` (`11-bpmn-swimlane.mmd`), and rejected at `TB1` (`B1_CLERK`, `B1_WORKER`) & `TB2` (`D_FIELDS`, `D_SHOP`) (`12-dfd-level-0-and-1.mmd`).
- **Negative Scope / Guardrails**: Strictly denied all cross-tenant field writes, bulk sync bypasses, client-trusted pricing, raw card storage, unauthenticated FastAPI access, and Phase 1 `Won't Have` surface activation (`ADR-001`, `ADR-002`, `ADR-003`).
