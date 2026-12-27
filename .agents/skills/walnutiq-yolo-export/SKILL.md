---
name: walnutiq-yolo-export
description: Mobile-side procedure for verifying isolated canopy/ground weight artifacts, weights/manifest.json fail-hard readiness, and Metro bundling in WalnutIQ.
---

# WalnutIQ Mobile Weight Readiness & Verification Workflow

This repository owns the **Expo mobile consumer side** of YOLO weights (`weights/`, `metro.config.js`, `src/adapters/vision/YieldInferenceAdapter.ts`). Training and dataset curation happen outside this repository.

1. **Confirm Weight Isolation (`ADR-002`)**:
   - Canopy artifacts live under `weights/canopy/` (`walnut_canopy.pt` / `walnut_canopy.tflite`).
   - Ground artifacts live under `weights/ground/` (`walnut_ground.pt` / `walnut_ground.tflite`).
   - Never mix canopy and ground labels or point both manifest entries to the same model file.
2. **Verify `weights/manifest.json` Fail-Hard Contract**:
   - Only set `ready: true` and `fallbackSimulation: false` **after** a verified non-empty `.tflite` (or `.onnx`) file exists at `mobileFile`.
   - While still under development, keep `ready: false` and `fallbackSimulation: true` so `YieldInferenceAdapter` explicitly renders `CALIBRATION` preview mode.
3. **Verify Mobile Bundling & Tests**:
   - Confirm `metro.config.js` includes `'tflite'` and `'onnx'` in `assetExts`.
   - Run `npm test` (executes `tests/contractsValidation.test.ts` + `tests/yieldInference.test.ts`) and `npm run typecheck`.
