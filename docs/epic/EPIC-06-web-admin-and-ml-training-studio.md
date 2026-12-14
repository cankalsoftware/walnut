---
id: EPIC-06
title: Web Admin Portal & ML Training Studio
moscow: Could # Supports Next CV prototyping & directory moderation
roadmap_horizon: Next
status: Done
priority: P1
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# EPIC-06: Web Admin Portal & ML Training Studio

## Business Goal & User Value
Provide platform and ML administrators with a browser-based operations console (`walnut.pinarlik.com` via `web-app/`) connected to Convex and the local Python backend (`backend/server.py`) to curate walnut image datasets, run hardware-aware local/Colab YOLO trainings with educational `?` hyperparameter guidance, publish agronomic broadcasts, manage shop SKUs, and adjudicate marketplace disputes.

## Target Personas
- Platform & ML Admin

## In Scope
- Web Admin shell (`web-app/src/App.tsx`) with 5 training/operations tabs (`setup`, `training`, `analytics`, `shop`, `marketplace`) + Clerk admin gating.
- Dataset pipeline tabs 1–4 wired to `backend/yolo/dataset_builder/` (`1_scrape_images.py`, `2_clip_filter_and_classify.py`, `3_prepare_for_labeling.py`, `4_import_walnutdata_hf.py`) via `backend/server.py`.
- Dedicated **Tab 5 Local & Cloud Training Studio** (`web-app/src/components/LocalTrainingTab.tsx`, `web-app/src/utils/trainingGuidance.ts`, `web-app/src/data/trainingHelpContent.ts`) featuring machine hardware detection, dataset-aware recommendations for YOLOv8 / YOLO11 / YOLO26, and interactive `?` educational modals with examples for dataset selection, split, epoch, iteration, and layer parameters.
- Operations tabs for global `careDefaults`, push/scheduled `careNotifications` (`MobileCareBroadcasts.tsx`), shop catalog CRUD (`ShopAdminTab.tsx`), marketplace dispute resolution (`MarketplaceDisputesTab.tsx`), and legal pages (`LegalPages.tsx`).

## Explicit Out of Scope (Scope-Creep Lock)
- Multi-tenant third-party self-serve ML training SaaS or automated cloud GPU billing clusters (Tracked under `EPIC-08` / Phase 2 v2).
- Public anonymous access to admin ML triggers or dispute tools.

## Dependencies, PESTEL Invariants & Architectural Guardrails
- **Dependencies**: Vite + React 18, `@clerk/react`, `convex`, Python FastAPI worker (`backend/server.py`), Ultralytics YOLO dependencies.
- **PESTEL & Negative Scope Guardrails**: `ADMIN_WORKER_TOKEN` and explicit CORS allowlist protect local ML endpoints (`backend/server.py`); `walnut_canopy` and `walnut_ground` dataset paths stay separated; internal ML studio remains `noindex, nofollow` and sequenced in `Next` alongside `EPIC-03` CV validation (`ADR-003`).
- **Required ADR Boundaries**: `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Epic Acceptance Criteria
- [x] Tab 5 detects host compute capability, inspects dataset counts, and generates tailored YOLOv8/YOLO11/YOLO26 parameters with clickable `?` modals and examples.
- [x] Admin can publish global care defaults, broadcast/schedule grower alerts, manage shop inventory, and resolve reported disputes.
- [x] Web portal Vite production build completes cleanly (`npm run build` in `web-app/`).

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-011 | Dataset Curation & Tab 5 Local ML Training Studio | Done | P1 | [US-011](./stories/US-011-dataset-curation-and-tab5-local-training-studio.md) |
| US-012 | Admin Care Broadcasts, Shop CRUD & Dispute Moderation | Done | P1 | [US-012](./stories/US-012-admin-care-broadcasts-shop-and-dispute-moderation.md) |
