---
id: US-006
epic: EPIC-03
title: Isolated Canopy & Ground YOLO Training & Export
status: In Progress
priority: P0
date: 2026-12-11
---

# US-006: Isolated Canopy & Ground YOLO Training & Export

## User Story
**As an** ML administrator,  
**I want** completely separate dataset directories and YAML configs for `walnut_canopy` and `walnut_ground` across YOLOv8, YOLO11, and YOLO26,  
**So that** canopy occlusion detection and ground harvest picking do not contaminate each other's labels or weights.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** dataset preparation scripts run for canopy or ground targets, **When** inspecting training inputs, **Then** `backend/yolo/configs/walnut_canopy.yaml` resolves to `backend/yolo/datasets/walnut_canopy` and `backend/yolo/configs/walnut_ground.yaml` resolves to `backend/yolo/datasets/walnut_ground`.
- [ ] **Given** `train.py` completes on curated datasets, **When** `export_weights.py` executes, **Then** verified `.pt` and `.tflite` weights are written into `weights/canopy/` and `weights/ground/` with `weights/manifest.json` updated to `ready: true`.

## Not Included (Scope Guardrail)
- Non-walnut crop class taxonomies or multi-tenant customer weight pipelines (`EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `backend/yolo/configs/walnut_canopy.yaml`, `backend/yolo/configs/walnut_ground.yaml`, `backend/yolo/scripts/train.py`, `backend/yolo/scripts/export_weights.py`, `backend/yolo/scripts/prepare_kaggle_dataset.py`, `weights/manifest.json`.
- **Contracts / ADRs**: Dataset directory contract documented in `docs/Trainnin_local_setup.md`.

## Verification
- Run `export_weights.py` after training and verify non-empty `.pt`/`.tflite` artifacts exist under `weights/canopy/` and `weights/ground/`.
