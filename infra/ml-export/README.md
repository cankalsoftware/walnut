# ML Export Manifest & `AGPL-3.0` Commercial Hold (`infra/ml-export/`)

> **Release Track Policy**: **`CLOSED_TESTING_ONLY`**  
> **`AGPL-3.0` Hold**: **`ACTIVE`** — Public Google Play GA is **blocked** pending human commercial-license clearance in [licence-ip-register.md](../../docs/security/licence-ip-register.md) (`BLK-03`).

## 1. Artefacts
| File | Purpose |
| :--- | :--- |
| [yolov11n-checksums.sha256](./yolov11n-checksums.sha256) | Provenance manifest (`weights/manifest.json` real SHA-256 + honest `PENDING_EXPORT` placeholders for unexported model weights) |
| [requirements-export.pinned.txt](./requirements-export.pinned.txt) | Pinned Python package reference for Local ML Studio / Colab `YOLO11n` export |

## 2. Reproducible Local / Colab `YOLO11n` Export Checklist
1. **Isolated Datasets**: Keep `walnut_canopy` and `walnut_ground` strictly isolated (never mix training sets or class indices).
2. **Privacy / EXIF Gate**: Confirm every training image has EXIF/GPS metadata and grower linkage keys stripped before transfer into Colab / ML Studio (`docs/security/dpia-walnutiq.md`).
3. **Pinned Environment**: Install `pip install -r infra/ml-export/requirements-export.pinned.txt` inside an isolated virtual environment or pinned Colab runtime.
4. **Export & Quantize**: Export `yolov11n-walnut-int8.onnx` (INT8 reference) and mobile `.tflite` checkpoints (`walnut_canopy.tflite`, `walnut_ground.tflite`). Fail hard on empty or corrupt outputs (`ADR-002`).
5. **Compute Checksums Locally (Off-Colab)**: Run `sha256sum` (Linux/macOS) or `Get-FileHash -Algorithm SHA256` (Windows PowerShell) locally after downloading artifacts and replace `PENDING_EXPORT` lines in `yolov11n-checksums.sha256`.
6. **Flip Readiness Only After Verification**: Update `weights/manifest.json` (`ready: true`, `fallbackSimulation: false`) **only** when non-empty verified `.tflite` artifacts exist on disk and `npm test` (`tests/contractsValidation.test.ts`) passes.

## 3. `AGPL-3.0` Commercial Hold (`CLOSED_TESTING_ONLY`)
Ultralytics `YOLO11n` (`ultralytics`) is licensed under **`AGPL-3.0`**, which triggers source-code disclosure obligations for network/commercial distribution unless resolved. Before promoting beyond Google Play Internal / Closed Testing tracks, human sign-off must select exactly one path:
- `[ ]` **Option A**: Purchase **Ultralytics Enterprise License** (keep invoice reference private outside Git).
- `[ ]` **Option B**: Comply with **`AGPL-3.0`** open-source disclosure obligations.
- `[ ]` **Option C**: Swap detector architecture to an **`Apache-2.0` / `MIT`** licensed model family.

## 4. Off-Colab Export Confirmation Template *(Human-Fillable — Do Not Pre-Check by AI)*

| Field | Value |
| :--- | :--- |
| Operator Name / Handle | `_______________` |
| Export Date (UTC) | `____-__-__` |
| Source Commit SHA (ML Studio repo) | `_______________` |
| Dataset Manifest / Split Hash | `_______________` |
| `yolov11n-walnut-int8.onnx` SHA-256 | `PENDING_EXPORT` |
| `weights/canopy/walnut_canopy.tflite` SHA-256 | `PENDING_EXPORT` |
| `weights/ground/walnut_ground.tflite` SHA-256 | `PENDING_EXPORT` |
| `weights/manifest.json` SHA-256 | `e288cbab551ad2a7247e4426aae5e57d98ce925551a24822322cdbf41ab8b9d8` |
| EXIF/GPS & Linkage-Key Strip Verified? | `[ ] Yes` / `[ ] No` |
| `AGPL-3.0` Decision (`Option A / B / C`) | `[ ] Pending` / `[ ] Approved` |
| Sign-Off Signature / Ticket Ref | `_______________` |
