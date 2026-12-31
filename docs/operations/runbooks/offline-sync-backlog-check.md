# Runbook: Offline Sync Backlog Check & Kill Switch (`WalnutIQ`)

> **Severity:** `SEV-1` *(invariant breach)* / `SEV-2` *(backlog spike)* / `SEV-3` *(rural dead-zone delay)*  
> **Governing ADRs:** [ADR-001](../../adrs/ADR-001-offline-harvest-batch-sync.md) · [ADR-005](../../adrs/ADR-005-immediate-post-ack-sqlite-delete-and-5-day-unsynced-warning.md)  
> **Key Code Anchors:** [sqliteCache.ts](../../../src/services/sqliteCache.ts) · [offlineSyncService.ts](../../../src/services/offlineSyncService.ts) · [launchRing.ts](../../../src/domain/contracts/launchRing.ts) · [convex/sync.ts](../../../convex/sync.ts)

---

## 1. Local Invariants to Verify First
- **FIFO Order:** Local queue drains strictly `ORDER BY createdAtMs ASC, rowid ASC`.
- **Immediate Post-ACK Delete (`ADR-005`):** A row is removed from `offline_cache` **only** after confirmed server `SYNCED` ACK — zero deletion on failed, timed-out, or kill-switched attempts.
- **5-Day Warning:** `UNSYNCED_WARNING_DAYS = 5` (`FIVE_DAYS_MS`) triggers `StaleOfflineDataWarningModal` on launch/foreground and post-failed sync.
- **Cloud-Only `EP-05` CSV Export:** Blocked while any unsynced local row remains.

---

## 2. Step 1 — Run Local Sync & Expand-Only SQLite Checks (Read-Only)
**Windows PowerShell 5.1:**
```powershell
npm test; Write-Host "EXIT=$LASTEXITCODE"
# Targeted check for FIFO, post-ACK deletion, 5-day 3-value BVA, and expand-only compatibility:
node --experimental-strip-types --test tests/offlineSync.adr001.test.ts tests/sqliteWal.integration.test.ts tests/launchRingAndCsv.test.ts; Write-Host "EXIT=$LASTEXITCODE"
```

---

## 3. Step 2 — Inspect SQLite Outbox Queue (Debug / Pulled Backup Only)
> Never extract or commit grower PII or payloads into Git. Inspect **aggregate counts and timestamps only** on an authorized test/debug DB copy:

```sql
-- Aggregate backlog by status & recordType (zero PII)
SELECT syncStatus, recordType, COUNT(*) AS rowCount,
       MIN(createdAtMs) AS oldestMs, MAX(retryCount) AS maxRetries
FROM offline_cache
GROUP BY syncStatus, recordType;

-- FIFO head & >= 5-day stale check (replace <NOW_MS> with current epoch ms)
SELECT id, recordType, syncStatus, createdAtMs, retryCount, lastError
FROM offline_cache
WHERE syncStatus IN ('PENDING_UPLOAD', 'IN_FLIGHT', 'NEEDS_REVIEW')
ORDER BY createdAtMs ASC, rowid ASC
LIMIT 20;

-- Check metadata table (renamed from reserved sqlite_meta to walnutiq_meta)
SELECT key, value FROM walnutiq_meta;
```

---

## 4. Step 3 — Activate Cloud Sync Kill Switch *(Human HITL Action)*
If backend errors, schema mismatch, or `OWNERSHIP_REJECTED` spikes threaten active queues, pause outbound Convex uploads immediately **without losing local SQLite writes**:

1. Set the runtime env flag (**names only — never commit values**):
   - Mobile EAS build / `.env.local`: `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED=false`
   - Server / CLI fallback: `FEATURE_CLOUD_SYNC_ENABLED=false`
2. Expected client behavior (verified in `tests/launchRingAndCsv.test.ts`):
   - `syncPendingToConvex` returns `{ syncedCount: 0 }`.
   - Status reads: `"Cloud sync paused by FEATURE_CLOUD_SYNC_ENABLED=false kill switch — records stay safely queued in local SQLite."`
   - All `PENDING_UPLOAD` rows remain intact in `offline_cache`.
3. **Verify Convex deployment health (read-only):**
   ```powershell
   npx convex env list
   # Confirm CLERK_JWT_ISSUER_DOMAIN is listed (do NOT paste values into tickets/Git)
   ```

---

## 5. Step 4 — Safe Recovery & Re-Enable
- [ ] Resolve root cause in Convex or client sync code and pass `npm run test:all`.
- [ ] Restore `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED=true` / `FEATURE_CLOUD_SYNC_ENABLED=true`.
- [ ] Confirm one single test record drains FIFO to server `SYNCED` ACK and deletes locally **after** ACK only.
- [ ] Re-check `NEEDS_REVIEW` rows manually with grower (never silently discard conflicted field data).
- [ ] Log rehearsal/incident results in [docs/deployment/rollback-drill-log.md](../../deployment/rollback-drill-log.md).
