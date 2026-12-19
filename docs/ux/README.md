# Stage 5 UX/UI Blueprints (`WalnutIQ: Tree Care & AI Count`)

> **Last Verified**: 2026-12-19  
> **Source of Truth**: Derived from shipped `app/`, `src/`, and `web-app/src/` code, [docs/personas/](../personas/README.md) (`P-01`–`P-07`), [docs/epic/](../epic/README.md) (`EPIC-01`–`EPIC-08`), [docs/adrs/](../adrs/README.md) (`ADR-001`–`ADR-003`), and [docs/architecture/diagrams/](../architecture/diagrams/README.md).

## 1. Blueprint Inventory

| Artefact | Purpose | Traced Scope |
| :--- | :--- | :--- |
| [user-journeys.md](./user-journeys.md) | 4 end-to-end journey maps annotated with emotional friction points, Nielsen's heuristics (`H1`–`H10`), and ADR mitigations | `P-01`–`P-07`, `EPIC-01`–`07`, `ADR-001`–`003` |
| [ia-and-page-anatomy.md](./ia-and-page-anatomy.md) | Mermaid navigation topology, HTML5 semantic landmark outlines (shipped + Stage 5 target), mobile 4-zone anatomy, and desktop keyboard `Tab` / roving-`tabindex` map | Expo Router `app/` + `web-app/src/App.tsx` + `backend/server.py` |
| [persona-device-matrix.md](./persona-device-matrix.md) | Adaptive breakpoint matrix (`360–430 px`, `768–1024 px`, `1280 px+`) plus Stage 4 attribute pruning & progressive disclosure ledger | `HarvestBatch`, `LocalCachedRecord`, `OrchardField`, `YoloScan`, `MarketplaceListing`, `WholesalerProfile` |
| [wireframes/README.md](./wireframes/README.md) | Git-tracked five-state `.drawio.svg` wireframe blueprints & annotations (editable in draw.io / Penpot) | Grower Capture, Offline Sync Queue, Wholesaler/Admin Adaptive Portal |

## 2. Shipped vs. Stage 5 Target Alignment Note
These blueprints document both **what is shipped today** across WalnutIQ's 4-tier codebase (`Expo SDK 57`, `expo-sqlite` WAL v4, `expo-camera`, Vite `web-app/`) and **the Stage 5/6 adaptive target** prescribed by the book:
- **Shipped Today**: Offline-first SQLite WAL v4 queue with 1-by-1 FIFO sync (`ADR-001`), free zero-key maps with `<= 18` offline tiles/field (`ADR-002`), live `expo-camera` with explicit `CALIBRATION` honesty badge (`weights/manifest.json` `ready: false`), role-protected bottom tabs (`Tabs.Protected`), and `noindex, nofollow` internal Vite admin/ML portal (`web-app/`).
- **Stage 5/6 Adaptive Polish Targets**: Top Offline Sync Pill (`"3 queued locally"`), pruned Harvest Verification Card with low-confidence `68%` amber manual override stepper and `56dp` gloved buttons, Daylight High-Contrast mode toggle, Launch-Ring focused 4-item Phase 1 grower tab bar (`Orchard | Care | Camera | Lots` per `ADR-003`), and Expanded Desktop `<nav>` sidebar + breadcrumbs + `:focus-visible` roving-`tabindex` batch triage table.

## 3. Maintenance Rule
- Whenever a route, tab guard, offline sync state, CV calibration/override control, responsive breakpoint, or contracted entity field (`HarvestBatch`, `LocalCachedRecord`, `OrchardField`, `YoloScan`, `MarketplaceListing`) changes, update the matching blueprint under `docs/ux/` and `docs/ux/wireframes/` in the same commit.
