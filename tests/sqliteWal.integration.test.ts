/**
 * Content: Real SQLite WAL integration tests (Node 22 built-in `node:sqlite`) verifying
 * ADR-001 atomic BEGIN IMMEDIATE persistence, schema v4 migration, FIFO queue execution,
 * 14-day SYNCED-only purge queries, and zero-PII error/log hygiene.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { assertValidOptionalHarvestMoisturePct } from '../src/domain/contracts/moisture.ts';
import {
  FOURTEEN_DAYS_MS,
  classifySyncError,
  runSequentialSyncQueue,
  type LocalCachedRecord,
} from '../src/services/offlineSyncService.ts';

function withTempWalDb(fn: (db: DatabaseSync, dbPath: string) => void | Promise<void>) {
  return async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'walnutiq-sqlite-test-'));
    const dbPath = path.join(dir, 'walnutiq_cache.db');
    const db = new DatabaseSync(dbPath);
    try {
      await fn(db, dbPath);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  };
}

function initV4Schema(db: DatabaseSync): void {
  db.exec(`PRAGMA journal_mode = WAL;`);
  db.exec(`
    CREATE TABLE IF NOT EXISTS offline_cache (
      id TEXT PRIMARY KEY NOT NULL,
      recordType TEXT NOT NULL,
      title TEXT NOT NULL,
      sizeKb INTEGER NOT NULL,
      createdAtMs INTEGER NOT NULL,
      syncStatus TEXT NOT NULL,
      syncedAtMs INTEGER,
      orchardFieldId TEXT,
      payloadJson TEXT,
      payloadHash TEXT,
      retryCount INTEGER NOT NULL DEFAULT 0,
      lastError TEXT,
      syncAttemptId TEXT,
      attemptStartedAtMs INTEGER
    );
    CREATE TABLE IF NOT EXISTS walnutiq_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS marketplace_drafts (
      localDraftId TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      variety TEXT NOT NULL,
      availableKg REAL NOT NULL,
      payloadJson TEXT NOT NULL,
      photoSlotsLocalJson TEXT NOT NULL,
      draftState TEXT NOT NULL,
      updatedAtMs INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS offline_map_packs (
      fieldId TEXT PRIMARY KEY NOT NULL,
      locationName TEXT NOT NULL,
      provider TEXT NOT NULL,
      centerLat REAL NOT NULL,
      centerLng REAL NOT NULL,
      zoomLevelsJson TEXT NOT NULL,
      tilesJson TEXT NOT NULL,
      tileCount INTEGER NOT NULL DEFAULT 0,
      downloadedAtMs INTEGER NOT NULL
    );
    PRAGMA user_version = 4;
  `);
}

test(
  'SQLite WAL: enables WAL mode and guarantees atomic BEGIN IMMEDIATE commit/rollback',
  withTempWalDb((db) => {
    initV4Schema(db);
    const modeRow = db.prepare('PRAGMA journal_mode;').get() as { journal_mode: string };
    assert.equal(modeRow.journal_mode.toLowerCase(), 'wal');

    db.exec('BEGIN IMMEDIATE;');
    db.prepare(
      `INSERT INTO offline_cache (id, recordType, title, sizeKb, createdAtMs, syncStatus)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run('tx-commit', 'HARVEST_BATCH', 'Committed Lot', 12, 1000, 'PENDING_UPLOAD');
    db.exec('COMMIT;');

    db.exec('BEGIN IMMEDIATE;');
    db.prepare(
      `INSERT INTO offline_cache (id, recordType, title, sizeKb, createdAtMs, syncStatus)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run('tx-rollback', 'HARVEST_BATCH', 'Rolled Back Lot', 12, 1001, 'PENDING_UPLOAD');
    db.exec('ROLLBACK;');

    const rows = db.prepare('SELECT id FROM offline_cache ORDER BY createdAtMs ASC').all() as Array<{ id: string }>;
    assert.deepEqual(
      rows.map((r) => r.id),
      ['tx-commit']
    );
  })
);

test(
  'SQLite WAL: drives runSequentialSyncQueue in FIFO order with quarantine & lease recovery',
  withTempWalDb(async (db) => {
    initV4Schema(db);
    const insert = db.prepare(
      `INSERT INTO offline_cache (id, recordType, title, sizeKb, createdAtMs, syncStatus, orchardFieldId, attemptStartedAtMs)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insert.run('b-3', 'HARVEST_BATCH', 'Lot C', 10, 3000, 'PENDING_UPLOAD', 'field-1', null);
    insert.run('b-poison', 'HARVEST_BATCH', 'Foreign Field', 10, 2000, 'PENDING_UPLOAD', 'field-other', null);
    insert.run('b-1-stale', 'YOLO_SCAN', 'Stale In-Flight', 20, 1000, 'IN_FLIGHT', 'field-1', 100);

    const uploadedIds: string[] = [];
    const summary = await runSequentialSyncQueue({
      now: () => 120_000,
      getConnectionQuality: () => 'wifi',
      recoverStaleInFlight: (leaseTtlMs, nowMs) => {
        db.prepare(
          `UPDATE offline_cache
           SET syncStatus = 'PENDING_UPLOAD', syncAttemptId = NULL, attemptStartedAtMs = NULL
           WHERE syncStatus = 'IN_FLIGHT'
             AND (attemptStartedAtMs IS NULL OR attemptStartedAtMs < ?)`
        ).run(nowMs - leaseTtlMs);
      },
      getNextPendingRecord: () => {
        const row = db
          .prepare(
            `SELECT id, recordType, title, sizeKb, createdAtMs, syncStatus, orchardFieldId
             FROM offline_cache
             WHERE syncStatus = 'PENDING_UPLOAD'
             ORDER BY createdAtMs ASC
             LIMIT 1`
          )
          .get() as LocalCachedRecord | undefined;
        return row ? { ...row } : null;
      },
      countPendingRecords: () => {
        const row = db
          .prepare(`SELECT COUNT(*) AS cnt FROM offline_cache WHERE syncStatus = 'PENDING_UPLOAD'`)
          .get() as { cnt: number };
        return row.cnt;
      },
      markInFlight: (id, attemptId, nowMs) => {
        db.prepare(
          `UPDATE offline_cache
           SET syncStatus = 'IN_FLIGHT', syncAttemptId = ?, attemptStartedAtMs = ?
           WHERE id = ?`
        ).run(attemptId, nowMs, id);
      },
      uploadSingleRecord: async (rec) => {
        uploadedIds.push(rec.id);
        if (rec.orchardFieldId === 'field-other') {
          throw new Error('OWNERSHIP_REJECTED: field belongs to another grower');
        }
        return {
          localRecordId: rec.id,
          syncStatus: 'SYNCED',
          syncedAtMs: 120_500,
        };
      },
      markSynced: (id, syncedAtMs) => {
        db.prepare(
          `UPDATE offline_cache
           SET syncStatus = 'SYNCED', syncedAtMs = ?, lastError = NULL, syncAttemptId = NULL, attemptStartedAtMs = NULL
           WHERE id = ?`
        ).run(syncedAtMs, id);
      },
      markPendingRetry: (id, err) => {
        db.prepare(
          `UPDATE offline_cache
           SET syncStatus = 'PENDING_UPLOAD', retryCount = retryCount + 1, lastError = ?, syncAttemptId = NULL, attemptStartedAtMs = NULL
           WHERE id = ?`
        ).run(err, id);
      },
      markNeedsReview: (id, err) => {
        db.prepare(
          `UPDATE offline_cache
           SET syncStatus = 'NEEDS_REVIEW', lastError = ?, syncAttemptId = NULL, attemptStartedAtMs = NULL
           WHERE id = ?`
        ).run(err, id);
      },
    });

    assert.deepEqual(uploadedIds, ['b-1-stale', 'b-poison', 'b-3']);
    assert.equal(summary.syncedCount, 2);
    assert.equal(summary.quarantinedCount, 1);

    const states = db
      .prepare('SELECT id, syncStatus FROM offline_cache ORDER BY createdAtMs ASC')
      .all() as Array<{ id: string; syncStatus: string }>;
    assert.deepEqual(
      states.map((r) => ({ id: r.id, syncStatus: r.syncStatus })),
      [
        { id: 'b-1-stale', syncStatus: 'SYNCED' },
        { id: 'b-poison', syncStatus: 'NEEDS_REVIEW' },
        { id: 'b-3', syncStatus: 'SYNCED' },
      ]
    );
  })
);

test(
  'SQLite WAL: exact 14-day purge DELETE removes only expired SYNCED rows',
  withTempWalDb((db) => {
    initV4Schema(db);
    const nowMs = 1_750_000_000_000;
    const cutoffMs = nowMs - FOURTEEN_DAYS_MS;

    const insert = db.prepare(
      `INSERT INTO offline_cache (id, recordType, title, sizeKb, createdAtMs, syncStatus, syncedAtMs)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    insert.run('expired-synced', 'YOLO_SCAN', 'Old', 100, cutoffMs - 5000, 'SYNCED', cutoffMs - 1);
    insert.run('boundary-synced', 'YOLO_SCAN', 'Exact', 100, cutoffMs, 'SYNCED', cutoffMs);
    insert.run('future-clock-synced', 'YOLO_SCAN', 'Future', 100, nowMs + 86_400_000, 'SYNCED', nowMs + 86_400_000);
    insert.run('old-pending', 'CARE_LOG', 'Unsynced', 100, cutoffMs - 5000, 'PENDING_UPLOAD', null);
    insert.run('old-in-flight', 'CARE_LOG', 'Active', 100, cutoffMs - 5000, 'IN_FLIGHT', null);
    insert.run('old-review', 'HARVEST_BATCH', 'Quarantined', 100, cutoffMs - 5000, 'NEEDS_REVIEW', null);

    db.exec('BEGIN IMMEDIATE;');
    db.prepare(
      `DELETE FROM offline_cache
       WHERE syncStatus = 'SYNCED'
         AND syncedAtMs IS NOT NULL
         AND syncedAtMs < ?`
    ).run(cutoffMs);
    db.exec('COMMIT;');

    const remaining = db
      .prepare('SELECT id FROM offline_cache ORDER BY id ASC')
      .all() as Array<{ id: string }>;
    assert.deepEqual(
      remaining.map((r) => r.id),
      ['boundary-synced', 'future-clock-synced', 'old-in-flight', 'old-pending', 'old-review']
    );
  })
);

test(
  'SQLite WAL: migrates legacy pre-v3 schema to user_version = 4',
  withTempWalDb((db) => {
    db.exec(`
      CREATE TABLE offline_cache (
        id TEXT PRIMARY KEY NOT NULL,
        recordType TEXT NOT NULL,
        title TEXT NOT NULL,
        sizeKb INTEGER NOT NULL,
        createdAtMs INTEGER NOT NULL,
        syncStatus TEXT NOT NULL,
        syncedAtMs INTEGER
      );
      PRAGMA user_version = 1;
    `);
    const existingCols = new Set(
      (db.prepare('PRAGMA table_info(offline_cache);').all() as Array<{ name: string }>).map(
        (c) => c.name
      )
    );
    const migrations: Array<[string, string]> = [
      ['orchardFieldId', 'TEXT'],
      ['payloadJson', 'TEXT'],
      ['payloadHash', 'TEXT'],
      ['retryCount', 'INTEGER NOT NULL DEFAULT 0'],
      ['lastError', 'TEXT'],
      ['syncAttemptId', 'TEXT'],
      ['attemptStartedAtMs', 'INTEGER'],
    ];
    for (const [col, def] of migrations) {
      if (!existingCols.has(col)) {
        db.exec(`ALTER TABLE offline_cache ADD COLUMN ${col} ${def};`);
      }
    }
    db.exec('PRAGMA user_version = 4;');

    const ver = db.prepare('PRAGMA user_version;').get() as { user_version: number };
    assert.equal(ver.user_version, 4);

    db.prepare(
      `INSERT INTO offline_cache (id, recordType, title, sizeKb, createdAtMs, syncStatus, orchardFieldId, payloadHash, retryCount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run('migrated-1', 'HARVEST_BATCH', 'Post-migration', 5, 500, 'PENDING_UPLOAD', 'field-9', 'fnv1a_00000001', 0);

    const row = db.prepare('SELECT id, orchardFieldId FROM offline_cache').get() as {
      id: string;
      orchardFieldId: string;
    };
    assert.deepEqual({ ...row }, { id: 'migrated-1', orchardFieldId: 'field-9' });
  })
);

test(
  'SQLite WAL: expand-only schema compatibility lets legacy minimal-column writers and v4 writers coexist',
  withTempWalDb((db) => {
    initV4Schema(db);
    // Simulate expand-only additive migration adding an optional nullable column
    db.exec('ALTER TABLE offline_cache ADD COLUMN syncSchemaTag TEXT;');

    // Legacy offline client writes only the 6 core pre-v3 columns
    db.prepare(
      `INSERT INTO offline_cache (id, recordType, title, sizeKb, createdAtMs, syncStatus)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run('legacy-writer-1', 'HARVEST_BATCH', 'Legacy Offline Lot', 8, 1000, 'PENDING_UPLOAD');

    // Expanded v4+ writer populates all extended columns including the new nullable column
    db.prepare(
      `INSERT INTO offline_cache (id, recordType, title, sizeKb, createdAtMs, syncStatus, orchardFieldId, payloadJson, payloadHash, syncSchemaTag)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'expanded-writer-2',
      'HARVEST_BATCH',
      'Expanded Lot',
      14,
      2000,
      'PENDING_UPLOAD',
      'field-north',
      JSON.stringify({ lotCode: 'L-2', variety: 'Chandler', weightKg: 210 }),
      'fnv1a_00000002',
      'v4-expand-1'
    );

    const rows = db
      .prepare(
        `SELECT id, retryCount, orchardFieldId, syncSchemaTag
         FROM offline_cache
         ORDER BY createdAtMs ASC`
      )
      .all() as Array<{
      id: string;
      retryCount: number;
      orchardFieldId: string | null;
      syncSchemaTag: string | null;
    }>;

    assert.deepEqual(
      rows.map((r) => ({
        id: r.id,
        retryCount: r.retryCount,
        orchardFieldId: r.orchardFieldId,
        syncSchemaTag: r.syncSchemaTag,
      })),
      [
        {
          id: 'legacy-writer-1',
          retryCount: 0,
          orchardFieldId: null,
          syncSchemaTag: null,
        },
        {
          id: 'expanded-writer-2',
          retryCount: 0,
          orchardFieldId: 'field-north',
          syncSchemaTag: 'v4-expand-1',
        },
      ]
    );
  })
);

test(
  'SQLite WAL: enforces FIFO createdAtMs ASC, rowid ASC tie-breaking and immediate post-ACK DELETE',
  withTempWalDb(async (db) => {
    initV4Schema(db);
    const insert = db.prepare(
      `INSERT INTO offline_cache (id, recordType, title, sizeKb, createdAtMs, syncStatus)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    // Identical createdAtMs timestamps must still sync strictly in insertion (rowid ASC) order
    insert.run('same-ts-first', 'HARVEST_BATCH', 'First Insert', 10, 5000, 'PENDING_UPLOAD');
    insert.run('same-ts-second', 'HARVEST_BATCH', 'Second Insert', 10, 5000, 'PENDING_UPLOAD');
    insert.run('later-ts-third', 'HARVEST_BATCH', 'Third Insert', 10, 6000, 'PENDING_UPLOAD');

    const uploadOrder: string[] = [];
    await runSequentialSyncQueue({
      getConnectionQuality: () => '4g',
      recoverStaleInFlight: () => {},
      getNextPendingRecord: () => {
        const row = db
          .prepare(
            `SELECT id, recordType, title, sizeKb, createdAtMs, syncStatus
             FROM offline_cache
             WHERE syncStatus = 'PENDING_UPLOAD'
             ORDER BY createdAtMs ASC, rowid ASC
             LIMIT 1`
          )
          .get() as LocalCachedRecord | undefined;
        return row ? { ...row } : null;
      },
      countPendingRecords: () => {
        const row = db
          .prepare(`SELECT COUNT(*) AS cnt FROM offline_cache WHERE syncStatus = 'PENDING_UPLOAD'`)
          .get() as { cnt: number };
        return row.cnt;
      },
      markInFlight: (id, attemptId, nowMs) => {
        db.prepare(
          `UPDATE offline_cache SET syncStatus = 'IN_FLIGHT', syncAttemptId = ?, attemptStartedAtMs = ? WHERE id = ?`
        ).run(attemptId, nowMs, id);
      },
      uploadSingleRecord: async (rec) => {
        uploadOrder.push(rec.id);
        if (rec.id === 'later-ts-third') {
          throw new Error('Network lost on third item');
        }
        return { localRecordId: rec.id, syncStatus: 'SYNCED', syncedAtMs: 7000 };
      },
      deleteSyncedRecord: (id) => {
        db.exec('BEGIN IMMEDIATE;');
        db.prepare(`DELETE FROM offline_cache WHERE id = ?`).run(id);
        db.exec('COMMIT;');
      },
      markPendingRetry: (id, err) => {
        db.prepare(
          `UPDATE offline_cache SET syncStatus = 'PENDING_UPLOAD', retryCount = retryCount + 1, lastError = ? WHERE id = ?`
        ).run(err, id);
      },
      markNeedsReview: () => {},
    });

    assert.deepEqual(uploadOrder, ['same-ts-first', 'same-ts-second', 'later-ts-third']);
    const remaining = db
      .prepare('SELECT id, retryCount FROM offline_cache ORDER BY createdAtMs ASC, rowid ASC')
      .all() as Array<{ id: string; retryCount: number }>;
    assert.deepEqual(
      remaining.map((r) => ({ id: r.id, retryCount: r.retryCount })),
      [{ id: 'later-ts-third', retryCount: 1 }]
    );
  })
);

test('zero-PII hygiene: validation and sync error classification never leak canary PII to logs', () => {
  const canaryEmail = 'canary-grower@example.invalid';
  const canaryPhone = '+905550001234';
  const capturedLogs: string[] = [];

  const origError = console.error;
  const origWarn = console.warn;
  console.error = (...args: unknown[]) => capturedLogs.push(args.map(String).join(' '));
  console.warn = (...args: unknown[]) => capturedLogs.push(args.map(String).join(' '));

  try {
    let thrownMessage = '';
    try {
      assertValidOptionalHarvestMoisturePct(`${canaryEmail} ${canaryPhone}`, 'PERMANENT_VALIDATION');
    } catch (err) {
      thrownMessage = err instanceof Error ? err.message : String(err);
    }
    assert.match(thrownMessage, /PERMANENT_VALIDATION/);
    assert.equal(thrownMessage.includes(canaryEmail), false);
    assert.equal(thrownMessage.includes(canaryPhone), false);

    assert.equal(classifySyncError(new Error(`OWNERSHIP_REJECTED for ${canaryEmail}`)), 'OWNERSHIP_REJECTED');
    assert.equal(classifySyncError(new Error(`AUTH_EXPIRED ${canaryPhone}`)), 'AUTH_EXPIRED');
    assert.equal(capturedLogs.join('\n').includes(canaryEmail), false);
    assert.equal(capturedLogs.join('\n').includes(canaryPhone), false);
  } finally {
    console.error = origError;
    console.warn = origWarn;
  }
});
