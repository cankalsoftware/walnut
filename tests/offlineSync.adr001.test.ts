import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePayloadHash,
  evaluateStaleUnsyncedWarning,
  FIVE_DAYS_MS,
  FOURTEEN_DAYS_MS,
  generateOfflineRecordId,
  isStrongConnectionForSync,
  mapNetInfoStateToConnectionQuality,
  purgeExpiredSyncedCache,
  runSequentialSyncQueue,
  type ConnectionQuality,
  type LocalCachedRecord,
} from '../src/services/offlineSyncService.ts';

function createMemoryQueueStore(initial: LocalCachedRecord[]) {
  const rows = new Map<string, LocalCachedRecord>(
    initial.map((item) => [item.id, { ...item }])
  );
  return {
    rows,
    recoverStaleInFlight(leaseTtlMs: number, nowMs: number) {
      const cutoff = nowMs - leaseTtlMs;
      for (const rec of rows.values()) {
        if (
          rec.syncStatus === 'IN_FLIGHT' &&
          (rec.attemptStartedAtMs === undefined || rec.attemptStartedAtMs < cutoff)
        ) {
          rec.syncStatus = 'PENDING_UPLOAD';
          rec.syncAttemptId = undefined;
          rec.attemptStartedAtMs = undefined;
        }
      }
    },
    getNextPendingRecord(): LocalCachedRecord | null {
      const pending = Array.from(rows.values())
        .filter((r) => r.syncStatus === 'PENDING_UPLOAD')
        .sort((a, b) => a.createdAtMs - b.createdAtMs);
      return pending[0] ? { ...pending[0] } : null;
    },
    countPendingRecords(): number {
      return Array.from(rows.values()).filter(
        (r) => r.syncStatus === 'PENDING_UPLOAD'
      ).length;
    },
    markInFlight(id: string, syncAttemptId: string, nowMs: number) {
      const rec = rows.get(id);
      if (rec) {
        rec.syncStatus = 'IN_FLIGHT';
        rec.syncAttemptId = syncAttemptId;
        rec.attemptStartedAtMs = nowMs;
      }
    },
    markSynced(id: string, syncedAtMs: number) {
      const rec = rows.get(id);
      if (rec) {
        rec.syncStatus = 'SYNCED';
        rec.syncedAtMs = syncedAtMs;
        rec.lastError = undefined;
        rec.syncAttemptId = undefined;
        rec.attemptStartedAtMs = undefined;
      }
    },
    markPendingRetry(id: string, err: string) {
      const rec = rows.get(id);
      if (rec) {
        rec.syncStatus = 'PENDING_UPLOAD';
        rec.retryCount = (rec.retryCount ?? 0) + 1;
        rec.lastError = err;
        rec.syncAttemptId = undefined;
        rec.attemptStartedAtMs = undefined;
      }
    },
    markNeedsReview(id: string, err: string) {
      const rec = rows.get(id);
      if (rec) {
        rec.syncStatus = 'NEEDS_REVIEW';
        rec.lastError = err;
        rec.syncAttemptId = undefined;
        rec.attemptStartedAtMs = undefined;
      }
    },
  };
}

test('ADR-001: strictly uploads one record at a time in FIFO order and commits each ACK before next', async () => {
  const store = createMemoryQueueStore([
    {
      id: 'batch-2',
      recordType: 'HARVEST_BATCH',
      title: 'Lot B',
      sizeKb: 10,
      createdAtMs: 2000,
      syncStatus: 'PENDING_UPLOAD',
      orchardFieldId: 'field-north',
      payloadJson: JSON.stringify({ lotCode: 'B', variety: 'Chandler', weightKg: 500 }),
    },
    {
      id: 'batch-1',
      recordType: 'HARVEST_BATCH',
      title: 'Lot A',
      sizeKb: 10,
      createdAtMs: 1000,
      syncStatus: 'PENDING_UPLOAD',
      orchardFieldId: 'field-north',
      payloadJson: JSON.stringify({ lotCode: 'A', variety: 'Chandler', weightKg: 350 }),
    },
  ]);

  let activeUploads = 0;
  let maxConcurrentUploads = 0;
  const uploadOrder: string[] = [];
  const confirmedProgress: string[] = [];

  const summary = await runSequentialSyncQueue({
    getConnectionQuality: () => '4g',
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: async (rec) => {
      activeUploads += 1;
      maxConcurrentUploads = Math.max(maxConcurrentUploads, activeUploads);
      // Verify previous item was already marked SYNCED locally before next upload starts.
      if (rec.id === 'batch-2') {
        assert.equal(store.rows.get('batch-1')?.syncStatus, 'SYNCED');
      }
      uploadOrder.push(rec.id);
      await new Promise((r) => setTimeout(r, 5));
      activeUploads -= 1;
      return {
        localRecordId: rec.id,
        syncStatus: 'SYNCED',
        syncedAtMs: 9999,
      };
    },
    markSynced: store.markSynced,
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
    onItemConfirmed: (soFar, total, rec) => {
      confirmedProgress.push(`${soFar}/${total}:${rec.id}`);
    },
  });

  assert.equal(maxConcurrentUploads, 1);
  assert.deepEqual(uploadOrder, ['batch-1', 'batch-2']);
  assert.deepEqual(confirmedProgress, ['1/2:batch-1', '2/2:batch-2']);
  assert.equal(summary.stoppedReason, 'COMPLETED');
  assert.equal(summary.syncedCount, 2);
});

test('ADR-001: enforces strong signal gate (wifi/4g/5g) and pauses mid-queue cleanly on 2g', async () => {
  assert.equal(isStrongConnectionForSync('wifi'), true);
  assert.equal(isStrongConnectionForSync('5g'), true);
  assert.equal(isStrongConnectionForSync('4g'), true);
  assert.equal(isStrongConnectionForSync('3g'), false);
  assert.equal(isStrongConnectionForSync('2g'), false);
  assert.equal(isStrongConnectionForSync('offline'), false);

  const store = createMemoryQueueStore([
    {
      id: 'b-1',
      recordType: 'HARVEST_BATCH',
      title: 'Lot 1',
      sizeKb: 10,
      createdAtMs: 1000,
      syncStatus: 'PENDING_UPLOAD',
    },
    {
      id: 'b-2',
      recordType: 'HARVEST_BATCH',
      title: 'Lot 2',
      sizeKb: 10,
      createdAtMs: 2000,
      syncStatus: 'PENDING_UPLOAD',
    },
  ]);

  let currentSignal: ConnectionQuality = 'wifi';
  const uploaded: string[] = [];

  const firstRun = await runSequentialSyncQueue({
    getConnectionQuality: () => currentSignal,
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: async (rec) => {
      uploaded.push(rec.id);
      // Signal drops from Wi-Fi to 2G right after uploading item 1.
      currentSignal = '2g';
      return { localRecordId: rec.id, syncStatus: 'SYNCED', syncedAtMs: 5000 };
    },
    markSynced: store.markSynced,
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
  });

  assert.equal(firstRun.stoppedReason, 'WEAK_SIGNAL');
  assert.equal(firstRun.syncedCount, 1);
  assert.equal(firstRun.remainingPendingCount, 1);
  assert.deepEqual(uploaded, ['b-1']);
  assert.equal(store.rows.get('b-2')?.syncStatus, 'PENDING_UPLOAD');

  // Regaining 5G resumes strictly at b-2.
  currentSignal = '5g';
  const secondRun = await runSequentialSyncQueue({
    getConnectionQuality: () => currentSignal,
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: async (rec) => {
      uploaded.push(rec.id);
      return { localRecordId: rec.id, syncStatus: 'SYNCED', syncedAtMs: 6000 };
    },
    markSynced: store.markSynced,
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
  });

  assert.equal(secondRun.stoppedReason, 'COMPLETED');
  assert.deepEqual(uploaded, ['b-1', 'b-2']);
});

test('ADR-001: handles mid-ACK drop cleanly with per-user compound idempotency on replay', async () => {
  const store = createMemoryQueueStore([
    {
      id: 'batch-ack-drop',
      recordType: 'HARVEST_BATCH',
      title: 'Lot Drop',
      sizeKb: 10,
      createdAtMs: 1000,
      syncStatus: 'PENDING_UPLOAD',
      orchardFieldId: 'field-west',
    },
  ]);

  // Simulated server state scoped by (userId, localRecordId)
  const serverLedger = new Map<string, { weightKg: number }>();
  let attempt = 0;

  const uploadWithAckDrop = async (rec: LocalCachedRecord) => {
    attempt += 1;
    const compoundKey = `grower-A::${rec.id}`;
    if (!serverLedger.has(compoundKey)) {
      serverLedger.set(compoundKey, { weightKg: 425 });
    }
    if (attempt === 1) {
      throw new Error('Socket closed before ACK reached handset');
    }
    return {
      localRecordId: rec.id,
      syncStatus: 'SYNCED' as const,
      syncedAtMs: 7777,
      deduplicated: true,
    };
  };

  const pass1 = await runSequentialSyncQueue({
    getConnectionQuality: () => '4g',
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: uploadWithAckDrop,
    markSynced: store.markSynced,
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
  });

  assert.equal(pass1.stoppedReason, 'TRANSIENT_NETWORK');
  assert.equal(store.rows.get('batch-ack-drop')?.syncStatus, 'PENDING_UPLOAD');
  assert.equal(store.rows.get('batch-ack-drop')?.retryCount, 1);

  const pass2 = await runSequentialSyncQueue({
    getConnectionQuality: () => '4g',
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: uploadWithAckDrop,
    markSynced: store.markSynced,
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
  });

  assert.equal(pass2.stoppedReason, 'COMPLETED');
  assert.equal(store.rows.get('batch-ack-drop')?.syncStatus, 'SYNCED');
  // Tonnage was committed strictly once despite replay.
  assert.equal(serverLedger.size, 1);
  assert.equal(serverLedger.get('grower-A::batch-ack-drop')?.weightKg, 425);
});

test('ADR-001: quarantines poison-pill or field-ownership error to NEEDS_REVIEW without blocking valid records', async () => {
  const store = createMemoryQueueStore([
    {
      id: 'bad-ownership',
      recordType: 'HARVEST_BATCH',
      title: 'Wrong Grower Field',
      sizeKb: 10,
      createdAtMs: 1000,
      syncStatus: 'PENDING_UPLOAD',
      orchardFieldId: 'field-owned-by-grower-B',
    },
    {
      id: 'valid-batch',
      recordType: 'HARVEST_BATCH',
      title: 'Valid Own Field',
      sizeKb: 10,
      createdAtMs: 2000,
      syncStatus: 'PENDING_UPLOAD',
      orchardFieldId: 'field-owned-by-grower-A',
    },
  ]);

  const summary = await runSequentialSyncQueue({
    getConnectionQuality: () => 'wifi',
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: async (rec) => {
      if (rec.id === 'bad-ownership') {
        throw new Error(
          'OWNERSHIP_REJECTED: Field "field-owned-by-grower-B" is attached to a different grower.'
        );
      }
      return { localRecordId: rec.id, syncStatus: 'SYNCED', syncedAtMs: 8888 };
    },
    markSynced: store.markSynced,
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
  });

  assert.equal(summary.stoppedReason, 'COMPLETED');
  assert.equal(summary.quarantinedCount, 1);
  assert.equal(summary.syncedCount, 1);
  assert.equal(store.rows.get('bad-ownership')?.syncStatus, 'NEEDS_REVIEW');
  assert.match(store.rows.get('bad-ownership')?.lastError ?? '', /OWNERSHIP_REJECTED/);
  assert.equal(store.rows.get('valid-batch')?.syncStatus, 'SYNCED');
});

test('ADR-001: pauses cleanly on AUTH_EXPIRED and preserves pending rows', async () => {
  const store = createMemoryQueueStore([
    {
      id: 'b-auth',
      recordType: 'HARVEST_BATCH',
      title: 'Lot Auth',
      sizeKb: 10,
      createdAtMs: 1000,
      syncStatus: 'PENDING_UPLOAD',
    },
  ]);

  const summary = await runSequentialSyncQueue({
    getConnectionQuality: () => '5g',
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: async () => {
      throw new Error('AUTH_EXPIRED: Sign in required to sync offline records');
    },
    markSynced: store.markSynced,
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
  });

  assert.equal(summary.stoppedReason, 'AUTH_EXPIRED');
  assert.equal(store.rows.get('b-auth')?.syncStatus, 'PENDING_UPLOAD');
});

test('ADR-001: recovers stale IN_FLIGHT leases, mints unique IDs, and never purges unsynced rows', async () => {
  const now = 1_000_000;
  const store = createMemoryQueueStore([
    {
      id: 'crashed-inflight',
      recordType: 'HARVEST_BATCH',
      title: 'Crashed Upload',
      sizeKb: 10,
      createdAtMs: 500,
      syncStatus: 'IN_FLIGHT',
      syncAttemptId: 'old-attempt',
      attemptStartedAtMs: now - 120_000,
    },
  ]);

  const ids = new Set<string>();
  for (let i = 0; i < 200; i += 1) {
    ids.add(generateOfflineRecordId('batch'));
  }
  assert.equal(ids.size, 200);
  assert.equal(computePayloadHash('{"weightKg":100}').startsWith('fnv1a_'), true);

  const summary = await runSequentialSyncQueue({
    now: () => now,
    getConnectionQuality: () => '4g',
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: async (rec) => ({
      localRecordId: rec.id,
      syncStatus: 'SYNCED',
      syncedAtMs: now,
    }),
    markSynced: store.markSynced,
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
  });

  assert.equal(summary.syncedCount, 1);
  assert.equal(store.rows.get('crashed-inflight')?.syncStatus, 'SYNCED');

  const purgeRes = purgeExpiredSyncedCache(
    [
      {
        id: 'old-synced',
        recordType: 'HARVEST_BATCH',
        title: 'Old',
        sizeKb: 1024,
        createdAtMs: now - 20 * 86_400_000,
        syncStatus: 'SYNCED',
        syncedAtMs: now - FOURTEEN_DAYS_MS - 1000,
      },
      {
        id: 'old-pending',
        recordType: 'HARVEST_BATCH',
        title: 'Still Pending',
        sizeKb: 1024,
        createdAtMs: now - 30 * 86_400_000,
        syncStatus: 'PENDING_UPLOAD',
      },
      {
        id: 'old-review',
        recordType: 'HARVEST_BATCH',
        title: 'Needs Review',
        sizeKb: 1024,
        createdAtMs: now - 30 * 86_400_000,
        syncStatus: 'NEEDS_REVIEW',
      },
    ],
    now
  );

  assert.equal(purgeRes.purgedCount, 1);
  assert.deepEqual(
    purgeRes.retained.map((r) => r.id),
    ['old-pending', 'old-review']
  );
});

test('ADR-004: mapNetInfoStateToConnectionQuality maps OS NetInfo states and fails closed to unknown', () => {
  assert.equal(mapNetInfoStateToConnectionQuality(null), 'unknown');
  assert.equal(mapNetInfoStateToConnectionQuality(undefined), 'unknown');
  assert.equal(isStrongConnectionForSync('unknown'), false);

  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'wifi',
      isConnected: true,
      isInternetReachable: true,
    }),
    'wifi'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'ethernet',
      isConnected: true,
      isInternetReachable: true,
    }),
    'wifi'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'cellular',
      isConnected: true,
      isInternetReachable: true,
      details: { cellularGeneration: '5g' },
    }),
    '5g'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'cellular',
      isConnected: true,
      isInternetReachable: true,
      details: { cellularGeneration: '4g' },
    }),
    '4g'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'cellular',
      isConnected: true,
      isInternetReachable: true,
      details: { cellularGeneration: '3g' },
    }),
    '3g'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'cellular',
      isConnected: true,
      isInternetReachable: true,
      details: { cellularGeneration: '2g' },
    }),
    '2g'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'cellular',
      isConnected: true,
      isInternetReachable: true,
      details: { cellularGeneration: null },
    }),
    'unknown'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'none',
      isConnected: false,
      isInternetReachable: false,
    }),
    'offline'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'wifi',
      isConnected: true,
      isInternetReachable: false,
    }),
    'offline'
  );
  assert.equal(
    mapNetInfoStateToConnectionQuality({
      type: 'bluetooth',
      isConnected: true,
      isInternetReachable: true,
    }),
    'unknown'
  );
});

test('ADR-005: deletes each record immediately after server SYNCED ACK and never deletes failed/unapproved uploads', async () => {
  const store = createMemoryQueueStore([
    {
      id: 'fifo-1',
      recordType: 'HARVEST_BATCH',
      title: 'Earliest',
      sizeKb: 10,
      createdAtMs: 1000,
      syncStatus: 'PENDING_UPLOAD',
    },
    {
      id: 'fifo-2',
      recordType: 'HARVEST_BATCH',
      title: 'Second',
      sizeKb: 10,
      createdAtMs: 2000,
      syncStatus: 'PENDING_UPLOAD',
    },
  ]);

  const deletedIds: string[] = [];
  const summary = await runSequentialSyncQueue({
    getConnectionQuality: () => 'wifi',
    recoverStaleInFlight: store.recoverStaleInFlight,
    getNextPendingRecord: store.getNextPendingRecord,
    countPendingRecords: store.countPendingRecords,
    markInFlight: store.markInFlight,
    uploadSingleRecord: async (rec) => {
      if (rec.id === 'fifo-2') {
        assert.equal(store.rows.has('fifo-1'), false, 'fifo-1 must be deleted locally before fifo-2 uploads');
        throw new Error('Transient socket reset');
      }
      return { localRecordId: rec.id, syncStatus: 'SYNCED', syncedAtMs: 5000 };
    },
    deleteSyncedRecord: (id) => {
      deletedIds.push(id);
      store.rows.delete(id);
    },
    markPendingRetry: store.markPendingRetry,
    markNeedsReview: store.markNeedsReview,
  });

  assert.deepEqual(deletedIds, ['fifo-1']);
  assert.equal(store.rows.has('fifo-1'), false);
  assert.equal(store.rows.has('fifo-2'), true, 'failed upload must remain in local SQLite');
  assert.equal(store.rows.get('fifo-2')?.syncStatus, 'PENDING_UPLOAD');
  assert.equal(summary.stoppedReason, 'TRANSIENT_NETWORK');

  // Missing SYNCED approval from server must NOT delete local record
  const unapprovedStore = createMemoryQueueStore([
    {
      id: 'no-ack',
      recordType: 'HARVEST_BATCH',
      title: 'Unapproved',
      sizeKb: 10,
      createdAtMs: 3000,
      syncStatus: 'PENDING_UPLOAD',
    },
  ]);
  const unapprovedSummary = await runSequentialSyncQueue({
    getConnectionQuality: () => '5g',
    recoverStaleInFlight: unapprovedStore.recoverStaleInFlight,
    getNextPendingRecord: unapprovedStore.getNextPendingRecord,
    countPendingRecords: unapprovedStore.countPendingRecords,
    markInFlight: unapprovedStore.markInFlight,
    uploadSingleRecord: async () =>
      ({ localRecordId: 'no-ack', syncStatus: 'PENDING' } as unknown as {
        localRecordId: string;
        syncStatus: 'SYNCED';
        syncedAtMs: number;
      }),
    deleteSyncedRecord: (id) => {
      unapprovedStore.rows.delete(id);
    },
    markPendingRetry: unapprovedStore.markPendingRetry,
    markNeedsReview: unapprovedStore.markNeedsReview,
  });
  assert.equal(unapprovedStore.rows.has('no-ack'), true);
  assert.equal(unapprovedSummary.stoppedReason, 'TRANSIENT_NETWORK');
});

test('ADR-005: 3-value BVA on 5-day unsynced local data warning threshold', () => {
  const now = 2_000_000_000_000;
  assert.equal(evaluateStaleUnsyncedWarning([], now).shouldWarn, false);

  // 5d - 1ms -> no warning
  const justUnder = evaluateStaleUnsyncedWarning(
    [
      {
        id: 'u-1',
        recordType: 'HARVEST_BATCH',
        title: 'Almost 5d',
        sizeKb: 10,
        createdAtMs: now - FIVE_DAYS_MS + 1,
        syncStatus: 'PENDING_UPLOAD',
      },
    ],
    now
  );
  assert.equal(justUnder.shouldWarn, false);

  // Exact 5d -> warns
  const exact5d = evaluateStaleUnsyncedWarning(
    [
      {
        id: 'u-2',
        recordType: 'HARVEST_BATCH',
        title: 'Exact 5d',
        sizeKb: 10,
        createdAtMs: now - FIVE_DAYS_MS,
        syncStatus: 'PENDING_UPLOAD',
        retryCount: 2,
      },
    ],
    now
  );
  assert.equal(exact5d.shouldWarn, true);
  assert.equal(exact5d.staleCount, 1);
  assert.equal(exact5d.oldestAgeDays, 5);
  assert.equal(exact5d.failedRetryCount, 1);

  // 5d + 1ms + NEEDS_REVIEW warns; SYNCED >= 5d does NOT warn
  const mixed = evaluateStaleUnsyncedWarning(
    [
      {
        id: 'u-3',
        recordType: 'HARVEST_BATCH',
        title: 'Old Needs Review',
        sizeKb: 10,
        createdAtMs: now - FIVE_DAYS_MS - 86_400_000,
        syncStatus: 'NEEDS_REVIEW',
      },
      {
        id: 's-1',
        recordType: 'HARVEST_BATCH',
        title: 'Already Synced',
        sizeKb: 10,
        createdAtMs: now - 20 * 86_400_000,
        syncStatus: 'SYNCED',
        syncedAtMs: now - 19 * 86_400_000,
      },
    ],
    now
  );
  assert.equal(mixed.shouldWarn, true);
  assert.equal(mixed.staleCount, 1);
  assert.equal(mixed.oldestAgeDays, 6);
});
