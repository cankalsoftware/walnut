# WalnutIQ Project Ideas, Requests & Decision Log

Chronological decision, feature request, backlog, and referral ledger for **WalnutIQ: Tree Care & AI Count**.

---

## Copy-Paste Entry Template

```markdown
### YYYY-MM-DD — <Short Title>
- **Type**: Idea | Request | Decision | Referral
- **Status**: Planned | In Progress | Implemented | Reference
- **Summary**: Concise description of the idea, request, or referral.
- **Outcome / Next Step**: What was decided or what remains.
- **Related**: Relevant file paths, routes, or public links.
```

---

## Key Ideas & Backlog

### 2026-12-11 — Phase 2 (v2) Post-Launch Expansion (`EPIC-08`)
- **Type**: Idea
- **Status**: Planned
- **Summary**: Defer high-complexity operational features (in-app B2B financial escrow, multi-user orchard team RBAC, live two-way Tuya irrigation valve control, multi-crop non-walnut models, cloud GPU training + OTA `.tflite` delivery, and full multi-locale mobile i18n/RTL) to Phase 2 (v2).
- **Outcome / Next Step**: Locked outside v1 under `EPIC-08`; requires new ADRs (`ADR-003+`) before implementation.
- **Related**: `docs/epic/EPIC-08-phase-2-v2-expansion.md`, `docs/epic/stories/US-015-phase2-b2b-escrow-and-shared-orchard-teams.md`, `docs/epic/stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md`

### 2026-12-11 — Google Play v1 Pre-Submission Remaining Gates
- **Type**: Request
- **Status**: Planned
- **Summary**: Complete remaining pre-submission mobile artifacts: export trained `.tflite` weights for `walnut_canopy` and `walnut_ground` (`weights/manifest.json` `ready: true`, `fallbackSimulation: false`), link native TFLite runtime in EAS dev/prod build, create `eas.json` + missing app icons (`assets/images/icon.png`, `adaptive-icon.png`), and replace `navigator.connection` fallback on native with `@react-native-community/netinfo`.
- **Outcome / Next Step**: Tracked under `EPIC-03` (`US-006`) and `EPIC-07` (`US-013`, `US-014`).
- **Related**: `docs/epic/EPIC-03-ai-walnut-vision-pipeline.md`, `docs/epic/EPIC-07-google-play-and-production-release.md`, `weights/manifest.json`

---

## Implemented Requests & Decisions

### 2027-01-02 — Chapter 16 Prompt-Asset & Context-Budget Governance (`docs/prompts/`, `docs/context/`, `audit:prompts`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Added `.pr_agent.toml` aligned to `gemini/gemini-4-neon` (`reasoning_effort = "high"`, fallback `gemini/gemini-4-hydrogen`), zero-dependency 5-invariant `scripts/audit-prompt-assets.mjs` (frontmatter + unexpired `review_date`, zero banned deprecated model IDs, static prefix marker stability, zero GPS/EXIF/email/PII fixtures, zero committed `.agents/mcp_config.json`), two durable flat-schema prompts under `docs/prompts/` with sanitized fixtures and pure app-side length validators (`src/domain/prompts/promptOutputSchemas.ts`), CI wiring in `.github/workflows/ci-quality-and-security.yml`, unit tests (`tests/auditPromptAssets.test.ts`), post-edit UTF-8 context-floor log (`docs/context/context-budget.md`), and one-page `docs/context/context-map.md`. Preserved `ADR-001`–`ADR-008` untouched and kept `CLOSED_TESTING_ONLY` / `AGPL_3_0_HOLD=ACTIVE` intact.
- **Outcome / Next Step**: Verified via `pnpm run audit:prompts` and `npm run test:all`. UK GDPR/PECR/ICO guidance dates and `DPA 2018 s. 171` obligations remain flagged for qualified human legal/ICO verification.
- **Related**: `.pr_agent.toml`, `scripts/audit-prompt-assets.mjs`, `src/domain/prompts/promptOutputSchemas.ts`, `docs/prompts/`, `docs/context/`, `tests/auditPromptAssets.test.ts`, `.github/workflows/ci-quality-and-security.yml`

### 2027-01-01 — Stage 12 Evolution, Continuous Improvement & Retirement (`docs/evolution/` & `ADR-008`)
- **Type**: Decision
- **Status**: Implemented *(Gate 10 / HITL Gate 5: `Pending Human Sign-Off`; `ADR-008`: `Proposed`)*
- **Summary**: Created Stage 12 Tier 1 Full documentation suite under `docs/evolution/` plus immutable proposed ADR `docs/adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md` (preserving `ADR-001`–`ADR-005` untouched; `ADR-006`/`ADR-007` unassigned in this repo): `README.md`, `retrospective-cycle-01.md` (`knip` noted `Not Installed Locally`, model-ID & `expires_at` flag hygiene), `evolution-to-vision-loop.md` (Cycle-02 feedback within `ADR-003` Negative Scope Fence), `experiments/exp-01-batch-triage-hints.md` (`Not Run`, `expires_at: 2027-03-31`), `decommissioning/legacy-prototype-and-model-sunset.md`, `decommissioning/play-console-sunset-plan.md`, `decommissioning/finops-decommission-log.md`, `retention-and-erasure-matrix.md` (`DPA 2018 s. 171` pseudonymization warning; TR KVKK/UK GDPR/DUAA flagged for legal/DPO counsel), and `gate-10-evolution-and-retirement-signoff.md`. Registered `!docs/evolution/` in `.gitignore`, `AGENTS.md`, and `.agents/rules/governance-and-workflow.md`.
- **Outcome / Next Step**: `CLOSED_TESTING_ONLY` / `AGPL_3_0_HOLD=ACTIVE` remain locked. Complete human Gate 5 / Gate 10 sign-off, `AGPL-3.0` commercial decision, DPO review, live EAS/device/usability checks, and live FinOps review before any public GA promotion.
- **Related**: `docs/evolution/README.md`, `docs/evolution/gate-10-evolution-and-retirement-signoff.md`, `docs/adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md`, `.gitignore`, `AGENTS.md`, `.agents/rules/governance-and-workflow.md`

### 2026-12-31 — Stage 11 Live Operations & Observability Suite (`docs/operations/`, Tier 1 Full)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Created Stage 11 Tier 1 Full operations suite under `docs/operations/` (cross-linking `docs/transition/` without duplicating Stage 10 tables): `README.md`, `cutover-plan.md` (`CLOSED_TESTING_ONLY` lock & `AGPL-3.0` hold), `orr-checklist.md` (Vercel Pro ToS + AI-training opt-out, Convex backup/restore, Clerk auth/MFA, Stripe webhook status, `FEATURE_CLOUD_SYNC_ENABLED` kill switch, EXIF/DPIA continuity, `yolov11n` SHA-256 provenance), `slo-catalog.md`, `telemetry-schema.md` (zero-PII allowlist, `DPA 2018 s. 171` risk, prohibited fields), `hypercare-raci.md` (RACI, escalation roster, triage macros, legal-flagged complaints intake), `alert-routing.md` (`SEV-1`–`SEV-3` + read-only AI triage guardrails; external paging `Pending Pre-Commercial Setup`), `product-bi-spec.md`, 5 executable runbooks (`play-console-halt-rollback.md`, `offline-sync-backlog-check.md`, `stripe-webhook-mismatch.md`, `clerk-auth-outage.md`, `yolo11n-export-fallback.md`), and `gate-09-live-operations-signoff.md` (`Pending Human Sign-Off`; **HITL Gate 5 reserved for Chapter 15**). Registered `!docs/operations/` in `.gitignore`, `AGENTS.md`, and `.agents/rules/governance-and-workflow.md`.
- **Outcome / Next Step**: Public GA remains `No-Go` (`CLOSED_TESTING_ONLY`). Live staging rehearsals, external alerting setup, Clerk MFA check, DPO/Open-Meteo/`AGPL-3.0` sign-offs, and HITL Gate 5 (Chapter 15) remain open.
- **Related**: `docs/operations/README.md`, `docs/operations/gate-09-live-operations-signoff.md`, `docs/operations/runbooks/`, `.gitignore`, `AGENTS.md`, `.agents/rules/governance-and-workflow.md`

### 2026-12-30 — Help/FAQ Page, Animated First-Login Onboarding Tour & Setup Contact Page
- **Type**: Request
- **Status**: Implemented
- **Summary**: Added user-selected Stage 10 end-user guidance surfaces with zero new dependencies: pure `src/domain/help/helpContent.ts` (7 FAQ entries, 4 visual onboarding slides, 4 contact categories, SecureStore key sanitizer, CRLF-safe `mailto:` builder); `src/services/onboardingTourService.ts` (per-user first-login persistence); animated `src/components/OnboardingTourModal.tsx` (fade/slide transitions, animated progress bar, looping highlight pulse, theme-aware mini-screen previews for Orchard, Care Plan, FIFO Sync & 5-day warning, Camera `CALIBRATION` & cloud CSV); `app/help.tsx` FAQ accordion; `app/contact.tsx` support & data-protection complaints page with optional non-PII diagnostics; wired `Help, How-To Guide & Contact` card + `LegalLinksRow` into `app/sensor-settings.tsx` and added `Help & FAQ` / `Contact` links to `src/components/LegalLinksRow.tsx`.
- **Outcome / Next Step**: Verified via `tests/helpAndOnboarding.test.ts` and `npm run test:all`.
- **Related**: `src/domain/help/helpContent.ts`, `src/services/onboardingTourService.ts`, `src/components/OnboardingTourModal.tsx`, `app/help.tsx`, `app/contact.tsx`, `app/sensor-settings.tsx`, `src/components/LegalLinksRow.tsx`, `app/_layout.tsx`

### 2026-12-30 — Stage 10 Transition, Runbooks, ORR/PRR & Dead-Infra Audit (`docs/transition/`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Executed `/transition-runbooks` grounded in `HEAD` `e0a426530584af994feae7f09563349b338621fe`: created `docs/transition/` (`README.md`, `onboarding/README.md` with TNA across `P-01`–`P-05` + Diátaxis + KCS v6, `orr-checklist.md` Google SRE PRR Go/No-Go, `cutover-plan.md` phased Closed Testing pilot strategy, 5 executable runbooks under `runbooks/`, and `adoption-and-handoff.md` with read-only dead-infra ledger, RACI matrix, complaints intake check, and ADKAR/Kotter/Bridges). Registered `!docs/transition/` in `.gitignore` and governance docs. Flagged 3 runtime env keys missing from `.env.example` (`CLERK_SECRET_KEY`, `CLERK_JWT_ISSUER_DOMAINS`, `EXPO_PUBLIC_WEATHERAPI_KEY`), 5 unused Phase 2 `.env.example` keys, and 5 superseded 14-day purge helpers for owner review (zero auto-deletions).
- **Outcome / Next Step**: Public GA remains `No-Go` (`CLOSED_TESTING_ONLY` / `AGPL-3.0` hold, Gate 5 `HOLD`). Live staging drills, complaints intake SLA, and human sign-offs remain `Pending Execution` / `Pending Human Sign-Off`.
- **Related**: `docs/transition/README.md`, `docs/transition/orr-checklist.md`, `docs/transition/cutover-plan.md`, `docs/transition/adoption-and-handoff.md`, `docs/transition/onboarding/README.md`, `docs/transition/runbooks/`

### 2026-12-30 — Immediate Post-ACK SQLite Delete, 5-Day Warning Modal & Cloud-Only CSV Export (`ADR-005`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Amended `ADR-001` Decision 6 via `ADR-005` without rewriting historical ADRs: enforced unlimited local SQLite storage (`SQLITE_FULL` surfaced cleanly via `getLastSqliteWriteError()`), deterministic FIFO ordering (`createdAtMs ASC, rowid ASC`) in `loadOfflineCacheFromSqlite()` and `getNextPendingRecordInSqlite()`, immediate transactional deletion (`deleteSyncedRecordInSqlite()`) strictly after server `SYNCED` ACK approval (zero deletion on failed/paused uploads), and global `StaleOfflineDataWarningModal` triggering on launch/foreground and post-unsuccessful-sync whenever any unsynced local record is `>= 5` days old. Added authenticated `convex/sync.ts` `listMyHarvestBatches` query and `buildCloudHarvestLotsCsv()` so `EP-05` CSV export requires uploading all local data first and exports strictly from the cloud database.
- **Outcome / Next Step**: Verified with `npm run test:all` plus new FIFO/post-ACK delete, 5-day 3-value BVA, `rowid` tie-breaking, and cloud-CSV tests.
- **Related**: `docs/adrs/ADR-005-immediate-post-ack-sqlite-delete-and-5-day-unsynced-warning.md`, `src/services/offlineSyncService.ts`, `src/services/sqliteCache.ts`, `src/components/StaleOfflineDataWarningModal.tsx`, `convex/sync.ts`, `app/sensor-settings.tsx`

### 2026-12-30 — Stage 9 Deployment (Tier 1 Full, `CLOSED_TESTING_ONLY`, `v0.9.0-rc1`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Implemented Stage 9 Deployment artifacts grounded strictly in repo files and real hashes: added manual `workflow_dispatch` example blueprint (`docs/deployment/stage-09-deploy.example.yml`, kept under `docs/deployment/` rather than `.github/workflows/`; 40-char SHA-pinned actions, `permissions: contents: read`, zero `:latest` tags, clean skip when `dry_run` or secrets unset); added portable reference blueprints (`infra/reference-coolify/`, explicitly **Reference Pattern Only — No Live VPS Connected**); added reproducible `YOLO11n` export manifest (`infra/ml-export/`, honest `PENDING_EXPORT` weights + real `weights/manifest.json` SHA-256 + `AGPL-3.0` `CLOSED_TESTING_ONLY` hold); wired real `FEATURE_CLOUD_SYNC_ENABLED` kill switch (`src/domain/contracts/launchRing.ts`, `src/config/launchRing.ts`, `src/providers/ConvexClerkProvider.tsx`) and expand-only SQLite compatibility test (`tests/sqliteWal.integration.test.ts`); added `docs/deployment/rollback-drill-log.md` and Five-Pillar release summary `docs/deployment/release-summaries/v0.9.0-rc1.md`; registered `!docs/deployment/` in `.gitignore`.
- **Outcome / Next Step**: Local validation & `npm run test:all` verified; live staging rehearsals remain `Pending Live Staging Execution` and public Google Play GA remains blocked pending `AGPL-3.0` clearance and Gate 5 closure.
- **Related**: `docs/deployment/stage-09-deploy.example.yml`, `docs/deployment/rollback-drill-log.md`, `docs/deployment/release-summaries/v0.9.0-rc1.md`, `infra/reference-coolify/`, `infra/ml-export/`

### 2026-12-29 — Drift Remediation (`ADR-004`, NetInfo, Launch-Ring Gating, `EP-05` CSV, EXIF Strip, `eas.json` & Play Icons)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Remediated all repository-actionable divergences from `docs/egm/2026-12-29_DRIFT_REPORT.md` and recorded amendments in `ADR-004` without rewriting historical `ADR-001`–`003`: installed `@react-native-community/netinfo@12.1.5` with pure fail-closed `mapNetInfoStateToConnectionQuality()` (`BLK-01` closed); removed deprecated `syncOfflineBatch` from `convex/sync.ts`; removed optional `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` hook from `app.config.ts`; added fail-closed `EXPO_PUBLIC_LAUNCH_RING=phase1` gating (`src/domain/contracts/launchRing.ts`, `src/config/launchRing.ts`) across `app/shop.tsx`, `app/(tabs)/community.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/marketplace.tsx`, `app/(tabs)/index.tsx`, and `app/sensor-settings.tsx` (`BLK-08` closed); added `EP-05` Harvest Lot CSV Export (`src/domain/contracts/harvestCsv.ts`, RFC 4180 + OWASP formula-injection escaping); added client-side JPEG `APP1`/`APP13`/`COM` EXIF/GPS stripping (`src/domain/privacy/exifStripper.ts`, `src/services/photoUploadSanitizer.ts`) wired into both Convex upload paths; added `eas.json` + `1024x1024` `assets/images/icon.png` and `adaptive-icon.png` wired into `app.json`; updated `docs/epic/README.md`, `12-dfd-level-0-and-1.mmd`, `openapi.yaml` (external ref), `walnut-ml-datasets.odcs.yaml`, `docs/security/`, `docs/testing/`, and refreshed `docs/egm/2026-12-29_DRIFT_REPORT.md`. Ran safe `npm audit fix` to patch newly published `node-forge <=1.4.6` (`npm audit --omit=dev` = `7`: `0` critical, `3` high, `4` moderate Expo SDK 57 upstream pins).
- **Outcome / Next Step**: `npm run test:all` (`46/46` across `10` suites `5/5`, both typechecks, `4/4` Python, `0` arch violations) and fresh baseline StrykerJS (`89.12%`, `moisture.ts` `88.52%`, `yieldMath.ts` `92.00%`) pass. Gate 5 stays `HOLD` strictly for external/hardware/human gates (`BLK-02` EAS cloud run, `BLK-03` `.tflite`/`AGPL-3.0`, `BLK-05` device Maestro/SBTM, `BLK-06` Gate 3 human sessions, and DPO legal sign-off).
- **Related**: `docs/adrs/ADR-004-mobile-repo-split-launch-ring-gating-and-drift-reconciliation.md`, `docs/egm/2026-12-29_DRIFT_REPORT.md`, `docs/testing/gate-05-quality-readiness-signoff.md`, `eas.json`, `app.json`, `app.config.ts`

### 2026-12-29 — EGM Drift Report (`docs/egm/`) & Housekeeping Move (`docs/{test,security}-results/`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Created Git-tracked `docs/egm/` with `README.md` and `2026-12-29_DRIFT_REPORT.md` capturing verified design-vs-code divergences across `ADR-001`–`003`, `docs/epic/README.md`, `12-dfd-level-0-and-1.mmd`, OpenAPI/AsyncAPI/ODCS contracts, `design-tokens.json`, `dpia-walnutiq.md`, and `gate-05-quality-readiness-signoff.md`. Moved root `test-results/` and `security-results/` into `docs/test-results/` and `docs/security-results/`, tracking only `.gitkeep` stubs while ignoring generated contents via root-anchored `.gitignore` rules, and updated `scripts/run-all-tests.mjs`, `.maestro/README.md`, `AGENTS.md`, `.agents/rules/`, `docs/testing/`, `docs/security/`, `docs/ai-customizations-guide.md`, and `tests/config/stryker.config.mjs`.
- **Outcome / Next Step**: Stateless Goldfish `/egm-review` awaits user selection of a single `TargetFile` path (and optional `GoldfishContext`).
- **Related**: `docs/egm/README.md`, `docs/egm/2026-12-29_DRIFT_REPORT.md`, `docs/test-results/.gitkeep`, `docs/security-results/.gitkeep`, `.gitignore`, `scripts/run-all-tests.mjs`

### 2026-12-29 — Tracked Security Documentation Suite (`docs/security/`, Threat Dragon `v2.2.0`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Created Git-tracked `docs/security/` suite using the `owasp-security` skill convention (`README.md` with CIA Triad, DFD drift & ASVS v5.0.0 `L2` overview; `dpia-walnutiq.md` engineering DPIA draft covering UK GDPR / PECR, Türkiye KVKK `6698` IP-geo consent & `LINDDUN-lite`; `licence-ip-register.md` verified direct/transitive SPDX inventory + Open-Meteo / YOLO commercial terms; `walnutiq-threat-dragon.json` OWASP Threat Dragon `v2.2.0` STRIDE model with `11` grounded threats derived from `12-dfd-level-0-and-1.mmd`). Registered `!docs/security/` in `.gitignore` and governance docs.
- **Outcome / Next Step**: Complete legal/DPO review of `dpia-walnutiq.md`, confirm Open-Meteo / future YOLO commercial licensing, and address the 4 remaining open Threat Dragon items (`TD-01`, `TD-07`, `TD-09`, `TD-11`). Local OWASP ZAP baseline on Expo Metro `dev=true` (`:8081`) recorded `PASS: 57`, `FAIL-NEW: 0`, `WARN-NEW: 11` (all dev-server/header artifacts, intentionally left unchanged for learners).
- **Related**: `docs/security/README.md`, `docs/security/dpia-walnutiq.md`, `docs/security/licence-ip-register.md`, `docs/security/walnutiq-threat-dragon.json`, `.gitignore`

### 2026-12-29 — OWASP 2025/2026 Security Hardening & IP-Geo KVKK / UK GDPR Consent
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Completed read-only `owasp-security` audit (saved locally in gitignored `docs/security-results/`) and implemented all recommended fixes (`OWASP-01`–`05`, `07`–`09`): replaced hardcoded `ADMIN_EMAIL` and `args.email` fallback with env-driven `ADMIN_EMAILS` + strict `identity.emailVerified === true` in `convex/lib/auth.ts` & `convex/users.ts`; removed hardcoded Clerk dev/prod issuers from `convex/auth.config.ts` (now fail-closed env-driven); added `requireSignedIn` / banned-user checks and input/batch caps in `convex/orchardFields.ts`, `convex/sync.ts`, and `convex/shop.ts`; replaced `Math.random()` in `orderRef` with `crypto.randomUUID()`; added `AbortController` timeouts to all 4 `fetch()` calls in `src/services/weatherApiService.ts` and Clerk delete action in `convex/users.ts`; sanitized `Linking.openURL` phone/GPS links in `app/(tabs)/marketplace.tsx`; and added `.github/workflows/ci-quality-and-security.yml`. Added IP-origin geo-aware Turkey KVKK (`6698`) vs. UK GDPR / PECR cookie & privacy consent (`src/domain/privacy/consentPolicy.ts`, `src/services/privacyConsentService.ts`, `src/components/PrivacyConsentModal.tsx`, `app/legal.tsx`, `tests/privacyConsent.test.ts`).
- **Outcome / Next Step**: `npm run test:all` passed (`40s`, `39/39` Node tests `5/5`, `4/4` Python, `0` arch violations). Set `CLERK_JWT_ISSUER_DOMAIN` and `ADMIN_EMAILS` in Convex Dashboard before deploying.
- **Related**: `convex/lib/auth.ts`, `convex/users.ts`, `convex/auth.config.ts`, `src/domain/privacy/consentPolicy.ts`, `src/components/PrivacyConsentModal.tsx`, `app/legal.tsx`, `.github/workflows/ci-quality-and-security.yml`

### 2026-12-27 — Safe `npm audit fix` (`13` -> `7`, `0` Critical) & Pure Mobile-App Cleanup
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Executed non-breaking `npm audit fix` (without `--force`, keeping `expo@57.0.33`, `expo-router@57.0.32`, `expo-linking@57.0.14`), clearing `cross-spawn` (critical), `ws`/`convex`/`viem` (high), `terser` (moderate), and `node-forge` (low). Documented explicit Gate 5 Expo SDK 57 waivers for remaining `minimatch` (build-time CLI only, `4` moderate) and `decode-uri-component` (`3` high deep-link DoS inside `expo-router@57`). Removed stale `web-app` / ML-worker references from `README.md`, `.gitignore`, `AGENTS.md`, `.agents/rules/`, `.agents/skills/walnutiq-yolo-export/SKILL.md`, and `docs/ai-customizations-guide.md` so `WalnutIQ` stays purely the mobile app repo. Note: `viem` is transitive via `@clerk/expo` -> `@clerk/clerk-js`, not from the removed web app.
- **Outcome / Next Step**: `npm run test:all` passed (`22s`, `35/35` Node `5/5`, `4/4` Python, `0` arch violations). Gate 5 stays `HOLD` until `BLK-01`–`BLK-06` close.
- **Related**: `package-lock.json`, `README.md`, `AGENTS.md`, `.gitignore`, `.agents/rules/`, `docs/testing/gate-05-quality-readiness-signoff.md`, `docs/testing/iso-25010-audit.md`

### 2026-12-27 — Stage 7 Open-Source Testing Implementation (`fast-check`, `node:sqlite`, `StrykerJS`, YAML Contracts, Maestro) & `sqlite_meta` Bug Fix
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Implemented the mobile-grounded 7-layer global `test` skill across `WalnutIQ`: installed `fast-check`, `@stryker-mutator/core`, and `yaml`; added `tests/propertyAndBoundary.test.ts` (3-value BVA, `fast-check` properties, Unicode/CRLF fuzzing, non-monotonic clock safety), `tests/sqliteWal.integration.test.ts` (real `node:sqlite` WAL `BEGIN IMMEDIATE`, migration, purge, zero-PII log spy), `tests/contractsValidation.test.ts` (`asyncapi.yaml`, `openapi.yaml`, `walnut-ml-datasets.odcs.yaml`, `weights/manifest.json` safety gate), `tests/test_backend_domain.py` (`unittest` BVA + AST import-boundary check), `scripts/run-determinism-loop.mjs` (`5/5`), `tests/config/stryker.config.mjs` (`89.12%` mutation score), `scripts/run-all-tests.mjs`, and `.maestro/` flows. Real SQLite WAL testing caught and fixed a latent production crash: renamed reserved table name `sqlite_meta` to `walnutiq_meta` in `src/services/sqliteCache.ts`.
- **Outcome / Next Step**: `npm run test:all` passes cleanly (`35/35` Node tests `5/5`, `4/4` Python, `0` arch violations, `89.12%` StrykerJS). Gate 5 remains `HOLD` on `BLK-01`–`BLK-08` (including `13` `npm audit --omit=dev` advisories).
- **Related**: `tests/`, `tests/config/stryker.config.mjs`, `scripts/run-all-tests.mjs`, `.maestro/`, `src/services/sqliteCache.ts`, `docs/testing/`

### 2026-12-27 — Stage 6 Testing & Quality Readiness Suite (`docs/testing/`, Mobile-Only)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Created `docs/testing/` grounded strictly in the `WalnutIQ` Expo mobile + Convex repository (`README.md`, `test-strategy-and-matrix.md` covering 19 ISTQB v4 testing processes, `iso-25010-audit.md` 9-pillar ISO/IEC 25010:2023 audit, `mobile-field-test-charter.md` SBTM charters `CH-01`–`CH-07`, and `gate-05-quality-readiness-signoff.md` with honest `HOLD` status and `BLK-01`–`BLK-08`). Intentionally omitted `web-test-charter.md` in favor of `mobile-field-test-charter.md` because the web portal lives in a separate repository; deduplicated the Gate 5 sign-off entry; registered `!docs/testing/` in `.gitignore` and governance docs.
- **Outcome / Next Step**: Close `P0` blockers (`BLK-01`–`BLK-06`) before flipping Gate 5 from `HOLD` to `APPROVE`, and align the companion book to reference `mobile-field-test-charter.md`.
- **Related**: `docs/testing/README.md`, `docs/testing/test-strategy-and-matrix.md`, `docs/testing/iso-25010-audit.md`, `docs/testing/mobile-field-test-charter.md`, `docs/testing/gate-05-quality-readiness-signoff.md`, `.gitignore`

### 2026-12-24 — ML Worker Relocation to `walnutIQ-Web-app/backend/` & `scripts/.dependency-cruiser.mjs`
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Relocated the Python FastAPI ML worker and Ultralytics YOLO training pipeline (`backend/server.py`, `backend/yolo/`, `backend/Dockerfile`, `backend/docker-compose.yml`, `backend/.dockerignore`, `backend/README.md`) into sibling `../walnutIQ-Web-app/backend/` so scraping, CLIP filtering, labeling, and training live cleanly with the Web Admin & ML Studio. Retained `backend/__init__.py`, `backend/domain/`, and `backend/importlinter.toml` in `WalnutIQ`. Added `WALNUTIQ_WEIGHTS_DIR` -> sibling `../WalnutIQ/weights` -> local `weights` resolution in `server.py` and `export_weights.py`, updated `walnutIQ-Web-app/package.json` (`bg-worker`) and `.gitignore` (datasets/runs/`.pt`/cache), and moved `.dependency-cruiser.mjs` into `scripts/.dependency-cruiser.mjs`.
- **Outcome / Next Step**: `WalnutIQ` stays focused on Expo mobile, Convex, and pure domain/contract checks; run `pnpm run bg-worker` inside `../walnutIQ-Web-app/`.
- **Related**: `scripts/.dependency-cruiser.mjs`, `backend/importlinter.toml`, `backend/domain/contracts.py`, `package.json`, `AGENTS.md`, `.agents/skills/walnutiq-yolo-export/SKILL.md`

### 2026-12-24 — Sibling Web Portal Split, DRY `src/domain/`, DIP Vision Adapter & Fitness Functions
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Separated standalone Vite `web-app/` (`pnpm`) into sibling directory `walnutIQ-Web-app` (eliminating `pnpm-workspace.yaml` / React 18-vs-19 hoisting conflicts); created pure DRY `src/domain/contracts/moisture.ts` (wired into `convex/sync.ts`, `convex/marketplace.ts`, and `app/(tabs)/marketplace.tsx`); split vision into DIP `src/domain/vision/YieldInferencePort.ts` + `yieldMath.ts` + `src/adapters/vision/YieldInferenceAdapter.ts` with thin `yoloService.ts` facade; added `.dependency-cruiser.mjs` (`arch:check` / `arch:graph`), `backend/domain/contracts.py`, `backend/importlinter.toml`, and unit tests (`tests/moistureContract.test.ts`, `tests/yieldInference.test.ts`).
- **Outcome / Next Step**: Re-point Vercel to a standalone Git repo for `walnutIQ-Web-app` before pushing the `web-app/` deletion from `WalnutIQ`.
- **Related**: `.dependency-cruiser.mjs`, `backend/importlinter.toml`, `src/domain/`, `src/adapters/vision/YieldInferenceAdapter.ts`, `src/services/yoloService.ts`, `tests/moistureContract.test.ts`, `tests/yieldInference.test.ts`

### 2026-12-19 — Stage 5 Usability Test Plan & Gate 3 Protocol (`docs/ux/usability-test-plan.md`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Completed WalnutIQ's Stage 5 UX/UI suite with `docs/ux/usability-test-plan.md`: moderated 5-grower outdoor daylight gloved think-aloud field protocol (`G-01`–`G-03`, targets `>= 90%` completion, `< 45s` capture, `SUS >= 75` per Brooke 1996 / Nielsen 2000), 3-wholesaler desktop keyboard-only 5-batch triage benchmark (`< 60s`, `0` focus traps, `:focus-visible` roving-`tabindex`), and explicit synthetic persona boundary (Gemini 4 Neon pre-study `H1`–`H10` dry run only; forbidden as Gate 3 human evidence).
- **Outcome / Next Step**: Recruit real human growers (`G-P1`–`G-P5`) and wholesale testers (`W-P1`–`W-P3`) for Gate 3 sign-off prior to public release.
- **Related**: `docs/ux/usability-test-plan.md`, `docs/ux/README.md`, `docs/ux/design-tokens.json`

### 2026-12-19 — W3C DTCG Design Tokens & Bidirectional Parity Test (`docs/ux/design-tokens.json`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Added `docs/ux/design-tokens.json` mirroring all 78 live runtime color tokens in `src/theme/colors.ts` (`LightColors` & `DarkColors`, 39 each via `$extensions.tsPath`) alongside `typography`, `spacing`, `radius`, `breakpoints`, and `accessibility` invariants (`48px` floor, `56px` gloved target, `0.75` CV amber override threshold), paired with zero-dependency parity suite `tests/designTokens.test.ts` wired into `npm test`.
- **Outcome / Next Step**: Keeps Expo mobile and Web Admin/Portal themes strictly synchronized on every `npm test` run.
- **Related**: `docs/ux/design-tokens.json`, `tests/designTokens.test.ts`, `src/theme/colors.ts`, `package.json`

### 2026-12-19 — Stage 5 UX/UI Blueprints & Five-State Wireframes (`docs/ux/`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Created WalnutIQ's Stage 5 UX/UI specification under `docs/ux/` (`README.md`, `user-journeys.md`, `ia-and-page-anatomy.md`, `persona-device-matrix.md`) plus three Git-tracked five-state `.drawio.svg` wireframes (`01-grower-capture-5states.drawio.svg`, `02-offline-sync-queue.drawio.svg`, `03-wholesaler-batch-portal.drawio.svg`), including the side-by-side `360px` Mobile Grower (`"3 queued locally"`, `68%` amber override stepper, `56dp` buttons, Daylight High-Contrast, 4-item bottom tab bar) vs. `1280px` Desktop Wholesaler/Admin Portal (`<nav>` sidebar, breadcrumbs, full audit columns, `:focus-visible` roving-`tabindex` highlight).
- **Outcome / Next Step**: Registered `!docs/ux/` in `.gitignore`, `AGENTS.md`, `.agents/rules/governance-and-workflow.md`, `docs/epic/README.md`, and `docs/ai-customizations-guide.md`; use these blueprints to guide Stage 6 adaptive polish and `EP-05` Harvest Lot CSV Export.
- **Related**: `docs/ux/README.md`, `docs/ux/wireframes/README.md`, `.gitignore`, `.agents/rules/governance-and-workflow.md`

### 2026-12-18 — Project Personas Registry (`docs/personas/`, `P-01`–`P-07`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Synthesized 7 grounded project personas (`P-01`–`P-07`) across the full 7-archetype coverage spectrum (Core Grower, Dual-Role Producer-Wholesaler, Wholesale Buyer, Gloved Dead-Zone Edge Orchardist, Platform & ML Admin / Solo Tech Lead, Store/Auth/Tile/Dataset/Crawler Ecosystem, and Cross-Tenant/UGC/Phase-1 Fence Adversarial Anti-Persona) in `docs/personas/README.md` and `docs/personas/personas.md`, traced to `docs/epic/`, `docs/adrs/ADR-001`–`003`, and Stage 4 architecture diagrams (`01`, `04`, `11`, `12`).
- **Outcome / Next Step**: Registered `!docs/personas/` in `.gitignore`, `AGENTS.md`, `.agents/rules/governance-and-workflow.md`, `docs/epic/README.md`, and `docs/ai-customizations-guide.md`; optionally run `architecture-diagrams-contracts` to explicitly annotate `P-01`–`P-07` across the Stage 4 diagrams.
- **Related**: `docs/personas/README.md`, `docs/personas/personas.md`, `.gitignore`, `.agents/rules/governance-and-workflow.md`, `docs/ai-customizations-guide.md`

### 2026-12-18 — Architecture Diagrams Suite (C4/UML/ERD/BPMN/DFD) & YAML Contracts
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Migrated legacy `docs/diagram/` into `docs/architecture/diagrams/` (completing the full 13-diagram standalone `.mmd` suite across C4 Levels 1–3, UML Core Six, ERD, BPMN 2.0 swimlanes, DFD Trust Boundaries + CRISP-ML(Q) anonymisation gate, and Epic dependency roadmap) paired with OpenAPI `3.1.0` (`openapi.yaml`), AsyncAPI `3.1.0` (`asyncapi.yaml`), and ODCS `v3.2.0` (`walnut-ml-datasets.odcs.yaml`) contracts under `docs/architecture/contracts/`.
- **Outcome / Next Step**: Registered `!docs/architecture/` in `.gitignore`, `.agents/rules/governance-and-workflow.md`, `AGENTS.md`, and `docs/ai-customizations-guide.md` with strict field-for-field parity across `07-uml-class.mmd`, `10-erd.mmd`, `convex/schema.ts`, `sqliteCache.ts`, and `docs/architecture/contracts/*.yaml`.
- **Related**: `docs/architecture/diagrams/README.md`, `docs/architecture/contracts/README.md`, `.gitignore`, `.agents/rules/governance-and-workflow.md`

### 2026-12-16 — Feasibility Study, ISO 31000 SWOT Risk Register & Delivery Plan Added
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Created `docs/epic/feasibility-study.md` (`FEAS-WALNUTIQ-001`), `docs/epic/swot-risk-register.md` (`RISK-WALNUTIQ-001`), and `docs/epic/delivery-plan.md` (`PLAN-WALNUTIQ-001`), stripped book-specific stage/gate labels, and calibrated all YOLO architectures (`YOLOv8`/`YOLO11`/`YOLO26` `.tflite`), SQLite WAL v4 sequential FIFO sync (`ADR-001`), free offline map tiles (`ADR-002`), and `ADR-003` MoSCoW/WSJF scope gaps to WalnutIQ's live codebase.
- **Outcome / Next Step**: Linked across `docs/epic/README.md`, `concepts-brief.md`, and `docs/ai-customizations-guide.md` to guide `Now` hardening (`@react-native-community/netinfo`, Launch-Ring gating, `eas.json`/icons) and `Next` validation (`EP-05` Harvest Lot CSV Export & `.tflite` field trials).
- **Related**: `docs/epic/feasibility-study.md`, `docs/epic/swot-risk-register.md`, `docs/epic/delivery-plan.md`, `docs/epic/README.md`

### 2026-12-14 — Zero-Overlap Clean Target Architecture Pruning
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Pruned overlapping scaffolding and historical review clutter without altering application behavior: removed `.specify/`, `openspec/`, `.openspec-target`, `speckit-*`, `openspec-*`, and `walnutiq-release-checklist` (retaining only `.agents/skills/walnutiq-yolo-export/` for domain ML workflow and using global `github-deploy-summary` for commit summaries); folded release/PR checks into `.agents/rules/quality-and-security.md`; removed 11 historical local `Goldfish_fix_*` / `Goldfish_marketplace_*` review reports after consolidating key findings (pre-release security fixes, marketplace moderation/RBAC, and scope-creep blockers) into `docs/project-log.md`, `docs/adrs/ADR-002`, `docs/adrs/ADR-003`, and `docs/epic/concepts-brief.md` (no `EGM.md` files existed in the repo).
- **Outcome / Next Step**: Single zero-overlap governance surface centered on `AGENTS.md`, `.agents/rules/`, `.agents/skills/walnutiq-yolo-export/`, `docs/adrs/`, `docs/epic/`, and `docs/project-log.md`.
- **Related**: `AGENTS.md`, `.agents/rules/quality-and-security.md`, `.agents/rules/governance-and-workflow.md`, `docs/ai-customizations-guide.md`, `docs/epic/README.md`, `.gitignore`

### 2026-12-14 — Consolidate Portfolio MoSCoW (`<= 60%` Must), WSJF Now–Next–Later & PESTEL Invariants (`ADR-003`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Consolidated standalone draft boundaries (`pestel-moscow-boundaries.md`, `roadmap-now-next-later.md`) into `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`, updated `docs/adrs/` frontmatter/template, updated all 8 Epics and 16 User Stories under `docs/epic/` with `moscow`, `roadmap_horizon`, and `required_adrs`, removed the two temporary draft files, and flagged existing scope creep (`app/shop.tsx`, multi-currency B2B negotiation threads, open `community.tsx`, Tuya/weather telemetry, early CV) against `ADR-003`.
- **Outcome / Next Step**: Enforce `ADR-003` guardrails (`55%` Must / `25%` Should / `20%` Could / `Won't Have` Fence) and reconcile/feature-gate flagged Phase 1 scope creep prior to public release.
- **Related**: `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`, `docs/epic/README.md`, `docs/epic/concepts-brief.md`

### 2026-12-14 — Spec Kit (`.specify/`) & OpenSpec (`openspec/`) Repository Initialization
- **Type**: Request
- **Status**: Implemented
- **Summary**: Completed `check project` via `bootstrap-project-agents`: initialized OpenSpec (`openspec/config.yaml` + 6 `openspec-*` Antigravity skills) and GitHub Spec Kit (`.specify/` templates, PowerShell scripts, constitution, and 9 `speckit-*` Antigravity skills) while keeping existing `AGENTS.md`, `.agents/rules/`, and project skills untouched. Updated global `bootstrap-project-agents/SKILL.md` with verified Spec Kit `--integration agy` CLI syntax.
- **Outcome / Next Step**: Spec-driven workflows (`/openspec-propose`, `/speckit-specify`, `/speckit-constitution`) are ready in this repository.
- **Related**: `.specify/`, `openspec/config.yaml`, `.agents/skills/`

### 2026-12-11 — AI-Ready Project Bootstrap (`AGENTS.md`, `.agents/`, `docs/adrs/`, `docs/project-log.md`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Bootstrapped golden-path engineering guide (`AGENTS.md`), modular rules (`architecture-and-conventions.md`, `quality-and-security.md`, `governance-and-workflow.md`, `lessons-learned.md`), release/YOLO skills (`.agents/skills/`), formal ADR index/templates (`docs/adrs/`), and `docs/project-log.md`; enforced `ADMIN_WORKER_TOKEN` + explicit CORS allowlist in `backend/server.py`, required typed `convex/_generated/api` over `anyApi` for new/updated calls, and tracked `docs/project-log.md` + `docs/ai-customizations-guide.md` in `.gitignore` exceptions alongside `docs/adrs/` and `docs/epic/`.
- **Outcome / Next Step**: Follow `.agents/rules/` and read `docs/adrs/README.md` before modifying protected offline-sync, map, shop, ML worker, or YOLO modules.
- **Related**: `AGENTS.md`, `.agents/rules/`, `.agents/skills/`, `docs/adrs/README.md`, `docs/ai-customizations-guide.md`, `backend/server.py`, `.gitignore`

### 2026-12-11 — Free Maps, Offline Field Map Packs, Server-Priced `shopOrders`, Live Camera & Selective `docs/` Tracking (`ADR-002`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Removed `googleMapsApiKey` exposure and `google_hybrid` option across mobile, Convex, and Web Admin; added grower-permissioned offline free tile pack downloads (`<= 18` tiles/field in SQLite v4 `offline_map_packs`); added authoritative `createOrder`/`listMyOrders` mutations + inquiry/Stripe-ready checkout in `app/shop.tsx` + Stripe env templates; wired `expo-camera` `CameraView` + `metro.config.js` + fail-hard `export_weights.py`; added `thread_message` moderation; updated `.gitignore` to track only `docs/adrs/` and `docs/epic/`.
- **Outcome / Next Step**: Documented as `Accepted` architectural baseline in `ADR-002`.
- **Related**: `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `convex/careBroadcasts.ts`, `convex/shop.ts`, `src/services/offlineMapCacheService.ts`, `app/(tabs)/scanner.tsx`, `app/shop.tsx`, `.gitignore`

### 2026-12-11 — As-Built `docs/epic/` Specification & EGM 7-Lens Brainstorm Stress-Test
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Reverse-mapped WalnutIQ's 7 active v1 domains (`EPIC-01`–`EPIC-07`), locked Phase 2 deferrals in `EPIC-08`, wrote 16 user stories, and executed a 5-reviewer EGM Goldfish brainstorm stress-test to surface v1 release blockers and mitigations.
- **Outcome / Next Step**: Scope-Creep Change Control Protocol active in `docs/epic/README.md`.
- **Related**: `docs/epic/README.md`, `docs/epic/concepts-brief.md`

### 2026-12-11 — Single-Grower Offline Harvest & Sequential FIFO Sync (`ADR-001`)
- **Type**: Decision
- **Status**: Implemented
- **Summary**: Locked strict one-grower-per-field ownership (`OWNERSHIP_REJECTED`), sequential 1-by-1 FIFO sync gated on `wifi`/`4g`/`5g`, SQLite WAL v3 queue with collision-resistant IDs and `NEEDS_REVIEW` isolation, 14-day post-sync local auto-purge, and 6 adversarial conflict tests.
- **Outcome / Next Step**: Verified via `npm test` (`tests/offlineSync.adr001.test.ts`).
- **Related**: `docs/adrs/ADR-001-offline-harvest-batch-sync.md`, `convex/sync.ts`, `convex/orchardFields.ts`, `src/services/sqliteCache.ts`, `tests/offlineSync.adr001.test.ts`

---

## References & Referrals

### 2026-12-11 — Public Companion Marketing & SEO/AEO/GEO/IndexNow Checklist
- **Type**: Reference
- **Status**: Reference
- **Summary**: `web-app/` (`walnut.pinarlik.com`) stays intentionally `noindex, nofollow` as an internal Admin & ML Studio. Public product landing pages, `MobileApplication` JSON-LD schemas, `llms*.txt`, `sitemap.xml`, and IndexNow submissions for WalnutIQ live in the companion public marketing site (`https://pinarlik.com/walnutIQ`), paired with Google Play Store ASO metadata.
- **Outcome / Next Step**: Keep Google Play copy, Privacy/Deletion URLs, and companion marketing site screenshots aligned prior to launch.
- **Related**: `web-app/index.html`, `web-app/public/robots.txt`, `docs/02-GOOGLE-PLAY-STORE-LISTING-AND-REQUIREMENTS.md`
