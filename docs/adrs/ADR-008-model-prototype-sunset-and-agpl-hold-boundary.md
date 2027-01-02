---
id: ADR-008
title: Model & Prototype Sunset Boundary, AGPL-3.0 Commercial Hold & Experiment Flag Expiry
status: Proposed
date: 2027-01-01
applies_to:
  - weights/manifest.json
  - infra/ml-export/
  - src/adapters/vision/YieldInferenceAdapter.ts
  - app/(tabs)/scanner.tsx
  - assets/scanner/
  - src/services/sqliteCache.ts
  - src/services/offlineSyncService.ts
  - docs/evolution/
epics:
  - EPIC-03
  - EPIC-06
  - EPIC-07
  - EPIC-08
moscow_tier: Must / Could / Won't
roadmap_horizon: Now / Next / Later
pestel_invariants:
  - Legal: Public Google Play GA blocked while AGPL_3_0_HOLD=ACTIVE pending human commercial-license or Apache-2.0/MIT detector swap decision
  - Operational: Zero autonomous deletion of model artifacts, legacy preview assets, or superseded sync helpers without HITL Gate 5 approval and verified SHA-256 provenance
  - Economic: Temporary experiments and feature flags carry an explicit expires_at review/sunset date
supersedes: null
---

# ADR-008: Model & Prototype Sunset Boundary, AGPL-3.0 Commercial Hold & Experiment Flag Expiry

- **Status**: Proposed *(Awaiting HITL Gate 5 / Human Sign-Off)*
- **Date**: 2027-01-01
- **Numbering Note**: Existing immutable Accepted ADRs in this repository are `ADR-001` through `ADR-005`. Numbers `ADR-006` and `ADR-007` are unassigned in this repo; `ADR-008` is created as requested for Stage 12 without rewriting or altering `ADR-001`–`ADR-005`.

## Context
As `WalnutIQ` transitions into **Stage 12 (Evolution, Continuous Improvement & Retirement — HITL Gate 5 / Gate 10)**, the repository carries:
1. Unexported ML weights (`weights/manifest.json` `ready: false`, `fallbackSimulation: true`; `yolov11n-walnut-int8.onnx` and `.tflite` artifacts marked `PENDING_EXPORT` in [infra/ml-export/yolov11n-checksums.sha256](../../infra/ml-export/yolov11n-checksums.sha256)) under an active Ultralytics **`AGPL-3.0`** commercial hold (`CLOSED_TESTING_ONLY`).
2. Prototype preview assets (`assets/scanner/*.jpg`) and superseded 14-day local purge helpers retained for backward compatibility (`ADR-005`).
3. Runtime gating flags (`EXPO_PUBLIC_LAUNCH_RING`, `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED`, `FEATURE_CLOUD_SYNC_ENABLED`) and upcoming Cycle-02 experiments (`docs/evolution/experiments/exp-01-batch-triage-hints.md`).

A formal, immutable governance boundary is required so AI agents and maintainers cannot delete legacy artifacts, flip commercial model readiness, or leave temporary experiments permanently unreviewed.

## Decisions
1. **Model & Legacy Prototype Sunset Boundary**:
   - No active or prior model artifact (`weights/canopy/*`, `weights/ground/*`, `weights/manifest.json`), calibration preview asset (`assets/scanner/*.jpg`), or superseded helper (`markSingleRecordSyncedInSqlite`, `markRecordsSyncedInSqlite`, `purgeExpiredSyncedInSqlite`, `runFourteenDayAutoPurge`, `eligibleForPurgeCount`) may be permanently deleted without: (a) written **HITL Gate 5** approval, (b) SHA-256 provenance verification against `infra/ml-export/yolov11n-checksums.sha256`, (c) a verified rollback fallback (`ready: false`, `fallbackSimulation: true`), and (d) green `npm run test:all` after removal.
2. **`AGPL-3.0` Commercial Hold & `Apache-2.0` / `MIT` Detector Swap Trigger**:
   - **`RELEASE_TRACK_POLICY=CLOSED_TESTING_ONLY`** and **`AGPL_3_0_HOLD=ACTIVE`** remain locked until human sign-off selects **exactly one** path in [docs/security/licence-ip-register.md](../security/licence-ip-register.md):
     - **Option A**: Purchase an Ultralytics Enterprise License (invoice stored privately outside Git).
     - **Option B**: Comply with `AGPL-3.0` open-source disclosure obligations.
     - **Option C**: Swap detector architecture to an **`Apache-2.0` / `MIT`** licensed model family.
   - **Swap Trigger**: If commercial Enterprise licensing is declined or uneconomic prior to GA (or fails legal counsel review), **Option C** becomes mandatory before promoting beyond Internal / Closed Testing.
3. **Temporary Experiment & Feature-Flag Sunset Rule**:
   - Every new experiment charter under `docs/evolution/experiments/` and every temporary runtime feature flag must specify an explicit `expires_at` ISO date, owner role, zero-PII metric allowlist, and fail-closed default. Flags past `expires_at` are flagged during monthly hygiene sweeps for graduation or removal (requiring human approval).

## Agent Guardrails (Non-Negotiable)
- **MUST**: Keep `RELEASE_TRACK_POLICY=CLOSED_TESTING_ONLY` and `AGPL_3_0_HOLD=ACTIVE` intact until human sign-off records Option A, B, or C.
- **MUST**: Verify SHA-256 provenance (`sha256sum -c` / `Get-FileHash -Algorithm SHA256`) before trusting, promoting, or retiring any exported ML weight file.
- **MUST**: Require explicit `expires_at` metadata and a safe fallback default on every new experiment charter and temporary feature flag.
- **MUST NOT**: Flip `weights/manifest.json` to `ready: true` / `fallbackSimulation: false` autonomously or without verified off-Colab checksums and `AGPL-3.0` clearance.
- **MUST NOT**: Delete `weights/`, `assets/scanner/`, `infra/ml-export/`, or legacy SQLite/sync compatibility helpers without HITL Gate 5 approval.
- **MUST NOT**: Bypass the Play Console hotfix rule (halting stops new installs only; existing testers require a strictly higher `android.versionCode` AAB).

## Verification
- `docs/evolution/decommissioning/legacy-prototype-and-model-sunset.md`
- `docs/evolution/decommissioning/play-console-sunset-plan.md`
- `docs/operations/runbooks/yolo11n-export-fallback.md`
- `tests/contractsValidation.test.ts` & `tests/yieldInference.test.ts`
- `npm run test:all`
