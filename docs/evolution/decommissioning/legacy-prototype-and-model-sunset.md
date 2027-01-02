# Legacy Prototype & `YOLO11n` Model Sunset Protocol (`WalnutIQ`, Stage 12)

> **Governing ADR:** [../../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md](../../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md) (`Proposed`)  
> **Release Track Lock:** **`CLOSED_TESTING_ONLY`** | **`AGPL_3_0_HOLD=ACTIVE`**  
> **Cross-Links:** [../../../infra/ml-export/README.md](../../../infra/ml-export/README.md) · [../../../infra/ml-export/yolov11n-checksums.sha256](../../../infra/ml-export/yolov11n-checksums.sha256) · [../../operations/runbooks/yolo11n-export-fallback.md](../../operations/runbooks/yolo11n-export-fallback.md)

---

## 1. Current Asset & Prototype Retirement Inventory

| Asset / Path | Current State | Retirement Trigger | HITL Required Before Delete? |
| :--- | :--- | :--- | :---: |
| `weights/manifest.json` (`walnut_canopy_v1`, `walnut_ground_v1`) | `ready: false`, `fallbackSimulation: true`; verified SHA-256 `e288cbab551ad2a7247e4426aae5e57d98ce925551a24822322cdbf41ab8b9d8` | Replaced only by a newer signed manifest referencing verified exported weights | **Yes** |
| `yolov11n-walnut-int8.onnx`, `weights/canopy/walnut_canopy.tflite`, `weights/ground/walnut_ground.tflite` | **`PENDING_EXPORT`** *(not committed in this repo)* | Retire if superseded by a newer model version **or** swapped under `AGPL-3.0` Option C (`Apache-2.0`/`MIT` detector) | **Yes** |
| `assets/scanner/canopy-preview.jpg`, `ground-preview.jpg`, `growth-preview.jpg` | Active `4:3` (`1152×864`) calibration sample previews in `app/(tabs)/scanner.tsx` | Retire/archive only after verified live on-device inference ships **and** fallback preview UX is explicitly approved | **Yes** |
| Superseded 14-day local purge helpers (`markSingleRecordSyncedInSqlite`, `markRecordsSyncedInSqlite`, `purgeExpiredSyncedInSqlite`, `runFourteenDayAutoPurge`, `eligibleForPurgeCount`) | Retained for backward compatibility (`ADR-005` superseded 14-day retention) | Remove only after property tests migrate to `deleteSyncedRecordInSqlite` + `npm run test:all` passes | **Yes** |
| Unused Phase 2 `.env.example` placeholders (`EXPO_PUBLIC_TUYA_*`, `STRIPE_*`) | Commented / unused in current runtime code | Prune or label `# Phase 2` explicitly upon owner review | **Yes** |

---

## 2. Mandatory Safe Retirement Gates (In Exact Order)

1. **Gate A — Provenance Verification (Off-Colab):**
   - Run `sha256sum -c infra/ml-export/yolov11n-checksums.sha256` (Linux/macOS) or `Get-FileHash -Algorithm SHA256 'weights\manifest.json'` (Windows PowerShell 5.1).
   - Confirm isolated dataset provenance (`walnut_canopy` vs `walnut_ground` never mixed) and verify **server-side EXIF/GPS strip + linkage-key deletion** on training datasets ([../retention-and-erasure-matrix.md](../retention-and-erasure-matrix.md)).
2. **Gate B — `AGPL-3.0` Commercial Clearance / Detector Swap Check:**
   - Public Google Play GA stays **`BLOCKED`** until human sign-off documents **Option A** (Ultralytics Enterprise License), **Option B** (`AGPL-3.0` compliance), or **Option C** (**`Apache-2.0`/`MIT` detector swap**) in [../../security/licence-ip-register.md](../../security/licence-ip-register.md).
3. **Gate C — Verified Rollback Fallback:**
   - Retain a clean rollback path to `weights/manifest.json` `ready: false`, `fallbackSimulation: true` (`CALIBRATION` preview) via [../../operations/runbooks/yolo11n-export-fallback.md](../../operations/runbooks/yolo11n-export-fallback.md).
   - Do **not** delete the last-known-good archived checksum manifest entry until the replacement completes at least one full Closed Testing cycle (`[ESTIMATE / ASSUMPTION — NOT SIMULATED]`).
4. **Gate D — Automated Verification:**
   - Confirm `npm run test:all` exits `0` (covering `tests/contractsValidation.test.ts`, `tests/yieldInference.test.ts`, `tests/sqliteWal.integration.test.ts`, and `dependency-cruiser` `arch:check`).
5. **Gate E — Written HITL Approval:**
   - Record human owner name, date, and reason in the sign-off table below **before** deleting any file or external cloud weight artifact. AI agents **must never** delete model weights or legacy prototype files autonomously.

---

## 3. Sunset Execution Sign-Off Table *(Do Not Pre-Check by AI)*

| Target Asset / Version | SHA-256 Verified? | Rollback Ready? | HITL Approver | Date | Decision |
| :--- | :---: | :---: | :--- | :---: | :---: |
| `yolov11n-walnut-int8.onnx` (`PENDING_EXPORT`) | `PENDING_EXPORT` | `Yes (CALIBRATION)` | `_______________` | `____-__-__` | `Pending Human Sign-Off` |
| Superseded 14-day SQLite helpers | `N/A — TS source` | `Git history` | `_______________` | `____-__-__` | `Pending Human Sign-Off` |
| `assets/scanner/*.jpg` calibration previews | `N/A — UI assets` | `Git history` | `_______________` | `____-__-__` | `Pending Human Sign-Off` |
