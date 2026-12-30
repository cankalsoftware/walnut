import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import {
  FOURTEEN_DAYS_MS,
  INITIAL_LOCAL_CACHE,
  IN_FLIGHT_LEASE_TTL_MS,
  LocalCachedRecord,
} from './offlineSyncService';

const WEB_STORAGE_KEY = 'walnutiq_sqlite_cache_fallback';
const WEB_INITIALIZED_KEY = 'walnutiq_sqlite_initialized';
const WEB_MARKETPLACE_DRAFTS_KEY = 'walnutiq_marketplace_drafts';
const WEB_MAP_PACKS_STORAGE_KEY = 'walnutiq_sqlite_map_packs_v1';

export interface OfflineMapPackRecord {
  fieldId: string;
  locationName: string;
  provider: string;
  centerLat: number;
  centerLng: number;
  zoomLevelsJson: string;
  tilesJson: string;
  tileCount: number;
  downloadedAtMs: number;
}

export interface MarketplaceDraftRecord {
  localDraftId: string;
  title: string;
  variety: string;
  availableKg: number;
  payloadJson: string;
  photoSlotsLocalJson: string;
  draftState: 'EDITING' | 'QUEUED_PUBLISH' | 'SYNCED';
  updatedAtMs: number;
}

interface RawOfflineRow {
  id: string;
  recordType: LocalCachedRecord['recordType'];
  title: string;
  sizeKb: number;
  createdAtMs: number;
  syncStatus: LocalCachedRecord['syncStatus'];
  syncedAtMs: number | null;
  orchardFieldId: string | null;
  payloadJson: string | null;
  payloadHash: string | null;
  retryCount: number | null;
  lastError: string | null;
  syncAttemptId: string | null;
  attemptStartedAtMs: number | null;
}

const OFFLINE_CACHE_COLUMNS = `
  id, recordType, title, sizeKb, createdAtMs, syncStatus, syncedAtMs,
  orchardFieldId, payloadJson, payloadHash, retryCount, lastError,
  syncAttemptId, attemptStartedAtMs
`;

let dbInstance: SQLite.SQLiteDatabase | null = null;
let tableInitialized = false;
let lastSqliteWriteError: string | null = null;

export function getLastSqliteWriteError(): string | null {
  return lastSqliteWriteError;
}

function mapRowToRecord(r: RawOfflineRow): LocalCachedRecord {
  return {
    id: r.id,
    recordType: r.recordType,
    title: r.title,
    sizeKb: r.sizeKb,
    createdAtMs: r.createdAtMs,
    syncStatus: r.syncStatus,
    syncedAtMs: r.syncedAtMs ?? undefined,
    orchardFieldId: r.orchardFieldId ?? undefined,
    payloadJson: r.payloadJson ?? undefined,
    payloadHash: r.payloadHash ?? undefined,
    retryCount: r.retryCount ?? 0,
    lastError: r.lastError ?? undefined,
    syncAttemptId: r.syncAttemptId ?? undefined,
    attemptStartedAtMs: r.attemptStartedAtMs ?? undefined,
  };
}

function ensureColumnExists(
  db: SQLite.SQLiteDatabase,
  existingCols: Set<string>,
  colName: string,
  colDef: string
): void {
  if (!existingCols.has(colName)) {
    db.execSync(`ALTER TABLE offline_cache ADD COLUMN ${colName} ${colDef};`);
  }
}

function getNativeDb(): SQLite.SQLiteDatabase {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync('walnutiq_cache.db');
  }
  if (!tableInitialized) {
    dbInstance.execSync(`PRAGMA journal_mode = WAL;`);
    const versionRow = dbInstance.getFirstSync<{ user_version: number }>(
      `PRAGMA user_version;`
    );
    const currentVersion = versionRow?.user_version ?? 0;

    dbInstance.execSync(`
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
    `);

    if (currentVersion < 3) {
      const cols = dbInstance.getAllSync<{ name: string }>(
        `PRAGMA table_info(offline_cache);`
      );
      const colSet = new Set(cols.map((c) => c.name));
      ensureColumnExists(dbInstance, colSet, 'orchardFieldId', 'TEXT');
      ensureColumnExists(dbInstance, colSet, 'payloadJson', 'TEXT');
      ensureColumnExists(dbInstance, colSet, 'payloadHash', 'TEXT');
      ensureColumnExists(
        dbInstance,
        colSet,
        'retryCount',
        'INTEGER NOT NULL DEFAULT 0'
      );
      ensureColumnExists(dbInstance, colSet, 'lastError', 'TEXT');
      ensureColumnExists(dbInstance, colSet, 'syncAttemptId', 'TEXT');
      ensureColumnExists(dbInstance, colSet, 'attemptStartedAtMs', 'INTEGER');
    }

    if (currentVersion < 4) {
      dbInstance.execSync(`PRAGMA user_version = 4;`);
    }
    tableInitialized = true;
  }
  return dbInstance;
}

function readWebFallback(): LocalCachedRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const initialized = localStorage.getItem(WEB_INITIALIZED_KEY) === '1';
    const raw = localStorage.getItem(WEB_STORAGE_KEY);
    if (!raw) {
      if (initialized) return [];
      localStorage.setItem(WEB_INITIALIZED_KEY, '1');
      localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(INITIAL_LOCAL_CACHE));
      return INITIAL_LOCAL_CACHE;
    }
    return JSON.parse(raw) as LocalCachedRecord[];
  } catch {
    return [];
  }
}

function writeWebFallback(records: LocalCachedRecord[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(WEB_INITIALIZED_KEY, '1');
      localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(records));
    }
  } catch (err) {
    console.warn('Web SQLite fallback write failed:', err);
  }
}

export function loadOfflineCacheFromSqlite(): LocalCachedRecord[] {
  if (Platform.OS === 'web') {
    return readWebFallback()
      .slice()
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  }

  try {
    const db = getNativeDb();
    const rows = db.getAllSync<RawOfflineRow>(
      `SELECT ${OFFLINE_CACHE_COLUMNS}
       FROM offline_cache
       ORDER BY createdAtMs ASC, rowid ASC`
    );

    if (rows.length === 0) {
      const meta = db.getFirstSync<{ value: string }>(
        `SELECT value FROM walnutiq_meta WHERE key = 'initialized'`
      );
      if (meta?.value === '1') {
        return [];
      }

      db.withTransactionSync(() => {
        db.runSync(
          `INSERT OR REPLACE INTO walnutiq_meta (key, value) VALUES ('initialized', '1')`
        );
        for (const seed of INITIAL_LOCAL_CACHE) {
          db.runSync(
            `INSERT OR IGNORE INTO offline_cache
             (id, recordType, title, sizeKb, createdAtMs, syncStatus, syncedAtMs, orchardFieldId, payloadJson, payloadHash, retryCount, lastError, syncAttemptId, attemptStartedAtMs)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              seed.id,
              seed.recordType,
              seed.title,
              seed.sizeKb,
              seed.createdAtMs,
              seed.syncStatus,
              seed.syncedAtMs ?? null,
              seed.orchardFieldId ?? null,
              seed.payloadJson ?? null,
              seed.payloadHash ?? null,
              seed.retryCount ?? 0,
              seed.lastError ?? null,
              seed.syncAttemptId ?? null,
              seed.attemptStartedAtMs ?? null,
            ]
          );
        }
      });
      return INITIAL_LOCAL_CACHE;
    }

    return rows.map(mapRowToRecord);
  } catch (err) {
    console.warn('SQLite load failed:', err);
    return [];
  }
}

export function insertOfflineRecordToSqlite(record: LocalCachedRecord): boolean {
  lastSqliteWriteError = null;
  if (Platform.OS === 'web') {
    const current = readWebFallback();
    if (current.some((existing) => existing.id === record.id)) {
      return false;
    }
    writeWebFallback([...current, record]);
    return true;
  }

  try {
    const db = getNativeDb();
    let inserted = false;
    db.withTransactionSync(() => {
      db.runSync(
        `INSERT OR REPLACE INTO walnutiq_meta (key, value) VALUES ('initialized', '1')`
      );
      const result = db.runSync(
        `INSERT OR IGNORE INTO offline_cache
         (id, recordType, title, sizeKb, createdAtMs, syncStatus, syncedAtMs, orchardFieldId, payloadJson, payloadHash, retryCount, lastError, syncAttemptId, attemptStartedAtMs)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id,
          record.recordType,
          record.title,
          record.sizeKb,
          record.createdAtMs,
          record.syncStatus,
          record.syncedAtMs ?? null,
          record.orchardFieldId ?? null,
          record.payloadJson ?? null,
          record.payloadHash ?? null,
          record.retryCount ?? 0,
          record.lastError ?? null,
          record.syncAttemptId ?? null,
          record.attemptStartedAtMs ?? null,
        ]
      );
      inserted = result.changes > 0;
    });
    return inserted;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/SQLITE_FULL|database or disk is full/i.test(msg)) {
      lastSqliteWriteError =
        'Device storage is full — free space before recording more offline orchard entries.';
    } else {
      lastSqliteWriteError = 'Failed to save offline orchard record locally.';
    }
    console.warn('SQLite insert failed:', err);
    return false;
  }
}

export function recoverStaleInFlightRecordsInSqlite(
  leaseTtlMs: number = IN_FLIGHT_LEASE_TTL_MS,
  nowMs: number = Date.now()
): void {
  const cutoffMs = nowMs - leaseTtlMs;
  if (Platform.OS === 'web') {
    const updated = readWebFallback().map((rec) =>
      rec.syncStatus === 'IN_FLIGHT' &&
      (rec.attemptStartedAtMs === undefined || rec.attemptStartedAtMs < cutoffMs)
        ? {
            ...rec,
            syncStatus: 'PENDING_UPLOAD' as const,
            syncAttemptId: undefined,
            attemptStartedAtMs: undefined,
          }
        : rec
    );
    writeWebFallback(updated);
    return;
  }

  try {
    const db = getNativeDb();
    db.runSync(
      `UPDATE offline_cache
       SET syncStatus = 'PENDING_UPLOAD',
           syncAttemptId = NULL,
           attemptStartedAtMs = NULL
       WHERE syncStatus = 'IN_FLIGHT'
         AND (attemptStartedAtMs IS NULL OR attemptStartedAtMs < ?)`,
      [cutoffMs]
    );
  } catch (err) {
    console.warn('SQLite IN_FLIGHT recovery failed:', err);
  }
}

export function getNextPendingRecordInSqlite(): LocalCachedRecord | null {
  if (Platform.OS === 'web') {
    const pending = readWebFallback()
      .filter((r) => r.syncStatus === 'PENDING_UPLOAD')
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
    return pending[0] ?? null;
  }

  try {
    const db = getNativeDb();
    const row = db.getFirstSync<RawOfflineRow>(
      `SELECT ${OFFLINE_CACHE_COLUMNS}
       FROM offline_cache
       WHERE syncStatus = 'PENDING_UPLOAD'
       ORDER BY createdAtMs ASC, rowid ASC
       LIMIT 1`
    );
    return row ? mapRowToRecord(row) : null;
  } catch (err) {
    console.warn('SQLite next pending fetch failed:', err);
    return null;
  }
}

export function countPendingRecordsInSqlite(): number {
  if (Platform.OS === 'web') {
    return readWebFallback().filter((r) => r.syncStatus === 'PENDING_UPLOAD')
      .length;
  }

  try {
    const db = getNativeDb();
    const row = db.getFirstSync<{ total: number }>(
      `SELECT COUNT(*) as total FROM offline_cache WHERE syncStatus = 'PENDING_UPLOAD'`
    );
    return row?.total ?? 0;
  } catch (err) {
    console.warn('SQLite count pending failed:', err);
    return 0;
  }
}

export function markRecordInFlightInSqlite(
  id: string,
  syncAttemptId: string,
  nowMs: number = Date.now()
): void {
  if (Platform.OS === 'web') {
    const updated = readWebFallback().map((rec) =>
      rec.id === id
        ? {
            ...rec,
            syncStatus: 'IN_FLIGHT' as const,
            syncAttemptId,
            attemptStartedAtMs: nowMs,
          }
        : rec
    );
    writeWebFallback(updated);
    return;
  }

  try {
    const db = getNativeDb();
    db.withTransactionSync(() => {
      db.runSync(
        `UPDATE offline_cache
         SET syncStatus = 'IN_FLIGHT',
             syncAttemptId = ?,
             attemptStartedAtMs = ?
         WHERE id = ?`,
        [syncAttemptId, nowMs, id]
      );
    });
  } catch (err) {
    console.warn('SQLite IN_FLIGHT update failed:', err);
  }
}

/**
 * ADR-005: Deletes a single local SQLite record immediately after individual
 * server `SYNCED` ACK confirmation. Unapproved/failed rows are never deleted here.
 */
export function deleteSyncedRecordInSqlite(id: string): boolean {
  if (Platform.OS === 'web') {
    const current = readWebFallback();
    const next = current.filter((rec) => rec.id !== id);
    if (next.length === current.length) return false;
    writeWebFallback(next);
    return true;
  }

  try {
    const db = getNativeDb();
    let deleted = false;
    db.withTransactionSync(() => {
      const result = db.runSync(`DELETE FROM offline_cache WHERE id = ?`, [id]);
      deleted = result.changes > 0;
    });
    return deleted;
  } catch (err) {
    console.warn('SQLite post-ACK delete failed:', err);
    return false;
  }
}

/**
 * ADR-005: Cleans up any leftover `SYNCED` rows from pre-ADR-005 versions without
 * touching `PENDING_UPLOAD`, `IN_FLIGHT`, or `NEEDS_REVIEW` entries.
 */
export function purgeLegacySyncedInSqlite(): {
  purgedCount: number;
  freedMb: number;
} {
  if (Platform.OS === 'web') {
    const all = readWebFallback();
    const synced = all.filter((rec) => rec.syncStatus === 'SYNCED');
    if (synced.length === 0) return { purgedCount: 0, freedMb: 0 };
    writeWebFallback(all.filter((rec) => rec.syncStatus !== 'SYNCED'));
    const freedKb = synced.reduce((sum, rec) => sum + rec.sizeKb, 0);
    return {
      purgedCount: synced.length,
      freedMb: Number((freedKb / 1024).toFixed(2)),
    };
  }

  try {
    const db = getNativeDb();
    let purgedCount = 0;
    let freedKb = 0;
    db.withTransactionSync(() => {
      const syncedRows = db.getAllSync<{ sizeKb: number }>(
        `SELECT sizeKb FROM offline_cache WHERE syncStatus = 'SYNCED'`
      );
      db.runSync(`DELETE FROM offline_cache WHERE syncStatus = 'SYNCED'`);
      purgedCount = syncedRows.length;
      freedKb = syncedRows.reduce((sum, rec) => sum + rec.sizeKb, 0);
    });
    return {
      purgedCount,
      freedMb: Number((freedKb / 1024).toFixed(2)),
    };
  } catch (err) {
    console.warn('SQLite legacy synced cleanup failed:', err);
    return { purgedCount: 0, freedMb: 0 };
  }
}

export function markSingleRecordSyncedInSqlite(
  id: string,
  syncedAtMs: number
): void {
  if (Platform.OS === 'web') {
    const updated = readWebFallback().map((rec) =>
      rec.id === id
        ? {
            ...rec,
            syncStatus: 'SYNCED' as const,
            syncedAtMs,
            lastError: undefined,
            syncAttemptId: undefined,
            attemptStartedAtMs: undefined,
          }
        : rec
    );
    writeWebFallback(updated);
    return;
  }

  try {
    const db = getNativeDb();
    db.withTransactionSync(() => {
      db.runSync(
        `UPDATE offline_cache
         SET syncStatus = 'SYNCED',
             syncedAtMs = ?,
             lastError = NULL,
             syncAttemptId = NULL,
             attemptStartedAtMs = NULL
         WHERE id = ?`,
        [syncedAtMs, id]
      );
    });
  } catch (err) {
    console.warn('SQLite single record sync update failed:', err);
  }
}

export function markRecordPendingRetryInSqlite(
  id: string,
  errorMessage: string
): void {
  if (Platform.OS === 'web') {
    const updated = readWebFallback().map((rec) =>
      rec.id === id
        ? {
            ...rec,
            syncStatus: 'PENDING_UPLOAD' as const,
            retryCount: (rec.retryCount ?? 0) + 1,
            lastError: errorMessage,
            syncAttemptId: undefined,
            attemptStartedAtMs: undefined,
          }
        : rec
    );
    writeWebFallback(updated);
    return;
  }

  try {
    const db = getNativeDb();
    db.withTransactionSync(() => {
      db.runSync(
        `UPDATE offline_cache
         SET syncStatus = 'PENDING_UPLOAD',
             retryCount = COALESCE(retryCount, 0) + 1,
             lastError = ?,
             syncAttemptId = NULL,
             attemptStartedAtMs = NULL
         WHERE id = ?`,
        [errorMessage, id]
      );
    });
  } catch (err) {
    console.warn('SQLite retry mark failed:', err);
  }
}

export function markRecordNeedsReviewInSqlite(
  id: string,
  errorMessage: string
): void {
  if (Platform.OS === 'web') {
    const updated = readWebFallback().map((rec) =>
      rec.id === id
        ? {
            ...rec,
            syncStatus: 'NEEDS_REVIEW' as const,
            lastError: errorMessage,
            syncAttemptId: undefined,
            attemptStartedAtMs: undefined,
          }
        : rec
    );
    writeWebFallback(updated);
    return;
  }

  try {
    const db = getNativeDb();
    db.withTransactionSync(() => {
      db.runSync(
        `UPDATE offline_cache
         SET syncStatus = 'NEEDS_REVIEW',
             lastError = ?,
             syncAttemptId = NULL,
             attemptStartedAtMs = NULL
         WHERE id = ?`,
        [errorMessage, id]
      );
    });
  } catch (err) {
    console.warn('SQLite quarantine update failed:', err);
  }
}

export function markRecordsSyncedInSqlite(
  ackMap: Map<string, number>
): void {
  if (Platform.OS === 'web') {
    const current = readWebFallback().map((rec) =>
      ackMap.has(rec.id)
        ? { ...rec, syncStatus: 'SYNCED' as const, syncedAtMs: ackMap.get(rec.id) }
        : rec
    );
    writeWebFallback(current);
    return;
  }

  try {
    const db = getNativeDb();
    db.withTransactionSync(() => {
      for (const [id, syncedAtMs] of ackMap.entries()) {
        db.runSync(
          `UPDATE offline_cache
           SET syncStatus = 'SYNCED',
               syncedAtMs = ?,
               lastError = NULL,
               syncAttemptId = NULL,
               attemptStartedAtMs = NULL
           WHERE id = ?`,
          [syncedAtMs, id]
        );
      }
    });
  } catch (err) {
    console.warn('SQLite sync status update failed:', err);
  }
}

export function purgeExpiredSyncedInSqlite(
  nowMs: number = Date.now()
): { purgedCount: number; freedMb: number } {
  const cutoffMs = nowMs - FOURTEEN_DAYS_MS;

  if (Platform.OS === 'web') {
    const all = readWebFallback();
    const expired = all.filter(
      (rec) =>
        rec.syncStatus === 'SYNCED' &&
        rec.syncedAtMs !== undefined &&
        rec.syncedAtMs < cutoffMs
    );
    const retained = all.filter((rec) => !expired.includes(rec));
    writeWebFallback(retained);
    const freedKb = expired.reduce((sum, rec) => sum + rec.sizeKb, 0);
    return {
      purgedCount: expired.length,
      freedMb: Number((freedKb / 1024).toFixed(2)),
    };
  }

  try {
    const db = getNativeDb();
    let purgedCount = 0;
    let freedKb = 0;
    db.withTransactionSync(() => {
      const expiredRows = db.getAllSync<{ sizeKb: number }>(
        `SELECT sizeKb FROM offline_cache
         WHERE syncStatus = 'SYNCED'
           AND syncedAtMs IS NOT NULL
           AND syncedAtMs < ?`,
        [cutoffMs]
      );
      db.runSync(
        `DELETE FROM offline_cache
         WHERE syncStatus = 'SYNCED'
           AND syncedAtMs IS NOT NULL
           AND syncedAtMs < ?`,
        [cutoffMs]
      );
      purgedCount = expiredRows.length;
      freedKb = expiredRows.reduce((sum, rec) => sum + rec.sizeKb, 0);
    });
    return {
      purgedCount,
      freedMb: Number((freedKb / 1024).toFixed(2)),
    };
  } catch (err) {
    console.warn('SQLite purge failed:', err);
    return { purgedCount: 0, freedMb: 0 };
  }
}

export function clearAllSqliteCache(): void {
  if (Platform.OS === 'web') {
    writeWebFallback([]);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(WEB_MARKETPLACE_DRAFTS_KEY);
    }
    return;
  }
  try {
    const db = getNativeDb();
    db.withTransactionSync(() => {
      db.runSync(
        `INSERT OR REPLACE INTO walnutiq_meta (key, value) VALUES ('initialized', '1')`
      );
      db.execSync(`DELETE FROM offline_cache`);
      db.execSync(`DELETE FROM marketplace_drafts`);
    });
  } catch (err) {
    console.warn('SQLite clear failed:', err);
  }
}

function readWebDraftsFallback(): MarketplaceDraftRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WEB_MARKETPLACE_DRAFTS_KEY);
    return raw ? (JSON.parse(raw) as MarketplaceDraftRecord[]) : [];
  } catch {
    return [];
  }
}

function writeWebDraftsFallback(drafts: MarketplaceDraftRecord[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        WEB_MARKETPLACE_DRAFTS_KEY,
        JSON.stringify(drafts.slice(0, 20))
      );
    }
  } catch (err) {
    console.warn('Web draft cache write failed:', err);
  }
}

export function loadMarketplaceDraftsFromSqlite(): MarketplaceDraftRecord[] {
  if (Platform.OS === 'web') {
    return readWebDraftsFallback();
  }
  try {
    const db = getNativeDb();
    return db.getAllSync<MarketplaceDraftRecord>(
      `SELECT localDraftId, title, variety, availableKg, payloadJson, photoSlotsLocalJson, draftState, updatedAtMs
       FROM marketplace_drafts
       ORDER BY updatedAtMs DESC`
    );
  } catch (err) {
    console.warn('SQLite draft load failed:', err);
    return [];
  }
}

export function upsertMarketplaceDraftInSqlite(
  draft: MarketplaceDraftRecord
): void {
  if (Platform.OS === 'web') {
    const current = readWebDraftsFallback().filter(
      (d) => d.localDraftId !== draft.localDraftId
    );
    writeWebDraftsFallback([draft, ...current]);
    return;
  }
  try {
    const db = getNativeDb();
    db.runSync(
      `INSERT OR REPLACE INTO marketplace_drafts
       (localDraftId, title, variety, availableKg, payloadJson, photoSlotsLocalJson, draftState, updatedAtMs)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        draft.localDraftId,
        draft.title,
        draft.variety,
        draft.availableKg,
        draft.payloadJson,
        draft.photoSlotsLocalJson,
        draft.draftState,
        draft.updatedAtMs,
      ]
    );
  } catch (err) {
    console.warn('SQLite draft upsert failed:', err);
  }
}

export function markMarketplaceDraftSyncedInSqlite(
  localDraftId: string
): void {
  if (Platform.OS === 'web') {
    const updated = readWebDraftsFallback().map((d) =>
      d.localDraftId === localDraftId
        ? { ...d, draftState: 'SYNCED' as const, updatedAtMs: Date.now() }
        : d
    );
    writeWebDraftsFallback(updated);
    return;
  }
  try {
    const db = getNativeDb();
    db.runSync(
      `UPDATE marketplace_drafts SET draftState = 'SYNCED', updatedAtMs = ? WHERE localDraftId = ?`,
      [Date.now(), localDraftId]
    );
  } catch (err) {
    console.warn('SQLite draft mark synced failed:', err);
  }
}

export function deleteMarketplaceDraftInSqlite(localDraftId: string): void {
  if (Platform.OS === 'web') {
    const remaining = readWebDraftsFallback().filter(
      (d) => d.localDraftId !== localDraftId
    );
    writeWebDraftsFallback(remaining);
    return;
  }
  try {
    const db = getNativeDb();
    db.runSync(`DELETE FROM marketplace_drafts WHERE localDraftId = ?`, [
      localDraftId,
    ]);
  } catch (err) {
    console.warn('SQLite draft delete failed:', err);
  }
}

function readWebMapPacksFallback(): OfflineMapPackRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WEB_MAP_PACKS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as OfflineMapPackRecord[];
  } catch {
    return [];
  }
}

function writeWebMapPacksFallback(packs: OfflineMapPackRecord[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        WEB_MAP_PACKS_STORAGE_KEY,
        JSON.stringify(packs.slice(0, 20))
      );
    }
  } catch {
    // Ignore storage quota issues on web
  }
}

export function saveOfflineMapPackInSqlite(pack: OfflineMapPackRecord): void {
  if (Platform.OS === 'web') {
    const remaining = readWebMapPacksFallback().filter(
      (p) => p.fieldId !== pack.fieldId
    );
    writeWebMapPacksFallback([pack, ...remaining]);
    return;
  }
  try {
    const db = getNativeDb();
    db.runSync(
      `INSERT OR REPLACE INTO offline_map_packs
       (fieldId, locationName, provider, centerLat, centerLng, zoomLevelsJson, tilesJson, tileCount, downloadedAtMs)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pack.fieldId,
        pack.locationName,
        pack.provider,
        pack.centerLat,
        pack.centerLng,
        pack.zoomLevelsJson,
        pack.tilesJson,
        pack.tileCount,
        pack.downloadedAtMs,
      ]
    );
  } catch (err) {
    console.warn('SQLite offline map pack save failed:', err);
  }
}

export function getOfflineMapPackInSqlite(
  fieldId: string
): OfflineMapPackRecord | null {
  if (!fieldId) return null;
  if (Platform.OS === 'web') {
    return (
      readWebMapPacksFallback().find((p) => p.fieldId === fieldId) ?? null
    );
  }
  try {
    const db = getNativeDb();
    const row = db.getFirstSync<OfflineMapPackRecord>(
      `SELECT fieldId, locationName, provider, centerLat, centerLng, zoomLevelsJson, tilesJson, tileCount, downloadedAtMs
       FROM offline_map_packs WHERE fieldId = ?`,
      [fieldId]
    );
    return row ?? null;
  } catch (err) {
    console.warn('SQLite offline map pack read failed:', err);
    return null;
  }
}

export function listOfflineMapPacksInSqlite(): OfflineMapPackRecord[] {
  if (Platform.OS === 'web') {
    return readWebMapPacksFallback();
  }
  try {
    const db = getNativeDb();
    return db.getAllSync<OfflineMapPackRecord>(
      `SELECT fieldId, locationName, provider, centerLat, centerLng, zoomLevelsJson, tilesJson, tileCount, downloadedAtMs
       FROM offline_map_packs ORDER BY downloadedAtMs DESC`
    );
  } catch (err) {
    console.warn('SQLite offline map packs list failed:', err);
    return [];
  }
}

export function deleteOfflineMapPackInSqlite(fieldId: string): void {
  if (Platform.OS === 'web') {
    writeWebMapPacksFallback(
      readWebMapPacksFallback().filter((p) => p.fieldId !== fieldId)
    );
    return;
  }
  try {
    const db = getNativeDb();
    db.runSync(`DELETE FROM offline_map_packs WHERE fieldId = ?`, [fieldId]);
  } catch (err) {
    console.warn('SQLite offline map pack delete failed:', err);
  }
}
