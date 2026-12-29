# ISO/IEC 25010:2023 Product Quality Audit (`WalnutIQ` Mobile)

> **Posture**: Read-only, evidence-backed static and CLI verification audit (no source files edited).  
> **Standard**: ISO/IEC 25010:2023 (all 9 characteristics; Security delegated to OWASP 2025/2026; Maintainability delegated to `code-standards`).  
> **Note**: Mobile-only repository audit. Browser portal, SEO, Lighthouse, and SSR checks are `N/A` (separate repository).

---

## 1. Project Profile

- **Project**: `WalnutIQ: Tree Care & AI Count` (`walnutiq-tree-care-ai-count`, `v1.0.0`)
- **Stack**: Expo `57.0.33` · React Native `0.86.3` · React `19.2.3` · TypeScript `~6.0.3` · `expo-sqlite` (WAL) · `expo-camera` · Convex `^1.17.0` · Clerk (`@clerk/expo`) · Pure Python domain (`backend/domain/contracts.py`)
- **App Type**: Offline-first Mobile App (Android & iOS) + Serverless Cloud Backend (Convex)
- **Audit Date**: `2026-12-29`

---

## 2. 9-Pillar ISO/IEC 25010:2023 Scorecard

| # | Characteristic (ISO/IEC 25010:2023) | Status | Key Observed Evidence | Top Finding / Note |
| :-: | :--- | :-: | :--- | :--- |
| 1 | **Functional Suitability** | `Partial` | `ADR-004` gates `shop.tsx`, `community.tsx`, `price_offer`, and live weather/sensor cards via `EXPO_PUBLIC_LAUNCH_RING=phase1`; `EP-05` Harvest Lot CSV Export implemented; `eas.json` & `1024x1024` Play icons added | Live EAS cloud preview build execution still pending (`BLK-02`) |
| 2 | **Performance Efficiency** | `Partial` | `offlineMapCacheService.ts` caps `<= 18` tiles/field with `7500 ms` timeout; `weatherApiService.ts` `fetchWithTimeout` (`7500 ms`); `offlineSyncService.ts` 14-day purge | Live mobile cold-start, FPS, and battery remain `Not Measured Locally` |
| 3 | **Compatibility** | `Pass` *(device check pending)* | `@react-native-community/netinfo@12.1.5` wired via `mapNetInfoStateToConnectionQuality()` (fail-closed `'unknown'`, static `'4g'` removed); `metro.config.js` registers `.tflite`/`.onnx` | Verify cellular handoff on physical Android device (`CH-02`) |
| 4 | **Interaction Capability** *(2023)* | `Partial` | `tests/designTokens.test.ts` (`3/3` pass) checks 78 W3C DTCG tokens & `48px`/`56px` targets; `docs/ux/usability-test-plan.md` authored | Gate 3 human outdoor daylight study (`G-01`–`G-03`, `SUS >= 75`) not yet executed; zero synthetic substitution allowed |
| 5 | **Reliability** | `Pass` *(device check pending)* | `offlineSync.adr001.test.ts` (`7/7` incl. NetInfo mapper), `sqliteWal.integration.test.ts` (`5/5`), `yieldInference.test.ts` (`4/4`); `syncOfflineBatch` removed; `sqlite_meta` -> `walnutiq_meta` fixed | Physical-device offline/flapping check pending (`CH-02`) |
| 6 | **Security** *(delegated)* | `Partial` | OWASP 2025/2026 hardened (`OWASP-01`–`05`, `07`–`09` fixed; env-driven `ADMIN_EMAILS`, strict `emailVerified === true`, env-only Clerk issuer, banned guards, timeouts, CI SHA pins); client JPEG EXIF/GPS stripping (`exifStripper.ts`); `npm audit --omit=dev` = **`7`** (`0` critical) | Remaining `7` advisories are waived Expo SDK 57 upstream pins; server-side EXIF check & DPO legal sign-off pending |
| 7 | **Maintainability** *(delegated)* | `Pass` | Pure `src/domain/`, DIP `YieldInferenceAdapter`, `scripts/.dependency-cruiser.mjs` (`0` violations), `46/46` Node tests (`10` suites, `5/5` determinism), `4/4` Python tests + AST import check, StrykerJS **`89.12%`** (`moisture.ts` `88.52%`, `yieldMath.ts` `92.00%`) | Strong automated quality net; `lint-imports` CLI optional (`Not Run`, AST mirror passing) |
| 8 | **Flexibility** *(2023)* | `Pass` | Replaceable `YieldInferencePort`, env-driven `EXPO_PUBLIC_LAUNCH_RING`, `.env.example`, pinned `package-lock.json`; `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` hook removed from `app.config.ts`; hardcoded `ADMIN_EMAIL` removed | Aligned with `ADR-002` & `ADR-004` |
| 9 | **Safety** *(new in 2023)* | `Partial` | `YieldInferenceAdapter.ts:55-66` enforces honest `CALIBRATION` fallback; `moisture.ts` flags `> 10%` mold risk; `harvestCsv.ts` neutralizes formula injection; unsynced rows never purged | `weights/manifest.json` remains `ready: false` / `fallbackSimulation: true` (`BLK-03`, `AGPL-3.0` sign-off pending) |

---

## 3. Detailed Findings (`Partial` Only)

### 1. Functional Suitability
- **Functional completeness / Appropriateness** — `docs/epic/README.md`, `app/shop.tsx`, `convex/shop.ts`, `app/(tabs)/community.tsx`, `app/(tabs)/marketplace.tsx`: Features implemented ahead of / outside the `ADR-003` Phase 1 Negative Scope Fence (`shopOrders`, multi-currency offers, community feeds, live Tuya telemetry) while `EP-05` Harvest Lot CSV Export remains missing. **Impact**: Scope drift and regulatory/complexity risk before Phase 1 launch.
- **Functional completeness (Release Packaging)** — `eas.json` (`False` / missing), `assets/images/` (only `walnut-open-hero.jpg` and `walnut-splash.png`; missing `icon.png` and `adaptive-icon.png`). **Impact**: Blocks EAS / Google Play store production build (`EPIC-07`).
- **Documentation & Claim Grounding** — *Resolved `2026-12-27`*: `README.md`, `AGENTS.md`, `.gitignore`, `.agents/rules/`, and `.agents/skills/walnutiq-yolo-export/SKILL.md` now focus strictly on the mobile app, explicitly disclose `CALIBRATION` preview (`ready: false`), and remove stale web-app/ML-worker references.

### 2. Performance Efficiency
- **Time behaviour / Resource utilization** — `src/services/weatherApiService.ts:47,91`: Both `geocodeOrchardLocation` and `fetchFromOpenMeteo14d` invoke `fetch(url)` without an `AbortController` timeout (unlike `src/services/offlineMapCacheService.ts:69`, which sets a `7500 ms` timeout). **Impact**: On marginal rural 2G/3G links, hung weather requests can stall UI refreshes and consume battery.
- **Time behaviour / Capacity (Runtime Benchmarks)** — Native Android/iOS cold-start time, scanner camera FPS, memory footprint, and battery drain are **`Not Measured Locally`**. **Impact**: Must be profiled on a mid-range Android device during Gate 5.

### 3. Compatibility
- **Interoperability** — `src/services/networkQualityService.ts:27-50`: Uses `navigator.onLine` and browser `navigator.connection` with a static `'4g'` fallback on native (`Platform.OS === 'web' ? 'wifi' : '4g'`). **Impact**: On Android/iOS without browser `navigator.connection`, rural `2G`/`3G` or offline transitions may misreport as `'4g'`, defeating the `ADR-001` strong-signal sync gate.

### 4. Interaction Capability
- **Operability / User engagement / Inclusivity** — `docs/ux/usability-test-plan.md`: Automated design-token checks pass (`3/3`), and daylight/gloved design invariants are codified (`48px`/`56px`), but **zero human field usability sessions** (`G-P1`–`G-P5`) have been recorded yet. **Impact**: Gate 3 cannot pass until real grower evidence and `SUS >= 75` are logged.

### 5. Reliability
- **Fault tolerance / Recoverability** — `src/services/networkQualityService.ts:27-50` & `src/services/weatherApiService.ts:47,91`: See Compatibility and Performance Efficiency findings above. Underlying queue durability and recovery logic (`offlineSyncService.ts`, `sqliteCache.ts`, `YieldInferenceAdapter.ts`) is strong and verified (`10/10` unit tests across `offlineSync.adr001` + `yieldInference`).

### 6. Security *(Zero-Overlap Delegation to OWASP 2025/2026)*
- **Authenticity / Accountability** — `convex/lib/auth.ts:4`: Hardcodes an `ADMIN_EMAIL` literal inside committed source code. **Impact**: Leaks a personal email address in a public repo and couples admin identity to a literal string rather than purely role-based database claims or environment configuration. *(Email literal intentionally omitted from this document.)*
- **Resistance / Verification Gap** — Non-breaking `npm audit fix` cleared `cross-spawn` (critical), `ws`/`convex`/`viem` (high), `terser` (moderate), and `node-forge` (low), reducing production advisories from `13` to **`7` (`4 moderate, 3 high, 0 critical`)**. The remaining `7` belong to two upstream Expo SDK 57 pins (`minimatch` build-time CLI only; `decode-uri-component` deep-link DoS inside `expo-router@57.0.32`, where `--force` would break Expo SDK 57 by jumping to `expo-router@58.1.2`). Both are formally waived in [gate-05-quality-readiness-signoff.md](./gate-05-quality-readiness-signoff.md). A dedicated `"Check OWASP"` audit (`A01`–`A10`, `LLM01`–`LLM10`, `ASI01`–`ASI10`) has **Not Run**. **Impact**: Run `"Check OWASP"` pre-release and revisit the 2 Expo pins during Expo SDK 58 upgrade.

### 8. Flexibility
- **Adaptability / Replaceability** — `app.config.ts:6`: Still injects `googleMapsApiKey` if `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` is populated. **Impact**: Guard against accidental paid-key drift (`ADR-002` free-only maps policy). `convex/lib/auth.ts:4` hardcoded admin email also reduces multi-environment portability.

### 9. Safety
- **Hazard warning / Fail safe** — `weights/manifest.json:13-14,34-35`: Both `walnut_canopy_v1` and `walnut_ground_v1` have `"ready": false` and `"fallbackSimulation": true`. **Impact**: `YieldInferenceAdapter.ts:55-66` safely blocks silent fake production inference, but Google Play release notes and `README.md` must clearly state `CALIBRATION` preview status unless real `.tflite` weights are trained, exported, and verified on-device.

---

## 4. Prioritized Fix & Improvement Map

| Priority | Pillar | Actionable Improvement | Target Files | Effort |
| :-: | :--- | :--- | :--- | :-: |
| **`P0`** | Compatibility / Reliability | Replace `navigator.connection` native `'4g'` fallback with `@react-native-community/netinfo` (gated behind user dependency approval) | `src/services/networkQualityService.ts`, `package.json` | `M` |
| **`P0`** | Functional Suitability | Add `eas.json` and Google Play icons (`icon.png`, `adaptive-icon.png`) for production Android/iOS build | `eas.json`, `assets/images/`, `app.json` | `S` |
| **`P0`** | Safety / Functional Suitability | Decide Phase 1 release posture for `weights/manifest.json`: either export real `.tflite` weights (`ready: true`) OR label `CALIBRATION` preview explicitly across Play listing and `README.md` | `weights/manifest.json`, `README.md` | `M` / `L` |
| **`P0`** | Security | Move hardcoded `ADMIN_EMAIL` literal out of `convex/lib/auth.ts:4` to role/env-based authorization; run dedicated `"Check OWASP"` + `npm audit` | `convex/lib/auth.ts` | `S` |
| **`P1`** | Performance / Reliability | Add `AbortController` timeouts (e.g., `7500 ms` matching `offlineMapCacheService.ts:69`) around `fetch(url)` in `weatherApiService.ts` | `src/services/weatherApiService.ts` | `S` |
| **`P1`** | Functional Suitability | Resolve `ADR-003` scope drift (feature-flag or defer Phase 1 fence items) and implement `EP-05` Harvest Lot CSV Export | `docs/epic/README.md`, `app/shop.tsx`, `app/(tabs)/marketplace.tsx` | `M` |
| **`P1`** | Interaction Capability | Execute physical-device Gate 3 human usability study (`G-P1`–`G-P5`) and `CH-01`–`CH-07` mobile exploratory charters | `docs/ux/usability-test-plan.md`, `docs/testing/mobile-field-test-charter.md` | `M` |
| **`P2`** | Maintainability | Install `import-linter` in Python dev env / CI and run `lint-imports --config backend/importlinter.toml` | `backend/importlinter.toml` | `S` |
| **`P2`** | Flexibility | Confirm `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` remains unset in release profiles (or remove unused hook per `ADR-002`) | `app.config.ts`, `.env.example` | `S` |
| **`P2`** | Performance Efficiency | Profile cold-start time, scanner FPS, and battery usage on a mid-range Android device in sunlight/offline mode | Device profiling log | `M` |

---

## 5. ISO/IEC 25059:2023 (AI System Quality Appendix — `WalnutIQ` Mobile)

- **Fail-Hard Model Readiness (`tests/contractsValidation.test.ts`)**: Verifies `weights/manifest.json` enforces `ready === !fallbackSimulation`, valid thresholds in `(0, 1)`, and non-empty on-disk mobile weights whenever `ready === true`.
- **Transparency & Honesty (`ADR-002`)**: Both `walnut_canopy_v1` and `walnut_ground_v1` currently have `ready: false` / `fallbackSimulation: true`, so `YieldInferenceAdapter` strictly emits `CALIBRATION` preview rather than claiming production detection accuracy.
- **Human-in-the-Loop Override**: Low-confidence `< 75%` amber warning and `56 dp` manual override stepper are locked via `docs/ux/design-tokens.json` and `CH-04`.
- **CRISP-ML(Q) Golden-Set Boundary**: Dataset leakage audits, CLIP curation, and `yolo detect val` slicing across lighting/weather conditions live in the separate ML Studio repo (`walnut-ml-datasets.odcs.yaml` defines the schema contract here).

---

## 6. Next Action

> **Resolution Note (`2026-12-29`)**: `BLK-01` (`@react-native-community/netinfo`), `BLK-04` (OWASP / `ADMIN_EMAILS`), `BLK-07` (`weatherApiService.ts` `7500 ms` timeout), `BLK-08` (`EXPO_PUBLIC_LAUNCH_RING=phase1` + `EP-05` CSV export), `app.config.ts` Google Maps hook removal, `eas.json` + Play icons, and client JPEG EXIF stripping are now implemented under `ADR-004`. Section 3–4 retain historical pre-fix context where noted.

Approve which remaining human/hardware **`P0` / `P1`** gates to execute next (`BLK-02` EAS cloud build, `BLK-03` `.tflite` / `AGPL-3.0`, `BLK-05` device Maestro/SBTM, `BLK-06` Gate 3 human sessions). Remaining items stay parked in [docs/project-log.md](../project-log.md).
