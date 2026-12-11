---
id: EPIC-03
title: AI Walnut Vision (Canopy, Ground & YOLO Export)
status: In Progress
priority: P0
date: 2026-12-11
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
- Over-the-air (OTA) dynamic `.tflite` weight downloading from CDN without an app release (Tracked under `EPIC-08` / Phase 2 v2).
- Multi-crop nut/fruit detection classes beyond walnut (`EPIC-08` / Phase 2 v2).
- Server-side paid cloud inference billing per frame in mobile v1.

## Dependencies, Security & Architectural Guardrails
- **Dependencies**: `expo-camera`, Ultralytics Python stack (`backend/yolo/requirements.txt`), exported model files in `weights/`.
- **Release Blocker Note**: `expo-camera` live feed and `export_weights.py` fail-hard `.tflite` verification are in place, while `weights/manifest.json` still reports `ready: false` / `fallbackSimulation: true` (`CALIBRATION` HUD label) until trained `.tflite` artifacts are exported and a native TFLite delegate is linked (`EPIC-07`).

## Epic Acceptance Criteria
- [x] Mobile scanner supports switching between canopy, ground, and growth modes cleanly and records `yoloScans` locally/offline.
- [x] `walnut_canopy` and `walnut_ground` maintain strictly separate dataset folders and YAML configs.
- [ ] Exported production `.tflite` weights are bundled in `weights/canopy/` and `weights/ground/` with `ready: true` and `fallbackSimulation: false` in `weights/manifest.json`.

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-005 | Canopy Yield Count & Ground Finder Scanner | In Progress | P0 | [US-005](./stories/US-005-canopy-yield-count-and-ground-finder-scanner.md) |
| US-006 | Isolated Canopy & Ground YOLO Training & Export | In Progress | P0 | [US-006](./stories/US-006-isolated-canopy-and-ground-yolo-export.md) |
