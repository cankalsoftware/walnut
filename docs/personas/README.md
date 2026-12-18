# Project Personas & Audience Registry (`WalnutIQ: Tree Care & AI Count`)

> **Last Verified**: 2026-12-18  
> **Source of Truth**: Derived from `docs/epic/`, `docs/adrs/`, and `.agents/rules/` — consumed downstream by `docs/architecture/diagrams/`.

## 1. Executive Persona Roster (`>= 7` Required)

| ID | Persona Name | Archetype | Horizon / Priority | Primary Touchpoints | Traced Epics & ADRs |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P-01** | Commercial & Homestead Walnut Grower | Core Primary End-User | `Must-Have` / `Should-Have` (`Now` — `EP-01`–`EP-04`) | `app/auth.tsx`, `app/(tabs)/index.tsx` (`OrchardFieldsSection.tsx`), `app/(tabs)/calendar.tsx`, `app/(tabs)/analytics.tsx`, `app/legal.tsx`, `sqliteCache.ts` WAL v4 | `EPIC-01`, `EPIC-02`, `EPIC-04`, `US-001`–`US-004`, `US-007`, `US-008`, `ADR-001`, `ADR-002`, `ADR-003` |
| **P-02** | Dual-Role Producer-Wholesaler | High-Value / Commercial / Power User | `Must-Have` (`Now` orchard ops) + `Could-Have` (`Next` `EP-05` & CV preview) | Dual-role `app/(tabs)/_layout.tsx` (`enableOrchardTools: true`), `app/(tabs)/index.tsx`, `app/(tabs)/scanner.tsx` (`CALIBRATION`), `app/(tabs)/marketplace.tsx`, `app/(tabs)/analytics.tsx` | `EPIC-01`, `EPIC-02`, `EPIC-03`, `EPIC-04`, `EPIC-05`, `US-001`, `US-003`, `US-005`, `US-007`, `US-009`, `ADR-001`, `ADR-002`, `ADR-003` |
| **P-03** | Wholesale Walnut Buyer | Secondary / Adjacent / Next-Horizon User | `Could-Have` (`Next` — `EP-05` read-only directory) / `Later` (partner settlement) | `app/auth.tsx`, role-gated `app/(tabs)/_layout.tsx` (`enableOrchardTools: false`), `app/(tabs)/marketplace.tsx`, `convex/marketplace.ts` | `EPIC-01`, `EPIC-05`, `EPIC-08`, `US-001`, `US-009`, `US-015`, `ADR-003` |
| **P-04** | Gloved Dead-Zone Rural Orchardist | Accessibility / Mobile-Only / Low-Connectivity Edge User | `Must-Have` (`Now`) | `app/(tabs)/_layout.tsx` (`48dp+` targets, `tabBarAllowFontScaling: false`, high-contrast themes), `OrchardFieldsSection.tsx` (`<= 18` offline tiles), `networkQualityService.ts`, `offlineSyncService.ts`, `sqliteCache.ts` | `EPIC-01`, `EPIC-02`, `EPIC-04`, `US-001`, `US-002`, `US-003`, `US-007`, `US-008`, `ADR-001`, `ADR-002` (`NFR-001`, `NFR-002`, `NFR-008`, `RSK-002`, `RSK-007`, `RSK-009`) |
| **P-05** | Platform & ML Studio Admin / Solo Tech Lead | Internal Operator / Maintainer / Business Owner | `Must-Have` (`Now` compliance/moderation/ops) + `Could-Have` (`Next` ML Studio) | Internal Web Admin & ML Studio (`web-app/src/App.tsx`, `LocalTrainingTab.tsx`, `MobileCareBroadcasts.tsx`, `MarketplaceDisputesTab.tsx`, `ShopAdminTab.tsx`), `backend/server.py`, `backend/yolo/scripts/`, `weights/manifest.json`, EAS/CI checks | `EPIC-03`, `EPIC-06`, `EPIC-07`, `US-006`, `US-011`, `US-012`, `US-013`, `US-014`, `ADR-002`, `ADR-003` |
| **P-06** | Store Reviewers, Auth/Map/Dataset Providers & Discovery Crawlers | Automated Ecosystem / Discovery Actor | `Must-Have` (`Now` Play/Clerk/free tiles/robots) + `Could-Have` (`Next` HF datasets) | `app.json`, `app.config.ts`, `app/legal.tsx`, `convex/auth.config.ts`, `src/utils/mapTileProviders.ts`, `web-app/index.html` (`noindex, nofollow`), `web-app/public/robots.txt`, companion public site (`pinarlik.com/walnutIQ` JSON-LD / `llms*.txt` / `sitemap.xml` / IndexNow) | `EPIC-02`, `EPIC-06`, `EPIC-07`, `US-011`, `US-013`, `ADR-002`, `ADR-003` |
| **P-07** | Cross-Tenant Tamperer, UGC Spammer & Phase-1 Fence Demand | Adversarial / Misuse / Anti-Persona | `Guardrail` (`Won't Have` / Security Fence) | `convex/orchardFields.ts` (`OWNERSHIP_REJECTED`), `convex/sync.ts` (`NEEDS_REVIEW`), `convex/shop.ts` (server pricing), `convex/marketplace.ts` (`marketplaceReports`, `userBlocks`, `reDisputeLocked`), `backend/server.py` (`ADMIN_WORKER_TOKEN` + CORS allowlist), `ADR-003` Negative Scope Fence | `EPIC-04`, `EPIC-05`, `EPIC-07`, `EPIC-08`, `US-008`, `US-010`, `US-012`, `US-013`, `US-015`, `US-016`, `ADR-001`, `ADR-002`, `ADR-003` |

## 2. 7-Archetype Coverage Check
- [x] Core Primary End-User (`P-01`)
- [x] High-Value / Commercial / Power User (`P-02`)
- [x] Secondary / Adjacent / Next-Horizon User (`P-03`)
- [x] Accessibility / Mobile-Only / Low-Connectivity Edge User (`P-04`)
- [x] Internal Operator / Maintainer (`P-05`)
- [x] Automated Ecosystem / Discovery Actor (`P-06`)
- [x] Adversarial / Misuse / Anti-Persona (`P-07`)

## 3. Stage 4 Architecture Traceability Matrix

| Persona ID | `01-c4-system-context` | `04-uml-use-case` | `11-bpmn-swimlane` | `12-dfd-level-0-and-1` |
| :--- | :--- | :--- | :--- | :--- |
| **P-01** | `U_GROWER` | `ACT_GROWER` (`UC-01`, `UC-02`, `UC-03`, `UC-04`) | `Lane 1: Walnut Grower (Field / Offline)` -> `Lane 2: Mobile Queue & Convex Cloud` | `TB0` (`E_GROWER`) -> `TB1` (`B1_NET`, `B1_CLERK`) -> `TB2` (`D_FIELDS`, `D_USERS`) |
| **P-02** | `U_GROWER` + `U_BUYER` (dual-role `enableOrchardTools: true`) | `ACT_GROWER` + `ACT_BUYER` (`UC-01`–`UC-06`) | `Lane 1` + `Lane 4` | `TB0` (`E_GROWER` / `E_BUYER`) -> `TB1` -> `TB2` (`D_FIELDS`, `D_USERS`) |
| **P-03** | `U_BUYER` | `ACT_BUYER` (`UC-06`) | `Lane 4: Wholesale Buyer (Directory & Inquiry)` | `TB0` (`E_BUYER`) -> `TB1` (`B1_CLERK`) -> `TB2` (`D_USERS` Opt-In Contact Filtering) |
| **P-04** | `U_GROWER` (offline/low-connectivity edge mobile path) | `ACT_GROWER` (`UC-01`, `UC-02`, `UC-03`, `UC-04`) | `Lane 1` -> `Lane 2` (`wifi / 4g / 5g?` signal gate) | `TB0` (`E_GROWER`) -> `TB1` (`B1_NET` Strong Signal Gate) -> `TB2` (`D_FIELDS`) |
| **P-05** | `U_ADMIN` | `ACT_ADMIN` (`UC-07`, `UC-08`) | `Lane 3: Platform & ML Admin (Web Studio + FastAPI)` | `TB1` (`B1_WORKER` `ADMIN_WORKER_TOKEN` + CORS) -> `TB2` (`D_SHOP`, `D_USERS`) -> `TB3` (`P_REDACT`, `P_CHK`, `D_ML`) |
| **P-06** | `EXT_CLERK`, `EXT_MAPS`, `EXT_HF`, `EXT_PLAY` | External System Actors supporting `UC-01`, `UC-07`, `UC-08` | `Lane 3` (`A_PREP` Hugging Face / Scraper import & `.tflite` bundle) | `TB0` (`E_WEB`) -> `TB1` (`B1_CLERK`) -> `TB3` (`P_REDACT`, `D_ML`) |
| **P-07** | `FENCE` (`NF_PAY`, `NF_IOT`, `NF_AUCTION` blocked in Phase 1) | Guarded outside `SYS_UC` / rejected by `UC-04` & `UC-08` | `Lane 2` (`OWNERSHIP_REJECTED` -> `NEEDS_REVIEW` quarantine) | `TB1` (`B1_CLERK`, `B1_WORKER`) & `TB2` (`by_local_field_id`, server `shopOrders`, `marketplaceReports`) |

## 4. Next Step
Run **`architecture-diagrams-contracts`** after updating personas so Stage 4 C4 (`01-c4-system-context.mmd`), UML Use Case (`04-uml-use-case.mmd`), BPMN Swimlane (`11-bpmn-swimlane.mmd`), and DFD (`12-dfd-level-0-and-1.mmd`) diagrams explicitly surface `P-01`..`P-07` annotations alongside existing actor nodes. See detailed dossiers in [personas.md](./personas.md).
