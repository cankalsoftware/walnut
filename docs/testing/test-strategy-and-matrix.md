# Test Strategy, Hand-Worked ISTQB Tables & 19-Process Matrix (`WalnutIQ` Mobile)

> **Standard Alignment**: ISTQB Certified Tester Foundation Level (CTFL) v4.0 + ISO/IEC 25010:2023 + ISO/IEC 25059:2023  
> **System Under Test**: **WalnutIQ Mobile App** (`app/`, `src/domain/`, `src/adapters/`, `src/services/`, `convex/`, `backend/domain/`, `weights/manifest.json`)  
> **Last Verified**: 2026-12-27  
> **Cross-References**: [README.md](./README.md) · [iso-25010-audit.md](./iso-25010-audit.md) · [mobile-field-test-charter.md](./mobile-field-test-charter.md) · [gate-05-quality-readiness-signoff.md](./gate-05-quality-readiness-signoff.md) · [docs/ux/usability-test-plan.md](../ux/usability-test-plan.md)

---

## 1. Test Objectives & Risk-Based Philosophy

WalnutIQ operates in **remote walnut groves with intermittent or zero cellular reception** and manages grower harvest data, orchard locations, and on-device yield calibration. Test effort is prioritized by operational risk:

1. **Zero Offline Data Loss (`ADR-001`, `SL-03`)**: Strict **1-by-1 FIFO upload** (batch size = `1` by design — not 50-record batches) gated on `wifi` / `4g` / `5g`, compound idempotency via `crypto.randomUUID()`, `60 s` `IN_FLIGHT` lease recovery, `NEEDS_REVIEW` quarantine for poison pills, and `14`-day purge of `SYNCED` rows **only**.
2. **Single-Grower Ownership & Privacy (`ADR-001`, `P-07`)**: Enforce `OWNERSHIP_REJECTED` cross-tenant guards, Clerk JWT auth, banned-account rejection, and `~4 km` coordinate snapping in `convex/lib/auth.ts`.
3. **Honest Vision & Free-Only Mapping (`ADR-002`)**: Keep `CALIBRATION` preview strictly distinct from production `.tflite`/`.onnx` inference until real weights ship; enforce zero paid map keys and `<= 18` cached tiles per field.
4. **Scope & Design Integrity (`ADR-003`)**: Keep `src/domain/` pure, preserve W3C DTCG token parity against `src/theme/colors.ts`, and flag Phase 1 Negative Scope Fence drift honestly.

### Mobile-Only Scope Boundary
This strategy covers **only** the `WalnutIQ` Expo mobile app, Convex cloud functions, and pure Python domain contracts (`backend/domain/`). The following tools/practices are **`N/A`** in this repo:
- **Playwright / `@axe-core/playwright` / WebP `toHaveScreenshot()` / Lighthouse CI**: Owned by the separate web portal repository.
- **Testcontainers (`postgres:16`) / Bruno / Schemathesis / Keploy**: Cloud backend is **Convex**, not PostgreSQL/REST.
- **Deepchecks / Cleanlab / FiftyOne / `yolo detect val`**: Dataset curation & YOLO training live in the separate ML Studio repo (`walnut-ml-datasets.odcs.yaml` governs the schema).
- **Grafana `k6` / Apache Otava**: Deferred until a non-production staging HTTP load target exists.

---

## 2. Hand-Worked ISTQB Tables (`SL-03` / `ADR-001` / `ADR-002`)

### 2.1 Equivalence Partitioning (EP) & 3-Value Boundary Value Analysis (BVA)

| Field / Rule | Valid Partitions (EP) | Invalid Partitions (EP) | Exact 3-Value Boundaries Tested | Expected Outcome | Test File |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `moisturePct` (`validateHarvestMoisturePct`) | `(0, 8]` `dry_safe`, `(8, 10]` `borderline`, `(10, 100]` `mold_risk` | `<= 0`, `> 100`, `NaN`, `±Infinity`, non-numeric strings, Unicode/CRLF | `-0.01`, `0`, `0.01`, `7.99`, `8`, `8.01`, `9.99`, `10`, `10.01`, `99.99`, `100`, `100.01` | Valid returns exact band; invalid returns `valid: false` / throws `PERMANENT_VALIDATION` | `tests/propertyAndBoundary.test.ts`, `tests/test_backend_domain.py` |
| `soilMoisturePct` (`validateSoilMoisturePct`) | `[0, 55]` `dry`, `(55, 76)` `optimal`, `[76, 100]` `saturated` | `< 0`, `> 100`, `NaN`, `±Infinity` | `-1`, `0`, `1`, `54`, `55`, `56`, `75`, `76`, `99`, `100`, `101` | Valid returns exact band; invalid returns `valid: false` | `tests/propertyAndBoundary.test.ts` |
| `14`-day purge (`FOURTEEN_DAYS_MS`) & non-monotonic clocks | `SYNCED` with `nowMs - syncedAtMs > 14d` (eligible); `<= 14d` or future clock (retained) | Unsynced statuses (`PENDING_UPLOAD`, `IN_FLIGHT`, `NEEDS_REVIEW`) even if `> 14d` | `cutoff - 1 ms` (purged), `cutoff` (retained), `nowMs < syncedAtMs` (retained) | `SYNCED` older than cutoff deleted only; unsynced never deleted | `tests/propertyAndBoundary.test.ts`, `tests/sqliteWal.integration.test.ts` |
| `IN_FLIGHT` lease TTL (`IN_FLIGHT_LEASE_TTL_MS = 60s`) | `attemptStartedAtMs` within `60 s` (active lease) | `attemptStartedAtMs === undefined` or `< nowMs - 60_000` (stale) | `nowMs - 60_001` (recovered), `nowMs - 60_000` (held) | Stale rows reset to `PENDING_UPLOAD` safely before FIFO pick | `tests/offlineSync.adr001.test.ts`, `tests/sqliteWal.integration.test.ts` |
| Offline map tile pack cap | `1..18` free tiles cached per field | Paid API key error or unreachable host | `0` tiles (coord fallback), `<= 18` tiles (cached) | Zero paid API keys; graceful local coord fallback | `CH-05` (`mobile-field-test-charter.md`) |
| CV confidence override threshold | `>= 0.75` standard confidence display | `< 0.75` amber warning + `56 dp` override stepper | `0.74` (amber), `0.75` (standard) | Honest `CALIBRATION` preview when `ready: false` | `docs/ux/design-tokens.json`, `CH-04` |

### 2.2 `ADR-001` Sequential Offline Sync Decision Table

| Rule # | Signal Gate (`wifi`/`4g`/`5g`) | Auth Valid | Field Ownership (`by_local_field_id`) | Payload Valid | Resulting Queue Action |
| :-: | :-: | :-: | :-: | :-: | :--- |
| `DT-1` | `No` (`offline`/`2g`/`3g`/`unknown`) | Any | Any | Any | Pause queue (`stoppedReason: 'WEAK_SIGNAL'`); `0` uploads attempted |
| `DT-2` | `Yes` | `No` (`AUTH_EXPIRED`) | Any | Any | Pause queue (`stoppedReason: 'AUTH_EXPIRED'`); preserve pending rows |
| `DT-3` | `Yes` | `Yes` | `No` (`OWNERSHIP_REJECTED`) | Any | Move **only** offending row to `NEEDS_REVIEW`; continue next FIFO item |
| `DT-4` | `Yes` | `Yes` | `Yes` | `No` (`PERMANENT_VALIDATION`) | Move **only** offending row to `NEEDS_REVIEW`; continue next FIFO item |
| `DT-5` | `Yes` | `Yes` | `Yes` | `Yes` (transient error) | Increment `retryCount`, keep `PENDING_UPLOAD`, stop (`TRANSIENT_NETWORK`) |
| `DT-6` | `Yes` | `Yes` | `Yes` | `Yes` (ACK received / dedup) | Commit `SYNCED` + `syncedAtMs` locally before starting item `N + 1` |

### 2.3 State Transition Tables

**Sync Queue Row (`offline_cache.syncStatus`):**

| Current State | Event / Guard | Next State | Verification |
| :--- | :--- | :--- | :--- |
| *(new)* | Offline save (`BEGIN IMMEDIATE`) | `PENDING_UPLOAD` | `sqliteWal.integration.test.ts` |
| `PENDING_UPLOAD` | Strong signal + picked FIFO | `IN_FLIGHT` | `offlineSync.adr001.test.ts`, `sqliteWal.integration.test.ts` |
| `IN_FLIGHT` | Server ACK (`deduplicated` or new) | `SYNCED` | `offlineSync.adr001.test.ts`, `sqliteWal.integration.test.ts` |
| `IN_FLIGHT` | `OWNERSHIP_REJECTED` / `PERMANENT_VALIDATION` | `NEEDS_REVIEW` | `offlineSync.adr001.test.ts`, `sqliteWal.integration.test.ts` |
| `IN_FLIGHT` | `TRANSIENT_NETWORK` / `AUTH_EXPIRED` / stale lease `> 60 s` | `PENDING_UPLOAD` | `offlineSync.adr001.test.ts`, `sqliteWal.integration.test.ts` |
| `SYNCED` | `nowMs - syncedAtMs > 14d` purge | *(deleted)* | `propertyAndBoundary.test.ts`, `sqliteWal.integration.test.ts` |

**Vision Adapter Mode (`YieldInferenceAdapter`):**

| Current Mode | Event / Guard | Next Mode | Verification |
| :--- | :--- | :--- | :--- |
| `CALIBRATION` | `ready: false` or `fallbackSimulation: true` | `CALIBRATION` *(runner never invoked)* | `tests/yieldInference.test.ts` |
| `CALIBRATION` | `ready: true && !fallbackSimulation` + valid `.tflite`/`.onnx` | `TFLITE / ONNX LIVE` | `tests/yieldInference.test.ts` |
| `TFLITE / ONNX LIVE` | Native runner throws exception | `CALIBRATION` *(safe fallback)* | `tests/yieldInference.test.ts` |

---

## 3. Smoke vs. Regression vs. Release Candidate Exit Criteria

| Tier | Scope & Commands | Target Runtime | Mandatory Pass Criteria |
| :--- | :--- | :--- | :--- |
| **Smoke** | `npm run typecheck`, `npm test`, `npm run arch:check`, `.maestro/smoke-*.yaml` *(when emulator ready)* | `< 3 min` | `100%` pass, `0` arch violations, `0` TS errors |
| **Regression** | `npm run test:all` (`typecheck`, Convex `tsc`, `5×` determinism, `test:python`, `arch:check`) + `.maestro/regression-*.yaml` | `~5 min` | `5/5` determinism (`35/35`), `4/4` Python, `0` regressions |
| **Release Candidate (Gate 5)** | Regression + `npm run test:mutation`, `npm audit`, `"Check OWASP"`, `CH-01`–`CH-07`, Gate 3 human `G-01`–`G-03` | Nightly / Pre-Release | Mutation `>= 60%` (`89.12%` observed), `0` open `S4`, human sign-off |

---

## 4. The 19 ISTQB-Aligned Testing Processes (`TP-01`–`TP-19`)

| ID | Category | Testing Process / Technique | Target Modules & Epics / ADRs | Current Status | Command / Artefact |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **`TP-01`** | Static & Fitness | **TypeScript Static Analysis** (mobile, shared domain, Convex) | `app/`, `src/`, `convex/` | **Automated & Passing** | `npm run typecheck`; `npx tsc -p convex/tsconfig.json --noEmit` |
| **`TP-02`** | Static & Fitness | **JS/TS Module Boundary Fitness Functions** | `src/domain/`, `src/adapters/`, `src/services/`, `app/`, `convex/` | **Automated & Passing** | `npm run arch:check` (`scripts/.dependency-cruiser.mjs`) |
| **`TP-03`** | Static & Fitness | **Python Domain Syntax & Import Boundaries** | `backend/domain/contracts.py`, `backend/importlinter.toml` | **Automated & Passing (AST)** / CLI `Not Run` | `npm run test:python` (AST mirror); `lint-imports` CLI optional |
| **`TP-04`** | Static & Fitness | **Specification, ADR & Design-Token Parity Review** | `ADR-001..003`, `docs/ux/design-tokens.json`, `src/theme/colors.ts` | **Automated & Passing** | `tests/designTokens.test.ts` (3/3) |
| **`TP-05`** | ISTQB Level | **Component / Unit + Property (`fast-check`) + `5×` Determinism + Mutation** | `src/domain/`, `src/services/offlineSyncService.ts`, `src/adapters/vision/` | **Automated & Passing** | `npm run test:determinism` (`5/5`, `35/35`); `npm run test:mutation` (`89.12%`) |
| **`TP-06`** | ISTQB Level | **Component Integration (Real `node:sqlite` WAL v4)** | `offline_cache` DDL, `BEGIN IMMEDIATE`, migration, purge, FIFO runner | **Automated & Passing** *(live Convex harness TBD)* | `tests/sqliteWal.integration.test.ts` (caught & fixed `sqlite_meta`) |
| **`TP-07`** | ISTQB Level | **System Testing (Maestro Android / iOS Flows)** | `app/(tabs)/*`, `app/auth.tsx`, `app/(tabs)/scanner.tsx` | **Authored — Pending Device Run** | `.maestro/*.yaml` (needs `eas.json` + emulator) |
| **`TP-08`** | ISTQB Level | **Acceptance Testing (Gate 3 Field UAT & Play Store)** | `G-01`–`G-03` outdoor daylight grower tasks | **Protocol Ready — Not Run** | [docs/ux/usability-test-plan.md](../ux/usability-test-plan.md) |
| **`TP-09`** | Black-Box Design | **Equivalence Partitioning (EP)** | Harvest/soil moisture bands, network classes, dataset targets | **Automated & Passing** | `tests/propertyAndBoundary.test.ts`, `tests/test_backend_domain.py` |
| **`TP-10`** | Black-Box Design | **3-Value Boundary Value Analysis (BVA)** | Moisture (`0/0.01/8/8.01/10/10.01/100/100.01`), `14`-day purge, `60 s` lease | **Automated & Passing** *(UI `18`-tile/`0.75` manual)* | `tests/propertyAndBoundary.test.ts`, `tests/sqliteWal.integration.test.ts` |
| **`TP-11`** | Black-Box Design | **Decision Table Testing** | `DT-1`–`DT-6` offline sync gate × auth × ownership × validity | **Automated & Passing** | `tests/offlineSync.adr001.test.ts`, `tests/sqliteWal.integration.test.ts` |
| **`TP-12`** | Black-Box Design | **State Transition Testing** | Sync queue & `YieldInferenceAdapter` fallback states | **Automated & Passing** | `tests/offlineSync.adr001.test.ts`, `tests/yieldInference.test.ts` |
| **`TP-13`** | White-Box & Contract | **Branch / Fault-Injection & Targeted Mutation** | Mid-ACK drops, poison pills, runner throws, StrykerJS mutants | **Automated & Passing** | `npm run test:mutation` (`89.12%` killed) |
| **`TP-14`** | White-Box & Contract | **Schema & Contract Testing (YAML + ML Manifest)** | `asyncapi.yaml`, `openapi.yaml`, `walnut-ml-datasets.odcs.yaml`, `weights/manifest.json` | **Automated & Passing** | `tests/contractsValidation.test.ts` (4/4) |
| **`TP-15`** | Experience-Based | **Exploratory SBTM Field Charters** | `CH-01`–`CH-07` outdoor/offline/gloved testing | **Protocol Ready — Not Run** | [mobile-field-test-charter.md](./mobile-field-test-charter.md) |
| **`TP-16`** | Experience-Based | **Error Guessing, Fuzzing & Anti-Persona (`P-07`)** | Unicode/CRLF fuzzing, `OWNERSHIP_REJECTED`, zero-PII error/log spy | **Automated & Passing** *(live Convex pen-test pending)* | `tests/propertyAndBoundary.test.ts`, `tests/sqliteWal.integration.test.ts` |
| **`TP-17`** | Non-Functional | **Offline Resilience & Native Perf/Battery** | Non-monotonic clocks, signal gates, `weatherApiService.ts` timeout, FPS/RAM | **Partial** (clock/sync automated; native `netinfo` & FPS/battery pending) | `CH-02`, `BLK-01`, `BLK-07` |
| **`TP-18`** | Non-Functional | **Usability & Accessibility (Daylight / Gloved)** | `48 dp` / `56 dp` targets, Light/Dark contrast, SUS `>= 75` | **Protocol Ready — Not Run** | [docs/ux/usability-test-plan.md](../ux/usability-test-plan.md), `designTokens.test.ts` |
| **`TP-19`** | Non-Functional | **Security, Privacy & Dependency Hygiene** | `convex/lib/auth.ts`, `~4 km` snapping, `npm audit`, OWASP 2025/2026 | **Partial** (`npm audit fix` cut prod `13` -> `7`, `0` critical; `"Check OWASP"` pending) | `npm audit --omit=dev`; `BLK-04` |

### Summary Rollup (`19` Processes)
- **Automated & Passing**: **`13`** (`TP-01`, `TP-02`, `TP-03`, `TP-04`, `TP-05`, `TP-06`, `TP-09`, `TP-10`, `TP-11`, `TP-12`, `TP-13`, `TP-14`, `TP-16`)
- **Partial**: **`2`** (`TP-17`, `TP-19`)
- **Authored / Protocol Ready — Not Run**: **`4`** (`TP-07`, `TP-08`, `TP-15`, `TP-18`)
