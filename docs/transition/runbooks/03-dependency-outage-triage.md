# Runbook 03: Dependency Outage & Degraded-Service Triage

**Severity:** `SEV-2` | **Owner:** Engineering Maintainer | **Last Verified:** `Pending Execution` (live outage simulation not yet run)

## 1. Symptoms / When to Use
- Sync queue pausing on `AUTH_EXPIRED` or `TRANSIENT_NETWORK`, `StaleOfflineDataWarningModal` firing across pilot devices, blank map tiles, or slow weather/IP-geo calls.

## 2. Triage by Dependency

### (a) Clerk Auth / JWT Outage (`AUTH_EXPIRED`)
- **Behavior:** `convex/auth.config.ts` fails closed; `runSequentialSyncQueue()` pauses with `stoppedReason: 'AUTH_EXPIRED'`. **Zero local SQLite rows are deleted.**
- **Diagnosis:** Verify `CLERK_JWT_ISSUER_DOMAIN` (or `CLERK_JWT_ISSUER_DOMAINS`) is set in the Convex Dashboard and check Clerk status page.
- **Recovery:** Once Clerk recovers or issuer matches, growers sign in again and sync resumes strictly FIFO from the oldest `PENDING_UPLOAD` row.

### (b) Convex Backend Outage & 5-Day Warning (`ADR-005`)
- **Behavior:** Local SQLite continues accepting offline writes (uncapped until device disk fills, surfacing `SQLITE_FULL`). If an outage persists `>= 5 days`, `StaleOfflineDataWarningModal` warns growers on launch/foreground and post-failed-sync.
- **Mitigation:** Consider activating [02-rollback-and-recovery.md](./02-rollback-and-recovery.md) Reversion (a) (`FEATURE_CLOUD_SYNC_ENABLED=false`) to prevent retry storms until Convex recovers. Remind growers **not** to clear app storage or uninstall while unsynced entries remain.

### (c) Free Map Tiles, IP-Geo (`4000 ms`) & Weather (`7500 ms`)
- **IP-Geo (`api.country.is`, `get.geojs.io`):** Times out at `4000 ms` and falls back cleanly to device locale (`locale_fallback`); zero raw IP stored.
- **Weather (`Open-Meteo` / `MET Norway`):** Gated off in `phase1` (`EXPO_PUBLIC_LAUNCH_RING=phase1`). When `full`, times out at `7500 ms` (`AbortController`).
- **Map Tiles (`src/utils/mapTileProviders.ts`):** Bounded `<= 18` offline tiles/field (`ADR-002`); switch between the 4 free providers if one upstream throttles.

## 3. Escalation & KCS v6 Update
- Log root cause and affected timeframe in `docs/project-log.md`.
- **KCS v6 trigger:** Add recurring outage Q&A to `docs/transition/onboarding/README.md`.
