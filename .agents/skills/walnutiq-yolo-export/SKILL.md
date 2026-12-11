---
name: walnutiq-yolo-export
description: End-to-end procedure for verifying isolated walnut_canopy / walnut_ground datasets, exporting production .tflite weights, and updating weights/manifest.json.
---

# WalnutIQ Isolated YOLO Training & Export Workflow

1. **Confirm Dataset Isolation**:
   - `walnut_canopy` uses `backend/yolo/configs/walnut_canopy.yaml` -> `backend/yolo/datasets/walnut_canopy`.
   - `walnut_ground` uses `backend/yolo/configs/walnut_ground.yaml` -> `backend/yolo/datasets/walnut_ground`.
   - Never mix canopy foliage and fallen ground walnut labels into a single training folder.
2. **Verify Local / Colab Training Readiness**:
   - Check dataset balance, splits, epochs, and YOLOv8/YOLO11/YOLO26 parameters via Web Admin Studio **Tab 5** (`web-app/src/components/LocalTrainingTab.tsx`).
3. **Export Mobile Weights (`tflite`)**:
   - Install TFLite export deps (`onnx2tf`, `tensorflow`, `tf_keras`) in the Python environment.
   - Run:
     - `python backend/yolo/scripts/export_weights.py --mode canopy --weights <path-to-best.pt> --format tflite`
     - `python backend/yolo/scripts/export_weights.py --mode ground --weights <path-to-best.pt> --format tflite`
   - `export_weights.py` fails hard on missing/empty `.tflite` outputs and only flips `ready: true` / `fallbackSimulation: false` in `weights/manifest.json` once verified on disk.
4. **Verify Mobile Bundling**:
   - Confirm `metro.config.js` includes `'tflite'` and `'onnx'` in `assetExts` and `npm run typecheck` passes cleanly.
