# Gate 5: Quality Readiness Sign-Off (`WalnutIQ` Mobile `v1.0.0`)

> **Overall Gate 5 Decision**: **`HOLD — NOT SIGNED OFF FOR PRODUCTION RELEASE`**  
> **Scope**: `WalnutIQ` Expo Mobile App (`app/`, `src/`, `convex/`, `backend/domain/`, `weights/manifest.json`, `.maestro/`). Separate web portal is tracked outside this repository.  
> **Evaluation Date**: `2026-12-27`  
> **Reason for `HOLD`**: All local automated unit, property, SQLite WAL, contract, Python, architecture, and StrykerJS mutation checks pass (`test-results/latest-results.md`), **but** mandatory P0 release blockers remain open (`BLK-01`–`BLK-06`).

---

## 1. Automated Verification Evidence (`2026-12-27`)

| Check | Exact Command | Observed Result | Notes |
| :--- | :--- | :--- | :--- |
| Consolidated runner | `npm run test:all` | **Passed** (`22s`) | Post-`npm audit fix` run; generates `test-results/test-run-YYYY-MM-DD-results.md` & `test-results/latest-results.md` |
| Unit, property (`fast-check`), SQLite WAL, zero-PII, token & contract tests | `npm test` | **Passed (`35/35`)** | 7 suites (`contractsValidation`, `designTokens`, `moistureContract`, `offlineSync.adr001`, `propertyAndBoundary`, `sqliteWal.integration`, `yieldInference`) |
| `5×` determinism loop | `npm run test:determinism` | **Passed (`5/5` runs)** | `5.9s` total; zero flaky tests *(stderr emits Node `ExperimentalWarning`)* |
| Python domain BVA, seeded property & AST import boundary | `npm run test:python` | **Passed (`4/4` tests)** | `0.005s`; mirrors `backend/importlinter.toml` forbidden modules |
| Targeted StrykerJS mutation testing | `npm run test:mutation` | **`89.12%` (`26s`)** | Ran prior to `npm audit fix` *(re-run optional)*; `131` killed, `16` survived, `0` errors (`moisture.ts`: `88.52%`, `yieldMath.ts`: `92.00%`; break threshold `60%`) |
| JS/TS architecture boundary fitness | `npm run arch:check` | **Passed (`0` violations)** | `2.8s` via `scripts/.dependency-cruiser.mjs` |
| Mobile / shared TypeScript check | `npm run typecheck` | **Passed (`7.1s`)** | Exit `0` |
| Convex TypeScript check | `npx tsc -p convex/tsconfig.json --noEmit` | **Passed (`2.9s`)** | Exit `0` |
| Production dependency audit (post-`npm audit fix`) | `npm audit --omit=dev --audit-level=low` | **`7` advisories (`0` critical)** | Down from `13` (`1 low, 5 moderate, 6 high, 1 critical`). Cleared `cross-spawn` (critical), `ws`/`convex`/`viem` (high), `terser` (moderate), `node-forge` (low). Remaining `7` (`4 moderate, 3 high`) are upstream Expo SDK 57 pins waived below. |
| Python `import-linter` CLI | `lint-imports --config backend/importlinter.toml` | **Not Run** | `import-linter` CLI not installed; AST check runs in `npm run test:python` |
| Security audit | `"Check OWASP"` | **Not Run** | Required before final Gate 5 release sign-off |
| Maestro mobile E2E & native profiling | `.maestro/`, cold-start / FPS / battery | **Pending Device Run** | Requires `eas.json` and Android emulator / physical device |

> **Defect Caught & Resolved During Gate 5 Prep**: `tests/sqliteWal.integration.test.ts` caught a real latent crash in `src/services/sqliteCache.ts` (reserved table name `sqlite_meta` rejected by SQLite 3.x). Renamed to `walnutiq_meta` across all 5 occurrences.

---

## 2. Gate 5 Exit Criteria Checklist

### A. Static Analysis, Architecture & Contracts
- [x] `npm run typecheck` passes cleanly (`0` errors).
- [x] `npx tsc -p convex/tsconfig.json --noEmit` passes cleanly (`0` errors).
- [x] `npm run arch:check` passes cleanly (`0` violations across `81` modules / `313` dependencies).
- [x] `tests/contractsValidation.test.ts` validates `asyncapi.yaml`, `openapi.yaml`, `walnut-ml-datasets.odcs.yaml`, and `weights/manifest.json` (`4/4`).
- [x] `npm run test:python` passes AST import-boundary check (`4/4`).
- [ ] Optional `lint-imports --config backend/importlinter.toml` CLI executed in CI *(currently Not Run)*.

### B. Automated Tests, Property, SQLite WAL & Mutation
- [x] `npm test` passes `35/35` across all 7 Node suites.
- [x] `npm run test:determinism` passes `5/5` consecutive runs.
- [x] `npm run test:mutation` passes `60%` break threshold (`89.12%` observed).
- [x] Real `node:sqlite` WAL `BEGIN IMMEDIATE` & `14`-day purge integration verified (`sqliteWal.integration.test.ts`).
- [ ] Live Convex integration harness verified *(TBD — `convex-test`)*.

### C. ISO/IEC 25010:2023 & ISO/IEC 25059:2023 Audits
- [x] 9-pillar ISO/IEC 25010:2023 audit + ISO/IEC 25059:2023 AI appendix documented in [iso-25010-audit.md](./iso-25010-audit.md).
- [ ] All `P0` findings in `iso-25010-audit.md` closed or formally waived.

### D. Mobile E2E & Exploratory Field Testing
- [x] `.maestro/` Smoke & Regression YAML flows authored (`3` flows).
- [ ] `.maestro/` flows and SBTM charters `CH-01`–`CH-07` executed on Android/iOS hardware ([mobile-field-test-charter.md](./mobile-field-test-charter.md)).
- [ ] `0` open `S4` Critical defects.

### E. Gate 3 Human Usability Evidence
- [ ] `5` real human grower outdoor daylight sessions (`G-P1`–`G-P5`) recorded in [docs/ux/usability-test-plan.md](../ux/usability-test-plan.md) (`>= 90%` completion, `< 45 s` capture, mean `SUS >= 75`).
- [ ] Zero synthetic AI walkthroughs counted as human usability evidence.

### F. Security, Compliance & Packaging
- [ ] Hardcoded `ADMIN_EMAIL` literal removed from `convex/lib/auth.ts:4` (role/env-based).
- [x] Non-breaking `npm audit fix` applied (`13` -> `7` prod advisories; `0` critical; Expo SDK 57 upstream pins waived below).
- [ ] `"Check OWASP"` (2025/2026) executed.
- [ ] `eas.json` and Google Play store icons (`icon.png`, `adaptive-icon.png`) added and verified in EAS preview build.
- [ ] `weights/manifest.json` release posture finalized (real `.tflite` exported **or** explicit `CALIBRATION` preview wording verified in `README.md` and store listing).
- [ ] `ADR-003` Phase 1 Negative Scope Fence disposition approved (`shop.tsx`, `marketplace.tsx` offers, `community.tsx`, and missing `EP-05` Harvest Lot CSV Export).

---

## 3. Open Blockers Register

| ID | Severity | Blocker Summary | Linked File / Standard | Closure Criteria |
| :-: | :-: | :--- | :--- | :--- |
| **`BLK-01`** | `P0` | Native connectivity detection falls back to static `'4g'` when `navigator.connection` is absent | `src/services/networkQualityService.ts:27-50` (`ADR-001`) | Wire `@react-native-community/netinfo` (after dependency approval) and pass `CH-02` flapping test |
| **`BLK-02`** | `P0` | Missing `eas.json` and Play app icons (`icon.png`, `adaptive-icon.png`) | `eas.json`, `assets/images/`, `app.json` (`EPIC-07`) | Add config + icons; complete clean EAS Android preview build |
| **`BLK-03`** | `P0` | Expo mobile AI `.tflite` detection still under active development (`weights/manifest.json` remains `ready: false` / `fallbackSimulation: true`) | `weights/manifest.json:13-14,34-35` (`ADR-002`) | Either ship verified `.tflite` weights **or** document `CALIBRATION` preview honestly in Play listing *(already clarified in `README.md`)* |
| **`BLK-04`** | `P0` | Hardcoded `ADMIN_EMAIL` literal & `"Check OWASP"` not yet run *(prod `npm audit` reduced `13` -> `7`, `0` critical; remaining `7` waived below)* | `convex/lib/auth.ts:4`, `package-lock.json` (Security / ISO 25010) | Switch to role/env-based check; run `"Check OWASP"` cleanly |
| **`BLK-05`** | `P0` | `.maestro/` flows & physical device exploratory charters `CH-01`–`CH-07` not yet run | `.maestro/`, [mobile-field-test-charter.md](./mobile-field-test-charter.md) | Execute on real Android/iOS hardware with `0` open `S4` |
| **`BLK-06`** | `P0` | Gate 3 human usability study (`G-P1`–`G-P5`) not yet completed | [docs/ux/usability-test-plan.md](../ux/usability-test-plan.md) | Record `5` real human grower sessions meeting `>= 90%` / `< 45 s` / `SUS >= 75` |
| **`BLK-07`** | `P1` | `weatherApiService.ts` outbound `fetch(url)` calls lack `AbortController` timeouts | `src/services/weatherApiService.ts:47,91` (ISO 25010 #2/#5) | Add `7500 ms` timeout matching `offlineMapCacheService.ts:69` |
| **`BLK-08`** | `P1` | `ADR-003` Phase 1 fence drift & missing `EP-05` Harvest Lot CSV Export *(`README.md` & stale web-app links cleaned)* | `docs/epic/README.md`, `README.md` (`ADR-003`) | Approve scope waiver or gate features |

### Accepted Upstream Expo SDK 57 Audit Waivers (`npm audit --omit=dev` = `7`)

| Transitive Chain | Severity (Count) | Exposure in Mobile App | Waiver Rationale & Exit Trigger |
| :--- | :-: | :--- | :--- |
| `minimatch` -> `@expo/fingerprint` -> `expo` -> `@clerk/expo` | Moderate (`4`) | **None** (build-time CLI tooling only) | No upstream fix on Expo SDK 57; clears on future Expo SDK upgrade |
| `decode-uri-component` -> `query-string` -> `expo-router@57.0.32` | High (`3`) | Low (client-side DoS on malformed deep-link query only; no RCE/data leak) | Fix requires breaking `expo-router@58.1.2`; do **not** run `npm audit fix --force`. Revisit during coordinated Expo SDK 58 upgrade. |

> *Note on `viem`*: `viem` is **not** a direct dependency of `WalnutIQ` and did not come from the removed web app — it is a transitive sub-dependency of `@clerk/expo` -> `@clerk/clerk-js` (`@base-org/account` / `@coinbase/wallet-sdk`). Its `ws` advisory was cleanly patched by `npm audit fix`.

---

## 4. Human Release Sign-Off *(Do Not Pre-Check by AI)*

| Role | Name / Handle | Decision (`APPROVE` / `HOLD` / `WAIVE`) | Date | Signature / Reference |
| :--- | :--- | :-: | :-: | :--- |
| QA Lead | `_______________` | `[ ] APPROVE` / `[x] HOLD` | `____-__-__` | `_______________` |
| Engineering Lead | `_______________` | `[ ] APPROVE` / `[x] HOLD` | `____-__-__` | `_______________` |
| Product Owner | `_______________` | `[ ] APPROVE` / `[x] HOLD` | `____-__-__` | `_______________` |
