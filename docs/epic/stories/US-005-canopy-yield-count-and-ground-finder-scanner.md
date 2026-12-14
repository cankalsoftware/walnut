---
id: US-005
epic: EPIC-03
title: Canopy Yield Count & Ground Finder Scanner
moscow: Could # Protected contingency; assisted CV prototyping only in Next after photo baselines
roadmap_horizon: Next
status: In Progress
priority: P1
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# US-005: Canopy Yield Count & Ground Finder Scanner

## User Story
**As a** walnut grower in the orchard,  
**I want** to switch camera scanner modes between Canopy Yield Count, Post-Harvest Ground Finder, and Visual Growth Check,  
**So that** I can estimate tree yield before shaking and spot camouflaged fallen walnuts afterward.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** a signed-in grower opens `app/(tabs)/scanner.tsx`, **When** toggling between `canopy`, `ground`, and `growth` modes, **Then** live `expo-camera` (`CameraView` + `useCameraPermissions`) renders when granted, `src/services/yoloService.ts` loads occlusion multipliers/classes from `weights/manifest.json`, explicitly labels `CALIBRATION` preview runs when `ready: false`, and queues `YOLO_SCAN` records locally.
- [ ] **Given** trained production `.tflite` weights (`weights/manifest.json` `ready: true`, `fallbackSimulation: false`) and a linked native TFLite delegate exist, **When** a scan runs in offline or online field mode, **Then** `runOnDeviceInference` executes real tensor detections rather than calibration preview boxes.

## Not Included (Negative Scope / Won't Have Guardrail)
- Live drone imagery or multispectral satellite telemetry (`Won't Have — Phase 1` in `ADR-003`).
- Dynamic OTA downloading of unbundled model weights (`EPIC-08` / `Later`).

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/(tabs)/scanner.tsx`, `src/services/yoloService.ts`, `metro.config.js`, `weights/manifest.json`, `weights/canopy/`, `weights/ground/`.
- **Contracts / ADRs / PESTEL**: `yoloScans` schema (`convex/schema.ts`), `ADR-001`, `ADR-002`, and `ADR-003` (`Next` horizon CV prototyping boundary).

## Verification
- Verify `npm run typecheck` passes and confirm `weights/manifest.json` reports `ready: true` and `fallbackSimulation: false` once production `.tflite` weights are bundled.
