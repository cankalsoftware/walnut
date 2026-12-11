---
id: US-011
epic: EPIC-06
title: Dataset Curation & Tab 5 Local ML Training Studio
status: Done
priority: P1
date: 2026-12-11
---

# US-011: Dataset Curation & Tab 5 Local ML Training Studio

## User Story
**As an** ML administrator preparing walnut detection models,  
**I want** dataset scraping, CLIP curation, labeling prep, HuggingFace import (Tabs 1–4), and a dedicated **Tab 5 Local & Cloud Training Studio** with machine hardware detection and `?` educational modals for dataset, split, epoch, iteration, and layer parameters,  
**So that** I can validate dataset readiness locally across YOLOv8, YOLO11, and YOLO26 before running full training.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** an admin opens Web Admin Portal **Tab 5** (`LocalTrainingTab.tsx`), **When** hardware inspection runs via `backend/server.py`, **Then** UI detects CPU/GPU capacity, reads isolated counts for `walnut_canopy` and `walnut_ground`, and recommends YOLOv8, YOLO11, or YOLO26 defaults.
- [x] **Given** an admin clicks any `?` guidance button next to dataset, split, epoch, iteration, or layer hyperparameters, **When** `trainingHelpContent.ts` renders in the help modal, **Then** plain-English explanations and concrete walnut dataset examples explain what the setting controls and how to tune it.

## Not Included (Scope Guardrail)
- Multi-tenant customer ML training jobs or managed cloud GPU billing (`EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `web-app/src/components/LocalTrainingTab.tsx`, `web-app/src/utils/trainingGuidance.ts`, `web-app/src/data/trainingHelpContent.ts`, `web-app/src/components/HelpModal.tsx`, `backend/server.py`, `backend/yolo/dataset_builder/*`.
- **Contracts / ADRs**: `docs/Trainnin_local_setup.md` workspace and dataset naming rules.

## Verification
- Run `npm run build` in `web-app/` (`vite build`) cleanly with zero TypeScript/Vite errors and verify Tab 5 renders hardware detection and `?` modals.
