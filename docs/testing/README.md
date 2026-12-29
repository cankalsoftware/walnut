# Stage 6/7 Testing & Quality Readiness Suite (`WalnutIQ` Mobile)

> **Scope**: **WalnutIQ Mobile App** (`app/`, `src/`, `convex/`, `backend/domain/`, `tests/`, `.maestro/`) — Expo 57 / React Native 0.86 / TypeScript / SQLite WAL / Convex / Clerk.  
> **Out of Scope**: Browser Admin & ML Studio (`web-app/` moved to a separate repository). No Playwright/Lighthouse/k6/Postgres-Testcontainers suites live here.  
> **Last Verified**: 2026-12-29  
> **Gate 5 Status**: **`HOLD` — Blocked on open P0 release gates** (see [gate-05-quality-readiness-signoff.md](./gate-05-quality-readiness-signoff.md)).

---

## 1. Document Index

| Document | Purpose | Key Standards / References | Status |
| :--- | :--- | :--- | :--- |
| [test-strategy-and-matrix.md](./test-strategy-and-matrix.md) | ISTQB v4-aligned test strategy, hand-worked **EP / 3-value BVA / Decision Table / State Transition** tables, all **19 testing processes (`TP-01`–`TP-19`)**, and Smoke/Regression/RC gates | ISTQB CTFL v4.0, `ADR-001`–`003`, `EPIC-01`–`08` | Active Baseline |
| [iso-25010-audit.md](./iso-25010-audit.md) | Read-only **ISO/IEC 25010:2023** 9-pillar audit + **ISO/IEC 25059:2023** AI quality appendix with `file:line` evidence and `P0`/`P1`/`P2` fix map | ISO/IEC 25010:2023, ISO/IEC 25059:2023, OWASP 2025/2026 | Active Baseline (`1 Pass / 8 Partial / 0 Gap`) |
| [mobile-field-test-charter.md](./mobile-field-test-charter.md) | Exploratory Session-Based Test Management (**SBTM**) charters (`CH-01`–`CH-07`) for Android/iOS orchard field testing | SBTM, `ADR-001`, `ADR-002`, `ADR-003` | Protocol Ready — Physical Device Runs Pending |
| [gate-05-quality-readiness-signoff.md](./gate-05-quality-readiness-signoff.md) | Formal **Gate 5 Quality Readiness Sign-Off** record, exact observed evidence, open blockers (`BLK-01`–`BLK-08`), and human sign-off block | Gate 3 (`docs/ux/usability-test-plan.md`), Google Play v1 | **`HOLD`** (Not Signed Off) |

### Paired Project Baselines & Test Harnesses
- Architecture Decision Records: [docs/adrs/README.md](../adrs/README.md) (`ADR-001`, `ADR-002`, `ADR-003`)
- Scope, Epics & MoSCoW Fence: [docs/epic/README.md](../epic/README.md) (`EPIC-01`–`EPIC-08`)
- Stage 5 Usability Protocol (Gate 3): [docs/ux/usability-test-plan.md](../ux/usability-test-plan.md)
- Personas & Adversarial Anti-Persona (`P-07`): [docs/personas/README.md](../personas/README.md)
- Automated Suites: `tests/` (`offlineSync.adr001`, `designTokens`, `moistureContract`, `yieldInference`, `propertyAndBoundary`, `sqliteWal.integration`, `contractsValidation`, `test_backend_domain.py`), `tests/config/stryker.config.mjs`, `scripts/run-determinism-loop.mjs`, `scripts/run-all-tests.mjs`, `.maestro/`

---

## 2. Current Verified Automated Baseline (`2026-12-29`)

| Check | Command | Observed Result |
| :--- | :--- | :--- |
| Consolidated local runner | `npm run test:all` | **Passed** (writes `docs/test-results/latest-results.md`) |
| Unit, property (`fast-check`), SQLite WAL, privacy consent, Launch-Ring/CSV, JPEG EXIF, zero-PII, token & contract tests | `npm test` | **Passed (`46/46` across `10` suites)** |
| `5×` determinism loop | `npm run test:determinism` | **Passed (`5/5` consecutive runs)** |
| Python domain BVA, seeded property & AST import-boundary check | `npm run test:python` | **Passed (`4/4` tests in `0.006s`)** |
| Targeted StrykerJS mutation baseline (`moisture.ts`, `yieldMath.ts`) | `npm run test:mutation` | **`89.12%`** (`131` killed, `16` survived, `0` errors; `moisture.ts`: `88.52%`, `yieldMath.ts`: `92.00%`; `78s`) |
| JS/TS module-boundary fitness functions | `npm run arch:check` | **Passed (`0` violations)** |
| Mobile / shared TypeScript check | `npm run typecheck` | **Passed** (exit `0`) |
| Convex TypeScript check | `npx tsc -p convex/tsconfig.json --noEmit` | **Passed** (exit `0`) |
| Production dependency audit (post-`npm audit fix` & NetInfo) | `npm audit --omit=dev --audit-level=low` | **`7` advisories (`0` critical, `3` high, `4` moderate)** — upstream Expo SDK 57 pins waived in Gate 5 (`netinfo@12.1.5` added `0`; `node-forge <=1.4.6` patched) |
| Python `import-linter` CLI | `lint-imports --config backend/importlinter.toml` | **Not Run** (`import-linter` CLI not installed; AST mirror passes in `test_backend_domain.py`) |
| Maestro mobile E2E flows (`.maestro/`) | `maestro test .maestro/` | **Authored — Pending Device Run** |
| OWASP 2025/2026 security audit (`owasp-security`) | `"Check OWASP"` (`2026-12-29`) | **Completed & Hardened** (`OWASP-01`–`05`, `07`–`09` fixed; report in gitignored `docs/security-results/`) |

> **Key Bug Caught by Real SQLite WAL Tests (`2026-12-27`)**: `tests/sqliteWal.integration.test.ts` (Node 22 built-in `node:sqlite`) caught a real production bug — `src/services/sqliteCache.ts` used the SQLite-reserved table name `sqlite_meta`, which throws `ERR_SQLITE_ERROR: object name reserved for internal use` on real SQLite 3.x engines. Renamed to `walnutiq_meta` across all 5 occurrences.

---

## 3. Book-vs-Project Alignment Delta

This repository is the **single source of truth** — the companion book lineup follows `WalnutIQ`:

| Book Proposed Entry | Repo Action Taken | Reason / Book Update Needed |
| :--- | :--- | :--- |
| `docs/testing/web-test-charter.md` | Replaced with [mobile-field-test-charter.md](./mobile-field-test-charter.md) | `WalnutIQ` is the Expo mobile app only (web portal lives in a separate repo) |
| `docs/testing/gate-05-quality-readiness-signoff.md` *(listed twice)* | One canonical [gate-05-quality-readiness-signoff.md](./gate-05-quality-readiness-signoff.md) | Deduplicate entry; keep honest **`HOLD`** status until `BLK-01`–`BLK-08` close |
| `SL-02`, `ADR-003` SQLite WAL, batch sizes `0/1/2/49/50/51`, `maxRetries = 5`, UUIDv7 | Corrected to **`SL-03`**, **`ADR-001`**, strict **1-by-1 FIFO ACK**, `crypto.randomUUID()`, real `moisture`/`14d`/`60s` boundaries | Matches actual `src/services/offlineSyncService.ts` and `docs/adrs/ADR-001` |
| `Testcontainers (postgres:16)`, `Schemathesis`, `Bruno`, `Playwright`, `Lighthouse`, `Deepchecks`/`Cleanlab`/`FiftyOne` | Marked **`N/A`** in `WalnutIQ` (kept `node:sqlite`, `fast-check`, `StrykerJS`, YAML contract tests, `.maestro/`) | Cloud DB is Convex (not Postgres/REST); web & ML curation live in separate repo |
| `pnpm run arch:check` | Uses **`npm run arch:check`** | Root mobile repo uses `npm` (`pnpm` is only in separate web repo) |
