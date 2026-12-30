# Runbook 02: Rollback & Last-Known-Good Recovery

**Severity:** `SEV-1 / SEV-2` | **Owner:** Engineering Maintainer | **Last Verified:** Local unit tests `2026-12-30`; live staging drills `Pending Execution` ([rollback-drill-log.md](../../deployment/rollback-drill-log.md))

## 1. Symptoms / When to Use
- Sync outage, auth loop, corrupted release build, or any back-out trigger listed in [cutover-plan.md](../cutover-plan.md).

## 2. Prerequisites & Safety
- Access: Convex Dashboard, EAS / Expo account, Google Play Console (Closed Testing), Vercel (companion `walnutIQ-Web-app` repo only).
- **Never** print or commit secret values.

## 3. Reversion Procedures

### (a) Cloud Sync Kill Switch (`FEATURE_CLOUD_SYNC_ENABLED=false`)
1. Set `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED=false` (mobile build/OTA env) or `FEATURE_CLOUD_SYNC_ENABLED=false` (server/CLI fallback).
2. Confirm `syncPendingToConvex` returns `{ syncedCount: 0 }` and displays the pause message while keeping all local SQLite records safely queued (`PENDING_UPLOAD`).
3. When incident clears, restore `true` and let `wifi`/`4g`/`5g` resume sequential FIFO upload.

### (b) Companion Web Portal Staged Rollback (`walnutIQ-Web-app` repo)
1. Deploy unpromoted build: `vercel --prod --skip-domain`
2. Run read-only preview smoke check on returned URL.
3. Promote only if green: `vercel promote <preview-deployment-url>`
4. Roll back on regression: `vercel rollback` or `vercel promote <prior-verified-deployment-id>`

### (c) Expand-Only Schema Safety
- Never drop or rename active columns in `convex/schema.ts` or SQLite `offline_cache` while offline pilot handsets hold queued rows. Additive columns must remain nullable or carry defaults (`tests/sqliteWal.integration.test.ts`).

### (d) Google Play Console Halt Rule (`CLOSED_TESTING_ONLY`)
1. In Google Play Console -> **Closed Testing** -> Halt rollout immediately.
2. **Important:** Halting rollout stops **new** installs/updates only — existing testers on a faulty build require shipping a **new hotfix AAB with a higher `android.versionCode`** in `app.json`.

## 4. Verification & KCS v6 Update
- Re-run [01-health-and-smoke-checks.md](./01-health-and-smoke-checks.md) after recovery.
- Record timestamp, commit SHA, and duration in [docs/deployment/rollback-drill-log.md](../../deployment/rollback-drill-log.md) and `docs/project-log.md`.
- **KCS v6 trigger:** Open a PR documenting any unexpected rollback friction.
