---
id: EPIC-03
title: AI Walnut Vision (Canopy, Ground & YOLO Export)
moscow: Could # Protected contingency; assisted CV prototyping only in Next after orchard photo baselines
roadmap_horizon: Next
status: In Progress
priority: P1
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# EPIC-03: AI Walnut Vision (Canopy, Ground & YOLO Export)

## Business Goal & User Value
Deliver fast, on-device YOLO computer vision across three orchard scanning modes—In-Tree Canopy Yield Count, Post-Harvest Ground Walnut Finder, and Visual Growth/Health Check—backed by isolated canopy and ground training pipelines for YOLOv8, YOLO11, and YOLO26 architectures.

## Target Personas
- Walnut Producer / Grower
- Platform & ML Admin

## In Scope
- Mobile camera scanner interface (`app/(tabs)/scanner.tsx`) wired with `expo-camera` (`CameraView`, `useCameraPermissions`, `takePictureAsync`) and inference service (`src/services/yoloService.ts`) supporting `canopy` (`walnut_green`, `walnut_hull_split`, `walnut_blight_damaged`), `ground` (`walnut_in_shell`, `walnut_in_hull`), and `growth` diameter/health workflows, plus `metro.config.js` bundling `.tflite`/`.onnx`.
- Occlusion multipliers by canopy density (`open`: `1.35`, `standard`: `1.55`, `dense`: `1.80`) configured in `weights/manifest.json`.
- Isolated dataset directories (`backend/yolo/datasets/walnut_canopy`, `backend/yolo/datasets/walnut_ground`) and YAML configs (`backend/yolo/configs/walnut_canopy.yaml`, `backend/yolo/configs/walnut_ground.yaml`).
- Multi-architecture training & export scripts (`backend/yolo/scripts/train.py`, `backend/yolo/scripts/export_weights.py`) outputting `.pt` and `.tflite` artifacts into `weights/canopy/` and `weights/ground/`.

## Explicit Out of Scope (Scope-Creep Lock)
- Live drone imagery or multispectral satellite telemetry (`Won't Have — Phase 1` Negative Scope Fence in `ADR-003`).
- Promoting CV yield estimation into `Now` Must-Have commitments prior to real orchard photo baselines (`ADR-003` `Next` horizon gate).

## Dependencies, PESTEL Invariants & Architectural Guardrails
- **Dependencies**: `expo-camera`, Ultralytics Python stack (`backend/yolo/requirements.txt`), exported model files in `weights/`.
- **PESTEL & Negative Scope Guardrails**: `expo-camera` live feed and `export_weights.py` fail-hard `.tflite` verification are in place, while `weights/manifest.json` still reports `ready: false` / `fallbackSimulation: true` (`CALIBRATION` HUD label). Per `ADR-003`, assisted CV prototyping belongs to the `Next` horizon once real orchard photo baselines exist (must not block `Now` `EP-01`–`EP-04`).
- **Required ADR Boundaries**: `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Epic Acceptance Criteria
- [x] Mobile scanner supports switching between canopy, ground, and growth modes cleanly and records `yoloScans` locally/offline.
- [x] `walnut_canopy` and `walnut_ground` maintain strictly separate dataset folders and YAML configs.
- [ ] Exported production `.tflite` weights are bundled in `weights/canopy/` and `weights/ground/` with `ready: true` and `fallbackSimulation: false` in `weights/manifest.json`.

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-005 | Canopy Yield Count & Ground Finder Scanner | In Progress | P0 | [US-005](./stories/US-005-canopy-yield-count-and-ground-finder-scanner.md) |
| US-006 | Isolated Canopy & Ground YOLO Training & Export | In Progress | P0 | [US-006](./stories/US-006-isolated-canopy-and-ground-yolo-export.md) |
