---
id: ADR-005
title: Immediate Post-ACK Local SQLite Deletion, 5-Day Unsynced Warning & Cloud-Only CSV Export
status: Accepted
date: 2026-12-30
applies_to:
  - convex/sync.ts
  - src/services/offlineSyncService.ts
  - src/services/sqliteCache.ts
  - src/domain/contracts/harvestCsv.ts
  - src/components/StaleOfflineDataWarningModal.tsx
  - src/providers/ConvexClerkProvider.tsx
  - app/_layout.tsx
  - app/sensor-settings.tsx
epics:
  - EP-03
  - EP-04
  - EP-05
  - EPIC-04
moscow_tier: Must / Should / Could
roadmap_horizon: Now / Next
pestel_invariants:
  - Technological: Unlimited local SQLite storage (bounded by device disk, surfacing SQLITE_FULL) with deterministic FIFO sync (createdAtMs ASC, rowid ASC)
  - Operational: Zero mixing of local and cloud rows during harvest CSV exports; proactive 5-day device-loss warning modal
supersedes: null
---

# ADR-005: Immediate Post-ACK Local SQLite Deletion, 5-Day Unsynced Warning & Cloud-Only CSV Export

- **Status**: Accepted
- **Date**: 2026-12-30
- **Amends**: `ADR-001` Decision 6 (replaces 14-day post-sync local retention with immediate atomic deletion upon server `SYNCED` approval, without altering immutable `ADR-001` history).

## Context
Growers working in dead zones require unlimited local SQLite storage (bounded only by handset storage) and strict FIFO ordering, while avoiding device-loss risk from data lingering unsynced locally and avoiding inconsistent mixed local+cloud exports.

## Decisions
1. **Unlimited Local SQLite Storage & Deterministic FIFO Order**:
   - Native `offline_cache` applies no artificial row or MB cap (`SQLITE_FULL` is surfaced cleanly via `getLastSqliteWriteError()`).
   - Both `loadOfflineCacheFromSqlite()` and `getNextPendingRecordInSqlite()` sort strictly by `createdAtMs ASC, rowid ASC` so earliest entries always display and sync first.
2. **Immediate Deletion Only After Server Approval**:
   - `runSequentialSyncQueue()` verifies `ack.syncStatus === 'SYNCED'` before invoking `deleteSyncedRecordInSqlite(ack.localRecordId)` atomically inside `withTransactionSync`.
   - Failed, paused, offline, auth-expired, or `NEEDS_REVIEW` records are **never** deleted locally.
   - Leftover pre-ADR-005 `SYNCED` rows are cleaned by `purgeLegacySyncedInSqlite()` without touching unsynced rows.
3. **5-Day Unsynced Local Data Warning Pop-Up**:
   - Pure `evaluateStaleUnsyncedWarning(records, nowMs)` flags any unsynced record (`PENDING_UPLOAD`, `IN_FLIGHT`, `NEEDS_REVIEW`) where `nowMs - createdAtMs >= FIVE_DAYS_MS` (`5 days`).
   - `StaleOfflineDataWarningModal` (mounted globally in `app/_layout.tsx`) displays: *"Your data is still on your local device and has not been synced with the cloud data and is in danger of being lost."*
   - Triggers both on app launch/foreground AND immediately after any unsuccessful/paused sync when `>= 5`-day-old unsynced data remains in local SQLite.
4. **Cloud-Only Authoritative `EP-05` Harvest Lot CSV Export**:
   - `convex/sync.ts` exposes authenticated `listMyHarvestBatches` sorted ascending by `capturedAtMs`.
   - `app/sensor-settings.tsx` refuses to mix local and cloud rows: if unsynced local records exist, it attempts to upload them first and blocks export until `0` unsynced local records remain, then exports strictly from `cloudHarvestBatches` via `buildCloudHarvestLotsCsv()`.

## Agent Guardrails (Non-Negotiable)
- **MUST**: Never delete a local SQLite queue row until individual server ACK confirms `syncStatus === 'SYNCED'`.
- **MUST**: Preserve `ORDER BY createdAtMs ASC, rowid ASC` in FIFO queue selection and local log loading.
- **MUST**: Trigger `StaleOfflineDataWarningModal` on both launch/foreground and post-unsuccessful-sync whenever any unsynced entry is `>= 5` days old.
- **MUST NOT**: Mix unsynced local SQLite rows into the authoritative `EP-05` cloud CSV export.

## Verification
- `tests/offlineSync.adr001.test.ts` (immediate post-ACK delete + 3-value BVA on 5-day warning)
- `tests/sqliteWal.integration.test.ts` (`ORDER BY createdAtMs ASC, rowid ASC` tie-breaking + transactional delete)
- `tests/launchRingAndCsv.test.ts` (`buildCloudHarvestLotsCsv`)
- `npm run test:all`
