# Service-Level Objectives (SLO) Catalog (`WalnutIQ`, Stage 11)

> **Honesty Note:** Live production telemetry has **not** yet been collected for `WalnutIQ`. All numeric targets below are initial engineering planning targets marked **`[ESTIMATE / ASSUMPTION — NOT SIMULATED]`**, and all unmeasured live metrics are marked **`Not Measured Locally`**.

---

## 1. Measurable SLI / SLO Catalog

| ID | Service / Boundary | SLI (Measured Signal) | SLO Target | Window | Current Evidence | Runbook Trigger |
| :-: | :--- | :--- | :---: | :---: | :--- | :--- |
| **SLO-01** | **Mobile Offline Capture (SQLite WAL)** | % of local capture/log writes committed atomically in `offline_cache` (`BEGIN IMMEDIATE`) without `SQLITE_FULL` or unhandled error | `>= 99.9%` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `30d` rolling | Local `node:sqlite` WAL verified (`tests/sqliteWal.integration.test.ts`); device field rate `Not Measured Locally` | [offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) |
| **SLO-02** | **SQLite FIFO Outbox -> Cloud Sync** | % of eligible `PENDING_UPLOAD` records (on `wifi`/`4g`/`5g`, signed in) reaching server `SYNCED` ACK in FIFO order, **and** % of active pilot devices keeping oldest unsynced record `< 5` days (`FIVE_DAYS_MS`) | `>= 99.0%` ACK success; `>= 95%` devices `< 5d` backlog `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `30d` rolling | Unit/FIFO/5-day BVA verified (`tests/offlineSync.adr001.test.ts`, `tests/propertyAndBoundary.test.ts`); live rate `Not Measured Locally` | [offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) |
| **SLO-03** | **Convex API Availability & Latency** | % of authenticated `syncSingleOfflineRecord` / `listMyHarvestBatches` requests returning non-`5xx` within `p95` latency budget | `>= 99.5%` availability; `p95 <= 450 ms` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `30d` rolling | Local `tsc -p convex/tsconfig.json --noEmit` PASS; staging load test / live RUM `Not Measured Locally` | [offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) · [03-dependency-outage-triage.md](../transition/runbooks/03-dependency-outage-triage.md) |
| **SLO-04** | **Clerk Auth & JWKS Verification** | % of Clerk sign-in / JWT validation requests succeeding (and graceful offline SQLite fallback on outage without local data loss) | `>= 99.9%` auth availability; `100%` offline write preservation `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `30d` rolling | Fail-closed `convex/auth.config.ts` & `tests/authValidation.test.ts` PASS; live availability `Not Measured Locally` | [clerk-auth-outage.md](./runbooks/clerk-auth-outage.md) |
| **SLO-05** | **Stripe Webhooks *(Phase 2)*** | % of Stripe webhook events passing signature verification and processed idempotently within `60 s` | `>= 99.95%` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` *(target applies once enabled)* | `30d` rolling | **`N/A — Phase 1 Gated / Not Yet Deployed`** (`app/shop.tsx` uses inquiry orders; no `convex/http.ts` endpoint exists) | [stripe-webhook-mismatch.md](./runbooks/stripe-webhook-mismatch.md) |
| **SLO-06** | **Companion Admin/Wholesaler Portal CWV** *(External `walnutIQ-Web-app` Repo)* | Field `p75` Core Web Vitals: `LCP`, `INP`, `CLS`, and `@axe-core` critical/serious count | `LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1`, `0` critical/serious a11y `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | Per release & `28d` field | `Not Measured Locally` *(hosted in separate `walnutIQ-Web-app` repository)* | [01-health-and-smoke-checks.md](../transition/runbooks/01-health-and-smoke-checks.md) |

---

## 2. Error Budget & Release Freeze Policy

1. **Burn Threshold (Monthly `30d` Error Budget):**
   - If **`SLO-01` (offline durability)** experiences **any** confirmed `ADR-005` row deletion without server `SYNCED` ACK, error budget is immediately exhausted: **freeze releases** and activate [runbooks/offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md).
   - If **`SLO-02`, `SLO-03`, or `SLO-04`** consumes `>= 50%` of its monthly error budget `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`, pause non-urgent feature deployments until root cause is fixed and verified by `npm run test:all` + staging smoke checks.
2. **Closed Testing Guardrail:** While `CLOSED_TESTING_ONLY` is active, any breach of `SLO-01` or repeated `S4` crashes blocks promotion of the next test build until resolved via a version-bumped hotfix AAB ([runbooks/play-console-halt-rollback.md](./runbooks/play-console-halt-rollback.md)).
3. **Model Accuracy Tracking:** `weights/manifest.json` remains `ready: false` (`CALIBRATION` preview); CV precision/recall SLOs activate only after verified off-Colab export and `AGPL-3.0` sign-off ([runbooks/yolo11n-export-fallback.md](./runbooks/yolo11n-export-fallback.md)).
