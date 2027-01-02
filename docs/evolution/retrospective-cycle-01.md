# Cycle-01 Retrospective — Wins, Friction, Debt & Learnings (`WalnutIQ`, Stage 12)

> **Baseline:** `HEAD` `66404f0` (`2027-01-01`) | **Scope:** Observed Cycle-01 facts from Stages 7–11 only. No invented incident counts, savings figures, or user-study results (`Not Measured Locally` where live field data has not yet been gathered).

---

## 1. Observed Cycle-01 Wins

- **Offline-First Data Safety (`ADR-001` / `ADR-005`):** Unlimited local SQLite WAL (`offline_cache`, `walnutiq_meta`) with strict FIFO (`ORDER BY createdAtMs ASC, rowid ASC`), immediate transactional deletion **only** after server `SYNCED` ACK, 5-day device-loss warning modal (`StaleOfflineDataWarningModal`), and cloud-only `EP-05` harvest CSV export (`buildCloudHarvestLotsCsv`).
- **Automated Verification & Determinism:** `npm run test:all` verified at Exit `0` (`72/72` Node tests across `13` suites passing `5/5` consecutive runs, `4/4` Python domain/AST boundary tests, `0` `dependency-cruiser` violations, both mobile & Convex typechecks clean). Baseline StrykerJS mutation score recorded at `89.12%` (`2026-12-29`, [../testing/gate-05-quality-readiness-signoff.md](../testing/gate-05-quality-readiness-signoff.md)).
- **Latent Bug Caught by Real Integration Tests:** `tests/sqliteWal.integration.test.ts` caught SQLite 3.x rejecting the reserved table name `sqlite_meta`, fixed to `walnutiq_meta`.
- **Supply-Chain & Security Hardening:** Immutable 40-char SHA-pinned GitHub Actions (`ci-quality-and-security.yml`, Trivy `v0.35.0`), env-driven `ADMIN_EMAILS` with `identity.emailVerified === true`, fail-closed `convex/auth.config.ts`, `TR_KVKK`/`UK_GDPR` IP-geo consent (`analyticsTelemetry` defaults `false`), and client-side JPEG `APP1`/`APP13`/`COM` EXIF/GPS stripping (`src/domain/privacy/exifStripper.ts`).
- **Mobile Field UX Polish:** Unified top-pinned `TopSheetPopup` with interactive right-side scrollbar and `HorizontalSlidableTabs`, consistent 5-tab bar keeping `Scan` centered (disabling `Buyer Desk` for Producers; preserving 2-button bar for pure Wholesalers), `4:3` scanner placeholder previews (`assets/scanner/*.jpg`), searchable `?` country-code picker, and admin-queued `passwordResetRequests`.
- **Complete Stage 10 & Stage 11 Playbooks:** Zero-duplication operational docs across [../transition/](../transition/README.md) and [../operations/](../operations/README.md), with honest `CLOSED_TESTING_ONLY` locking.

---

## 2. Observed Friction Points

1. **Convex Strict `auth.config.ts` Env Loader:** Referencing optional fallback env names (`CLERK_JWT_ISSUER_DOMAINS`) caused `pnpx convex dev` to fail before JS fallback logic executed; resolved by keeping only `CLERK_JWT_ISSUER_DOMAIN` in `convex/auth.config.ts`.
2. **Clerk Session Reverification on Role Switch:** Calling `user.update({ username })` unconditionally on settings save triggered `"You need to provide additional verification to perform this operation"` when switching Wholesaler ↔ Producer; fixed by updating Clerk `username` only when a `phone_`-registered account actually changes its mobile number.
3. **Cross-Platform React Native Web Gaps:** `Alert.alert` is a silent no-op on Web (replaced with cross-platform `<Modal>` for Delete Account), bare `router.back()` raised unhandled `GO_BACK` warnings on refresh (replaced with `src/utils/safeGoBack.ts`), and `StyleSheet.absoluteFillObject` broke TypeScript `6` / RN `0.86` typing (replaced with explicit `top/left/right/bottom: 0`).
4. **Upstream Expo SDK 57 Advisories:** `7` transitive production advisories (`0` critical, `3` high `decode-uri-component`, `4` moderate `minimatch`) remain waived pending a coordinated Expo SDK 58 upgrade ([../testing/gate-05-quality-readiness-signoff.md](../testing/gate-05-quality-readiness-signoff.md)).
5. **External/Hardware Validation Still Pending:** Live EAS builds (`BLK-02`), physical-device `.maestro/` & SBTM charters (`BLK-05`), Gate 3 human usability sessions (`BLK-06`), and live staging rollback drills remain unexecuted.

---

## 3. Technical Debt & Hygiene Sweep Notes

### A. Automated Dead-Code (`knip`) Status
- **`knip` CLI Status:** **`Not Installed Locally`** (absent from `package.json` `devDependencies`).
- **Manual Dead-Infra Inventory (Cross-Link [../transition/adoption-and-handoff.md](../transition/adoption-and-handoff.md)):**
  - `5` superseded 14-day purge helpers retained for compatibility: `markSingleRecordSyncedInSqlite`, `markRecordsSyncedInSqlite`, `purgeExpiredSyncedInSqlite`, `runFourteenDayAutoPurge`, `eligibleForPurgeCount` (`src/services/sqliteCache.ts` / `src/services/offlineSyncService.ts`).
  - `5` unused Phase 2 `.env.example` placeholder keys: `EXPO_PUBLIC_TUYA_CLIENT_ID`, `EXPO_PUBLIC_TUYA_REGION`, `EXPO_PUBLIC_STRIPE_CHECKOUT_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
  - `2` runtime env keys read in code but missing from `.env.example`: `CLERK_SECRET_KEY` (`convex/users.ts`) and `EXPO_PUBLIC_WEATHERAPI_KEY` (`src/services/weatherApiService.ts`).

### B. Retired Model ID & Artifact Hygiene
- Active manifest IDs in `weights/manifest.json`: `walnut_canopy_v1` and `walnut_ground_v1` (strictly isolated; both `ready: false`, `fallbackSimulation: true`).
- Exported binaries (`yolov11n-walnut-int8.onnx`, `walnut_canopy.tflite`, `walnut_ground.tflite`): all `PENDING_EXPORT` — zero retired or unverified `.pt`/`.tflite` binaries committed in this repo (`.gitignore` excludes `*.pt`).
- Verify `weights/manifest.json` SHA-256 (`e288cbab551ad2a7247e4426aae5e57d98ce925551a24822322cdbf41ab8b9d8`) stays in lockstep with [../../infra/ml-export/yolov11n-checksums.sha256](../../infra/ml-export/yolov11n-checksums.sha256).

### C. Feature-Flag & Experiment `expires_at` Hygiene

| Flag / Experiment | Default | Purpose | Review / `expires_at` Date | Next Action |
| :--- | :---: | :--- | :---: | :--- |
| `EXPO_PUBLIC_LAUNCH_RING` | `'phase1'` | Enforces `ADR-003` / `ADR-004` Phase 1 Negative Scope Fence | Review at Gate 5 / Cycle-02 `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | Permanent guard until Phase 2 ADR approval |
| `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED` / `FEATURE_CLOUD_SYNC_ENABLED` | `'true'` | Emergency cloud-sync kill switch preserving SQLite WAL queue | Permanent operational kill switch | Keep; verify live staging drill |
| `exp-01-batch-triage-hints` *(planned, not wired)* | `false` (`Not Run`) | Governed wholesaler batch triage hints experiment | `2027-03-31` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | Graduate or retire per [exp-01-batch-triage-hints.md](./experiments/exp-01-batch-triage-hints.md) |

---

## 4. Security, Privacy & Licensing Learnings

1. **Ultralytics `AGPL-3.0` Commercial Hold (`BLK-03`):** Bundling or serving `YOLO11n` weights commercially requires human legal selection of Enterprise License, `AGPL-3.0` compliance, or an **`Apache-2.0`/`MIT`** detector swap (`ADR-008`).
2. **External Weather API Terms:** Free Open-Meteo tier is non-commercial; default switch to **MET Norway (`CC-BY-4.0`)** or a paid Open-Meteo plan is required before commercial launch ([../security/licence-ip-register.md](../security/licence-ip-register.md)).
3. **Pseudonymization ≠ Anonymization (`DPA 2018 s. 171` Risk):** Client JPEG EXIF stripping alone does not anonymize field photos if a reversible linkage key or grower ID remains. Server-side re-stripping and key deletion are required before any external ML transfer — flag all statutory interpretations for qualified legal/ICO/DPO counsel ([retention-and-erasure-matrix.md](./retention-and-erasure-matrix.md)).
4. **Agent File-Read Boundary:** Terminal sandboxing does **not** block built-in `read_file`; explicit IDE Deny rules for `.env`, `.env.local`, `*.keystore`, `*.jks`, and `*.pem` remain mandatory (`AGENTS.md`).
