# Runbook: YOLO11n Export Verification, Checksum & Fallback (`WalnutIQ`)

> **Release Track Policy:** **`CLOSED_TESTING_ONLY`** | **`AGPL_3_0_HOLD=ACTIVE`**  
> **Key Anchors:** [infra/ml-export/README.md](../../../infra/ml-export/README.md) · [infra/ml-export/yolov11n-checksums.sha256](../../../infra/ml-export/yolov11n-checksums.sha256) · [weights/manifest.json](../../../weights/manifest.json) · [.agents/skills/walnutiq-yolo-export/SKILL.md](../../../.agents/skills/walnutiq-yolo-export/SKILL.md)

---

## 1. Current Verified Provenance State
- `weights/manifest.json` SHA-256 (verified locally `2026-12-30`):  
  `e288cbab551ad2a7247e4426aae5e57d98ce925551a24822322cdbf41ab8b9d8`
- `weights/manifest.json` flags: `ready: false`, `fallbackSimulation: true` (`CALIBRATION` / sample preview active).
- Exported binaries (`yolov11n-walnut-int8.onnx`, `weights/canopy/walnut_canopy.tflite`, `weights/ground/walnut_ground.tflite`): **`PENDING_EXPORT`**.
- **Hard License Gate:** Public Google Play GA is **blocked** pending human decision on Ultralytics **`AGPL-3.0`** (Enterprise License vs. `AGPL-3.0` disclosure vs. `Apache-2.0`/`MIT` detector swap).

---

## 2. Step 1 — Verify Manifest & Exported Checksums (Off-Colab)

**Linux / macOS:**
```bash
# Fails if any verified entry mismatches (note: PENDING_EXPORT lines are placeholders until weights exist)
sha256sum -c infra/ml-export/yolov11n-checksums.sha256
# Or check manifest.json specifically:
sha256sum weights/manifest.json
```

**Windows PowerShell 5.1:**
```powershell
Get-FileHash -Algorithm SHA256 'weights\manifest.json'
# Compare against infra\ml-export\yolov11n-checksums.sha256
Get-Content 'infra\ml-export\yolov11n-checksums.sha256'
```

- **Check Contract & Vision Adapter Tests:**
  ```powershell
  node --experimental-strip-types --test tests/contractsValidation.test.ts tests/yieldInference.test.ts; Write-Host "EXIT=$LASTEXITCODE"
  ```

---

## 3. Step 2 — Last-Known-Good Model Fallback Procedure
Trigger immediately if an exported `.tflite` / `.onnx` binary fails checksum verification, crashes native delegates, produces severe false counts, or lacks `AGPL-3.0` sign-off:

1. **Revert `weights/manifest.json` to honest `CALIBRATION` preview state** (`ready: false`, `fallbackSimulation: true`) — this is the current verified last-known-good baseline (`ADR-002`).
2. Confirm `YieldInferenceAdapter` ([src/adapters/vision/YieldInferenceAdapter.ts](../../../src/adapters/vision/YieldInferenceAdapter.ts)) degrades cleanly without calling any missing native runner:
   - Returns `isSimulated: true`, `modelReady: false`, `engineLabel: 'Calibration Preview (Weights Pending)'`.
   - `app/(tabs)/scanner.tsx` continues displaying the aligned `4:3` sample preview (`assets/scanner/*.jpg`) when live camera is inactive.
3. Re-run full automated verification:
   ```powershell
   npm run test:all; Write-Host "EXIT=$LASTEXITCODE"
   ```
4. If a faulty binary already shipped inside a Closed Testing AAB, follow [play-console-halt-rollback.md](./play-console-halt-rollback.md) to halt the track and ship a version-bumped hotfix AAB.

---

## 4. Mandatory Pre-Export Privacy & Hold Checks
Before promoting any future model binary to `ready: true`:
- [ ] Training datasets (`walnut_canopy` and `walnut_ground`) kept strictly isolated.
- [ ] **Server-side EXIF/GPS strip + linkage-key deletion** confirmed on every training image (`docs/security/dpia-walnutiq.md`, `DPA 2018 s. 171` risk).
- [ ] Actual off-Colab SHA-256 hashes replace every `PENDING_EXPORT` line in `infra/ml-export/yolov11n-checksums.sha256`.
- [ ] Human `AGPL-3.0` commercial decision signed off in [docs/security/licence-ip-register.md](../../security/licence-ip-register.md).
