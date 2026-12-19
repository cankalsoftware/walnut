# Project Scope, Epics & Developer Handover (`WalnutIQ: Tree Care & AI Count`)

> **Last Verified**: 2026-12-14  
> **Lifecycle Mode**: As-Built Reverse-Mapped + Consolidated Portfolio MoSCoW / WSJF / PESTEL Alignment ([ADR-003](../adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md))  
> **Purpose**: Authoritative baseline for project boundaries, Portfolio MoSCoW ceiling (`<= 60%` Must Have), WSJF Now–Next–Later sequencing, PESTEL invariants, user stories, scope-creep control, and developer handover.

## 1. Project Story & Problem Statement

**WalnutIQ: Tree Care & AI Count** (`Walnut Tree Care & AI Counter`) is an offline-first walnut orchard companion platform built for commercial walnut growers, homestead orchardists, wholesale walnut buyers, and platform ML/content administrators. It solves fragmented rural orchard operations by prioritizing offline orchard plot/tree-block mapping, seasonal walnut care/frost logging, and local-first harvest batch queueing (`Now`), followed by read-only buyer discovery, lot CSV exports, and assisted computer-vision prototyping (`Next`), while gating external telemetry and regulated payment settlement (`Later`) and blocking regulatory/complexity triggers via an explicit Phase 1 **Negative Scope Fence (`Won't Have`)**.

---

## 2. Portfolio MoSCoW Boundaries (`<= 60%` Must Ceiling), WSJF Roadmap & Negative Scope Fence

Consolidated directly into `docs/epic/` and locked in [ADR-003](../adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md):

| Portfolio Bucket / Code | MoSCoW (`Must` / `Should` / `Could` / `Won't`) | Planned Effort | WSJF Horizon | Mapped Repo Epics & Actual Status | Scope Creep / Audit Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`EP-01`** Offline Orchard Plot & Tree-Block Registry (local-first data capture) | **Must Have** | **55% total Must** *(<= 60% DSDM ceiling)* | **Now** *(Committed)* | [EPIC-01](./EPIC-01-mobile-shell-auth-and-theme.md), [EPIC-02](./EPIC-02-orchard-fields-care-and-sensors.md) (fields), [EPIC-07](./EPIC-07-google-play-and-production-release.md) (Play shell) | Shipped across `index.tsx`, `OrchardFieldsSection.tsx`, free maps + offline tile packs |
| **`EP-02`** Seasonal Tree Care, Irrigation & Frost-Event Field Log | **Must Have** | *(incl. in 55% Must)* | **Now** *(Committed)* | [EPIC-02](./EPIC-02-orchard-fields-care-and-sensors.md) (care calendar/logs) | Core calendar & care logs shipped; external Tuya/Weather feeds flagged below |
| **`EP-03`** Harvest Batch & Yield Weight Recording with Offline Queueing | **Must Have** | *(incl. in 55% Must)* | **Now** *(Committed)* | [EPIC-04](./EPIC-04-offline-first-harvest-and-field-sync.md) ([US-007](./stories/US-007-sequential-offline-harvest-sync-with-signal-gate.md)) | Shipped (`sqliteCache.ts` WAL v4, `harvestBatches`, 6/6 tests pass) |
| **`EP-04`** Sync-on-Reconnect Cloud Backup & Multi-Device Conflict Resolution | **Should Have** | **25%** | **Now** *(Committed)* | [EPIC-04](./EPIC-04-offline-first-harvest-and-field-sync.md) ([US-008](./stories/US-008-single-grower-ownership-and-14-day-local-purge.md)) | Shipped (`ADR-001` 1-by-1 FIFO ACK, single-grower lock, 14-day purge) |
| **`EP-05`** Read-Only Wholesale Buyer Contact Directory & Harvest Lot CSV Export | **Could Have** | **20%** *(protected contingency)* | **Next** *(Shaped / Pending validation)* | [EPIC-05](./EPIC-05-b2b-marketplace-community-and-shop.md) (scoped subset) | Buyer profiles exist, **Harvest Lot CSV Export is missing**, while live negotiation/chat/shop exceed `EP-05` |
| Assisted CV Yield Estimation Prototyping (once real orchard photo baselines exist) | **Could Have** | *(contingency)* | **Next** *(Shaped / Pending validation)* | [EPIC-03](./EPIC-03-ai-walnut-vision-pipeline.md), [EPIC-06](./EPIC-06-web-admin-and-ml-training-studio.md) | `scanner.tsx` (`CALIBRATION` preview, `weights/manifest.json` `ready: false`) & Tab 5 built early (`Next`) |
| Regulated partner-hosted wholesale settlement (3rd-party licensed provider) & external weather/sensor API feeds | **Won't / Deferred** | **0%** | **Later** *(Exploratory — Uncommitted)* | [EPIC-08](./EPIC-08-phase-2-v2-expansion.md), plus early hooks in `weatherApiService.ts` / `sensor-settings.tsx` | External live weather/Tuya telemetry built ahead of `Later` horizon |
| **Negative Scope Fence (`Won't Have — Phase 1`)**: In-app payment escrow / invoicing settlement / funds custody; live drone imagery, multispectral satellite telemetry, or IoT soil-probe ingestion; automated multi-currency wholesale auction bidding engine | **Won't Have (Phase 1)** | **0%** | **Negative Scope Fence** | [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) *(Fence)* | **Scope Creep Flagged**: `app/shop.tsx`, `convex/shop.ts`, multi-currency `price_offer` marketplace threads (`marketplace.tsx`), `community.tsx`, and Tuya sensor widgets cross this fence / `Later` |

> **PESTEL Invariants Summary** (Locked in [ADR-003](../adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md)):
> - **Political / Legal**: Zero in-app payment escrow, invoicing settlement, or funds custody in Phase 1 (regulatory perimeter trigger).
> - **Economic**: Strict `<= 60%` DSDM Must-Have ceiling (`55%` Must / `25%` Should / `20%` Could) + zero paid map API keys.
> - **Social / Technological**: Offline-first dead-zone operation (`SQLite WAL` + local field map packs) committed before cloud/AI/marketplace expansion.
> - **Environmental / Operational**: Single-grower field ownership (`ADR-001`) and read-only telemetry/logs prior to aerial/multispectral/IoT probe ingestion.

---

## 3. Epic Index

| Epic ID | Title | MoSCoW | Horizon | Status | Priority | Required ADRs | Linked Stories |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [EPIC-01](./EPIC-01-mobile-shell-auth-and-theme.md) | Mobile App Shell, Auth & Theme System (`EP-01` Shell) | Must | Now | Done | P0 | `ADR-003` | [US-001](./stories/US-001-clerk-auth-and-role-based-tabs.md), [US-002](./stories/US-002-theme-preference-and-legal-footer-links.md) |
| [EPIC-02](./EPIC-02-orchard-fields-care-and-sensors.md) | Orchard Fields, Care Calendar & Sensor Telemetry (`EP-01`/`EP-02` + `Later` Creep) | Must | Now *(Telemetry = Later)* | Done *(Scope Drift)* | P0 | `ADR-001`, `ADR-002`, `ADR-003` | [US-003](./stories/US-003-orchard-field-mapping-and-quadrant-sampling.md), [US-004](./stories/US-004-year-round-care-calendar-and-sensor-telemetry.md) |
| [EPIC-03](./EPIC-03-ai-walnut-vision-pipeline.md) | AI Walnut Vision — Assisted CV Prototyping (`Next`) | Could | Next | In Progress | P1 | `ADR-002`, `ADR-003` | [US-005](./stories/US-005-canopy-yield-count-and-ground-finder-scanner.md), [US-006](./stories/US-006-isolated-canopy-and-ground-yolo-export.md) |
| [EPIC-04](./EPIC-04-offline-first-harvest-and-field-sync.md) | Offline-First Harvest Queue & Cloud Sync (`EP-03` / `EP-04`) | Must / Should | Now | Done | P0 | `ADR-001`, `ADR-003` | [US-007](./stories/US-007-sequential-offline-harvest-sync-with-signal-gate.md), [US-008](./stories/US-008-single-grower-ownership-and-14-day-local-purge.md) |
| [EPIC-05](./EPIC-05-b2b-marketplace-community-and-shop.md) | Buyer Directory, Lot Export, B2B Threads & Shop (`EP-05` + `Won't Have` Creep) | Could *(Over-built)* | Next *(Fence Review)* | In Progress *(Scope Creep)* | P1 | `ADR-002`, `ADR-003` | [US-009](./stories/US-009-b2b-crop-listings-buy-requests-and-negotiation-threads.md), [US-010](./stories/US-010-grower-community-ugc-moderation-and-sensor-shop.md) |
| [EPIC-06](./EPIC-06-web-admin-and-ml-training-studio.md) | Web Admin Portal & ML Training Studio | Could | Next | Done | P1 | `ADR-002`, `ADR-003` | [US-011](./stories/US-011-dataset-curation-and-tab5-local-training-studio.md), [US-012](./stories/US-012-admin-care-broadcasts-shop-and-dispute-moderation.md) |
| [EPIC-07](./EPIC-07-google-play-and-production-release.md) | Google Play Compliance & Production Release (`Now` Baseline) | Must | Now | In Progress | P0 | `ADR-002`, `ADR-003` | [US-013](./stories/US-013-google-play-compliance-ugc-safety-and-eas-build.md), [US-014](./stories/US-014-production-weights-readiness-and-web-portal-deployment.md) |
| [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) | Negative Scope Fence (`Won't Have`) & `Later` Horizon | Won't | Later | Deferred | P2 | `ADR-003` | [US-015](./stories/US-015-phase2-b2b-escrow-and-shared-orchard-teams.md), [US-016](./stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md) |

### Analysis & Delivery Planning Artefacts
- [feasibility-study.md](./feasibility-study.md) — Technical spikes (`YOLO8/11/26` `.tflite`, SQLite WAL `v4` FIFO sync, free zero-key maps), `48dp` gloved UX / GDPR operational constraints, and Pilot-to-Scale unit economics (`£2.85/orchard` COGS cap).
- [swot-risk-register.md](./swot-risk-register.md) — Codebase-aligned SWOT and ISO 31000 scored Risk Register (`RSK-001`–`RSK-010`) linking triggers, proactive mitigations, and fallbacks.
- [delivery-plan.md](./delivery-plan.md) — Vertically sliced `S`/`M` work packages (`SL-01`–`SL-10`), PERT estimates, Monte Carlo critical-path percentiles, Mermaid dependency DAG, WIP-limited Kanban workflow, and Pre-Harvest Gantt schedule.

---

## 4. Scope-Creep Change Control Protocol

1. Do **not** implement unapproved features or UI/API additions outside the linked Epics and Stories.
2. Any new request must be checked against **Section 2 (MoSCoW `<= 60%` Must ceiling & `Won't Have` Negative Scope Fence)** and **`EPIC-08`** first:
   - **`Won't Have` / `Later` Horizon Idea**: Record under [EPIC-08](./EPIC-08-phase-2-v2-expansion.md) and [docs/project-log.md](../project-log.md) without touching `app/`, `src/`, `convex/`, `web-app/`, or `backend/`.
   - **Approved Scope Expansion / Horizon Promotion (`Later`/`Next` -> `Now`)**: Run `/grill-me` on PESTEL & MoSCoW effort ceiling impact, update the numbered Epic/Story in `docs/epic/`, and supersede/author a numbered ADR in `docs/adrs/` (`ADR-004+`) before writing code.
3. Update story `status` (`Planned` → `In Progress` → `Done` | `Deferred`) in the same commit that ships or modifies the feature.

---

## 5. Local 4-Process Quickstart & Verification

Copy `.env.example` → `.env.local` (and `web-app/.env.example` → `web-app/.env.local`) before starting processes (requires Node 22.6+ for native type-stripped tests, Python 3.8+, and `pnpm` for `web-app/` overrides):

1. **Convex Backend**: `npx convex dev`
2. **Python ML Worker** *(for `Next` ML Studio `EPIC-06`)*: `python backend/server.py` (reads optional `ADMIN_WORKER_TOKEN`, default port `8000`)
3. **Web Admin & ML Studio**: `pnpm --prefix web-app dev` (Vite dev server on port `5173`)
4. **Expo Mobile App**: `npx expo start --clear`
5. **Checks**:
   - Mobile typecheck: `npm run typecheck`
   - Offline sync tests (`ADR-001`): `npm test`
   - Web admin typecheck & build: `pnpm --prefix web-app run typecheck` and `pnpm --prefix web-app run build`

---

## 6. Developer Handover Checklist & Reading Order

1. Read [AGENTS.md](../../AGENTS.md) and `.agents/rules/` for workspace rules, OWASP/DevSecOps gates, and typed Convex API requirements.
2. Read [docs/adrs/README.md](../adrs/README.md) (`ADR-001`, `ADR-002`, `ADR-003` `## Agent Guardrails (Non-Negotiable)`) before altering offline sync, field ownership, free maps/tile caching, shop/marketplace flows, or YOLO export.
3. Review [concepts-brief.md](./concepts-brief.md), [feasibility-study.md](./feasibility-study.md), [swot-risk-register.md](./swot-risk-register.md), and [delivery-plan.md](./delivery-plan.md) for EGM risks, PESTEL invariants, MoSCoW/WSJF sequencing, ISO 31000 mitigations, and pre-harvest milestones.
4. Inspect [docs/project-log.md](../project-log.md) for chronological decisions, backlog referrals, and consolidated review history.
5. Inspect [Project Personas](../personas/README.md), [UX/UI Blueprints](../ux/README.md), [Architecture Diagrams](../architecture/diagrams/README.md), and [YAML Contracts](../architecture/contracts/README.md), and review `00_Running_processes.md` / `00-MASTER-PLAN.md` / `Trainnin_local_setup.md` / `02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md` locally when needed *(root `.gitignore` tracks `docs/adrs/`, `docs/architecture/`, `docs/personas/`, `docs/ux/`, `docs/epic/`, `docs/project-log.md`, and `docs/ai-customizations-guide.md`, while other local files under `docs/*` stay private)*.

---

## 7. Project Glossary

| Term | Meaning in WalnutIQ |
| :--- | :--- |
| **ADR-001 / 002 / 003** | Architecture Decision Records locking offline harvest sync (`ADR-001`), free maps/shop/camera (`ADR-002`), and Portfolio MoSCoW / WSJF / PESTEL boundaries (`ADR-003`). |
| **DSDM 60% Must Ceiling** | Portfolio constraint limiting `Must Have` scope to `<= 60%` (`55%` in WalnutIQ) so `Should` (`25%`) and `Could` (`20%`) buffers absorb rural/field risk without missed deadlines. |
| **WSJF (`Now`/`Next`/`Later`)** | Weighted Shortest Job First sequencing prioritizing high-value `Now` offline utility (`EP-01`–`EP-04`) over `Next` (`EP-05`/CV prototyping) and `Later` exploratory integrations. |
| **PESTEL Invariants** | Political, Economic, Social, Technological, Environmental, and Legal constraints (e.g., no funds custody in Phase 1, offline rural dead-zone operation). |
| **Tab 5 / CLIP / WalnutData** | Web Admin ML Studio step 5 (`LocalTrainingTab.tsx`), zero-shot image filtering (`2_clip_filter_and_classify.py`), and Hugging Face training dataset importer. |
| **WAL** | SQLite Write-Ahead Logging mode (`PRAGMA journal_mode = WAL`) used for crash-safe offline queueing (`sqliteCache.ts`). |
