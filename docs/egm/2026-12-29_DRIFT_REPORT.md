# Drift Report — 2026-12-29

## docs/adrs/ADR-001-offline-harvest-batch-sync.md

No drift detected (amended by `ADR-004`: `PRAGMA user_version = 4`, `walnutiq_meta`, `@react-native-community/netinfo` fail-closed mapper, `syncOfflineBatch` removed)

## docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md

- Mobile weight artifacts incomplete: `weights/manifest.json` remains `ready: false` and `fallbackSimulation: true` for both `canopy` and `ground` models (no exported `.tflite` files yet; training/export lives in the separate ML Studio repo and requires `AGPL-3.0` commercial license sign-off).

## docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md

No drift detected (amended by `ADR-004`: `EXPO_PUBLIC_LAUNCH_RING=phase1` default gates and `EP-05` Harvest Lot CSV Export implemented)

## docs/adrs/ADR-004-mobile-repo-split-launch-ring-gating-and-drift-reconciliation.md

No drift detected

## docs/epic/README.md

No drift detected

## docs/architecture/diagrams/12-dfd-level-0-and-1.mmd

No drift detected

## docs/architecture/contracts/openapi.yaml

No drift detected

## docs/architecture/contracts/walnut-ml-datasets.odcs.yaml

No drift detected

## docs/architecture/contracts/asyncapi.yaml

No drift detected

## docs/ux/design-tokens.json

No drift detected

## docs/security/dpia-walnutiq.md

- Server-side EXIF re-verification and linkage-key deletion before any external ML dataset transfer remain pending (client-side JPEG `APP1`/`APP13`/`COM` stripping is implemented via `src/domain/privacy/exifStripper.ts` and `src/services/photoUploadSanitizer.ts`).
- Sign-off incomplete: DPO/legal counsel and product owner sign-off checkboxes in Section 5 remain unchecked.

## docs/testing/gate-05-quality-readiness-signoff.md

- Open human/hardware/external release blockers keep Gate 5 on `HOLD`: `BLK-02` (live EAS cloud preview build pending; `eas.json` and `1024x1024` Play icons now present), `BLK-03` (`weights/manifest.json` `ready: false` / YOLO `AGPL-3.0` sign-off), `BLK-05` (`.maestro/` and `CH-01`–`CH-07` not run on physical hardware), and `BLK-06` (Gate 3 human sessions `G-P1`–`G-P5` pending).
