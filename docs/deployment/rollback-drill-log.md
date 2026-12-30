# Stage 9 Staged Promotion & Rollback Drill Log (`WalnutIQ`)

> **Release Track Policy**: **`CLOSED_TESTING_ONLY`** (`AGPL-3.0` hold active — public Google Play GA blocked pending `BLK-03` commercial-license sign-off).  
> **Honesty Status**: Local automated checks are recorded strictly from observed CLI runs. Every live staging/cloud rehearsal below that has not been executed against live infrastructure is marked **`Pending Live Staging Execution`**.

---

## 1. Reversion Drill Matrix

### (a) Cloud Sync Kill Switch (`FEATURE_CLOUD_SYNC_ENABLED=false`)
- **Purpose**: Halt outbound Convex cloud sync immediately during a backend incident while keeping local offline orchard writes safe in SQLite WAL (`ADR-001`).
- **Env Var Names Only**: `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED=false` (mobile runtime) / `FEATURE_CLOUD_SYNC_ENABLED=false` (server/CLI fallback).
- **Wired Code**: [launchRing.ts](../../src/domain/contracts/launchRing.ts), [src/config/launchRing.ts](../../src/config/launchRing.ts), [ConvexClerkProvider.tsx](../../src/providers/ConvexClerkProvider.tsx) (`syncPendingToConvex`).
- **Expected Behavior**: Returns `{ syncedCount: 0 }`, sets user status `"Cloud sync paused by FEATURE_CLOUD_SYNC_ENABLED=false kill switch — records stay safely queued in local SQLite."`, leaves all `PENDING_UPLOAD` rows intact.
- **Re-Enable**: Restore `true` and trigger sync (or await next `wifi`/`4g`/`5g` OS NetInfo event).
- **Local Test Status**: Verified via `tests/launchRingAndCsv.test.ts` (asserts `'false'`, `'0'`, `'OFF'`, `'disabled'` disable sync independently of `'phase1'`/`'full'`).
- **Live Staging Rehearsal**: **`Pending Live Staging Execution`** *(run ID / timestamp: none recorded)*.

### (b) Staged Web Promotion & Rollback *(Companion Web Portal Repo)*
- **Scope Note**: The web admin/portal lives in the separate `walnutIQ-Web-app` repository. This mobile repo does not host live Vercel push deploys.
- **Standard Staged Sequence**:
  1. Deploy unpromoted production build: `vercel --prod --skip-domain`
  2. Run read-only preview smoke check against the returned unique preview URL (HTTP 200, Clerk auth redirect, zero console/CSP errors).
  3. Promote only after green smoke check: `vercel promote <preview-deployment-url>`
  4. **Rollback** if regression appears: `vercel rollback` or `vercel promote <prior-verified-deployment-id>`
- **Prior Verified Deployment ID**: `Not Recorded`
- **Live Staging Rehearsal**: **`Pending Live Staging Execution`** *(run ID / timestamp: none recorded)*.

### (c) Expand-Only Sync Schema Compatibility Check
- **Purpose**: Confirm additive schema changes never break older offline SQLite clients queued in rural dead zones prior to app updates (`ADR-001` / `ADR-004`).
- **Rule**: Additive columns MUST be nullable or carry explicit `DEFAULT` values (never drop or rename live columns in the same release window as active offline clients).
- **Local Test Status**: Verified via `tests/sqliteWal.integration.test.ts` (`expand-only schema compatibility lets legacy minimal-column writers and v4 writers coexist` — legacy 6-column `INSERT` writes cleanly alongside expanded `v4` + nullable `syncSchemaTag` rows).
- **Live Convex Staging Rehearsal**: **`Pending Live Staging Execution`** *(run ID / timestamp: none recorded)*.

---

## 2. Google Play Console Track & Halt Rule

- **Permitted Tracks**: **Internal Testing** and **Closed Testing** ONLY (`CLOSED_TESTING_ONLY`).
- **Blocked Track**: **Public Production / General Availability (GA)** is **BLOCKED** pending:
  1. `AGPL-3.0` commercial license / detector-swap sign-off (`infra/ml-export/README.md`, `BLK-03`).
  2. Gate 5 closure (`docs/testing/gate-05-quality-readiness-signoff.md` — `BLK-02`, `BLK-03`, `BLK-05`, `BLK-06`).
  3. Legal / DPO sign-off on `docs/security/dpia-walnutiq.md`.
- **Halt Behavior Rule**: Halting a Google Play rollout **stops new installs and updates only**. Google Play cannot downgrade devices that already installed a faulty build — existing testers require publishing a **new hotfix AAB with a strictly higher `android.versionCode`** in `app.json`.

---

## 3. Drill Execution Log

| Drill | Environment | Operator | Date (UTC) | Observed Result | Status |
| :--- | :--- | :--- | :---: | :--- | :---: |
| (a) `FEATURE_CLOUD_SYNC_ENABLED=false` | Local unit test | Automated | `2026-12-30` | Unit assertions passed | Local Verified |
| (a) `FEATURE_CLOUD_SYNC_ENABLED=false` | Live Staging | `_______________` | `____-__-__` | — | **`Pending Live Staging Execution`** |
| (b) `vercel --prod --skip-domain` -> `promote` -> rollback | Live Staging (`walnutIQ-Web-app`) | `_______________` | `____-__-__` | — | **`Pending Live Staging Execution`** |
| (c) Expand-only SQLite sync schema compatibility | Local `node:sqlite` WAL | Automated | `2026-12-30` | Legacy 6-col + expanded v4 coexist | Local Verified |
| (c) Expand-only Convex staging compatibility | Live Convex Staging | `_______________` | `____-__-__` | — | **`Pending Live Staging Execution`** |
