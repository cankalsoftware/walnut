---
id: US-011
epic: EPIC-06
title: Dataset Curation & Tab 5 Local ML Training Studio
moscow: Could
roadmap_horizon: Next
status: Done
priority: P1
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# US-011: Dataset Curation & Tab 5 Local ML Training Studio

## User Story
**As an** ML administrator preparing walnut detection models,  
**I want** dataset scraping, CLIP curation, labeling prep, HuggingFace import (Tabs 1–4), and a dedicated **Tab 5 Local & Cloud Training Studio** with machine hardware detection and `?` educational modals for dataset, split, epoch, iteration, and layer parameters,  
**So that** I can validate dataset readiness locally across YOLOv8, YOLO11, and YOLO26 before running full training.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** an admin opens Web Admin Portal **Tab 5** (`LocalTrainingTab.tsx`), **When** hardware inspection runs via `backend/server.py`, **Then** UI detects CPU/GPU capacity, reads isolated counts for `walnut_canopy` and `walnut_ground`, and recommends YOLOv8, YOLO11, or YOLO26 defaults.
- [x] **Given** an admin clicks any `?` guidance button next to dataset, split, epoch, iteration, or layer hyperparameters, **When** `trainingHelpContent.ts` renders in the help modal, **Then** plain-English explanations and concrete walnut dataset examples explain what the setting controls and how to tune it.

## Not Included (Negative Scope / Won't Have Guardrail)
- Multi-tenant customer ML training jobs or drone/multispectral imagery ingestion (`Won't Have — Phase 1` per `ADR-003`).

## Technical & Architectural Touchpoints
- **Files / Modules**: `web-app/src/components/LocalTrainingTab.tsx`, `web-app/src/utils/trainingGuidance.ts`, `web-app/src/data/trainingHelpContent.ts`, `web-app/src/components/HelpModal.tsx`, `backend/server.py`, `backend/yolo/dataset_builder/*`.
- **Contracts / ADRs / PESTEL**: `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Verification
- Run `npm run build` in `web-app/` (`vite build`) cleanly with zero TypeScript/Vite errors and verify Tab 5 renders hardware detection and `?` modals.
