/**
 * WalnutIQ: Tree Care & AI Count
 * ADR-001 / ADR-005 Single-Grower Offline-First Sequential FIFO Sync Queue,
 * Immediate Post-ACK Deletion & 5-Day Unsynced Warning
 *
 * Pure domain logic (zero React Native runtime imports so Node test runners and
 * React Native / Web runtimes execute the exact same state machine).
 */

export const LOCAL_RETENTION_DAYS = 14;
export const FOURTEEN_DAYS_MS = LOCAL_RETENTION_DAYS * 24 * 60 * 60 * 1000;
export const UNSYNCED_WARNING_DAYS = 5;
export const FIVE_DAYS_MS = UNSYNCED_WARNING_DAYS * 24 * 60 * 60 * 1000;
export const IN_FLIGHT_LEASE_TTL_MS = 60 * 1000;

export interface StaleUnsyncedWarningState {
  shouldWarn: boolean;
  staleCount: number;
  oldestAgeDays: number;
  oldestCreatedAtMs: number | null;
  failedRetryCount: number;
}

export type ConnectionQuality =
  | 'wifi'
  | '5g'
  | '4g'
  | '3g'
  | '2g'
  | 'offline'
  | 'unknown';

export interface NetworkInfoLike {
  type?: string;
  effectiveType?: string;
  downlink?: number;
}

export interface NetInfoStateLike {
  type?: string | null;
  isConnected?: boolean | null;
  isInternetReachable?: boolean | null;
  details?: { cellularGeneration?: string | null } | null;
}

export function mapNetInfoStateToConnectionQuality(
  state: NetInfoStateLike | null | undefined
): ConnectionQuality {
  if (!state) return 'unknown';
  if (state.isConnected === false || state.isInternetReachable === false) {
    return 'offline';
  }
  const type = (state.type ?? '').toLowerCase();
  if (type === 'none') return 'offline';
  if (type === 'wifi' || type === 'ethernet') return 'wifi';
  if (type === 'cellular') {
    const gen = (state.details?.cellularGeneration ?? '').toLowerCase();
    if (gen === '5g') return '5g';
    if (gen === '4g') return '4g';
    if (gen === '3g') return '3g';
    if (gen === '2g') return '2g';
    return 'unknown';
  }
  return 'unknown';
}

export type SyncStatus =
  | 'PENDING_UPLOAD'
  | 'IN_FLIGHT'
  | 'SYNCED'
  | 'NEEDS_REVIEW';

export type OfflineRecordType =
  | 'YOLO_SCAN'
  | 'CARE_LOG'
  | 'TUYA_SENSOR_SNAPSHOT'
  | 'HARVEST_BATCH';

export interface LocalCachedRecord {
  id: string;
  recordType: OfflineRecordType;
  title: string;
  sizeKb: number;
  createdAtMs: number;
  syncStatus: SyncStatus;
  syncedAtMs?: number;
  orchardFieldId?: string;
  payloadJson?: string;
  payloadHash?: string;
  retryCount?: number;
  lastError?: string;
  syncAttemptId?: string;
  attemptStartedAtMs?: number;
}

export interface SingleSyncAckResult {
  localRecordId: string;
  syncStatus: 'SYNCED';
  syncedAtMs: number;
  serverRecordId?: string;
  deduplicated?: boolean;
}

export type SyncErrorCategory =
  | 'AUTH_EXPIRED'
  | 'OWNERSHIP_REJECTED'
  | 'PERMANENT_VALIDATION'
  | 'TRANSIENT_NETWORK';

const NOW_MS = Date.now();
const DAY_MS = 24 * 60 * 60 * 1000;

export const INITIAL_LOCAL_CACHE: LocalCachedRecord[] = [
  {
    id: 'cache-5',
    recordType: 'YOLO_SCAN',
    title: 'Tree #03 • Offline Field Capture (Awaiting Cell Signal)',
    sizeKb: 1650,
    createdAtMs: NOW_MS - 1 * DAY_MS,
    syncStatus: 'PENDING_UPLOAD',
  },
];

/**
 * ADR-005: Evaluates whether any unsynced local SQLite record is >= 5 days old
 * so the app warns the grower of device-loss risk until cloud upload succeeds.
 */
export function evaluateStaleUnsyncedWarning(
  records: readonly LocalCachedRecord[],
  nowMs: number = Date.now()
): StaleUnsyncedWarningState {
  const stale = records.filter(
    (r) =>
      r.syncStatus !== 'SYNCED' &&
      Number.isFinite(r.createdAtMs) &&
      nowMs - r.createdAtMs >= FIVE_DAYS_MS
  );
  if (stale.length === 0) {
    return {
      shouldWarn: false,
      staleCount: 0,
      oldestAgeDays: 0,
      oldestCreatedAtMs: null,
      failedRetryCount: 0,
    };
  }
  const oldestCreatedAtMs = Math.min(...stale.map((r) => r.createdAtMs));
  const oldestAgeDays = Math.floor((nowMs - oldestCreatedAtMs) / DAY_MS);
  const failedRetryCount = stale.filter((r) => (r.retryCount ?? 0) > 0).length;
  return {
    shouldWarn: true,
    staleCount: stale.length,
    oldestAgeDays,
    oldestCreatedAtMs,
    failedRetryCount,
  };
}

let idSequence = 0;

/**
 * Generates collision-resistant client IDs safe against rapid double-taps,
 * same-millisecond inserts, and offline NTP clock jumps.
 */
export function generateOfflineRecordId(prefix: string = 'rec'): string {
  const cryptoObj =
    typeof globalThis !== 'undefined'
      ? (globalThis as { crypto?: { randomUUID?: () => string } }).crypto
      : undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return `${prefix}-${cryptoObj.randomUUID()}`;
  }
  idSequence = (idSequence + 1) % 1_000_000;
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${idSequence.toString(36)}-${rand}`;
}

/**
 * Lightweight FNV-1a content fingerprint so updates/duplicates are distinguishable.
 */
export function computePayloadHash(payloadJson: string): string {
  let hash = 2166136261;
  for (let i = 0; i < payloadJson.length; i += 1) {
    hash ^= payloadJson.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * ADR-001 Decision 3: Strong signal gate (`wifi`, `5g`, or `4g`).
 */
export function isStrongConnectionForSync(quality: ConnectionQuality): boolean {
  return quality === 'wifi' || quality === '5g' || quality === '4g';
}

export function formatConnectionQualityLabel(quality: ConnectionQuality): string {
  switch (quality) {
    case 'wifi':
      return 'Wi-Fi';
    case '5g':
      return '5G';
    case '4g':
      return '4G';
    case '3g':
      return '3G (Weak)';
    case '2g':
      return '2G (Weak)';
    case 'offline':
      return 'Offline';
    default:
      return 'Unknown';
  }
}

export function normalizeNetworkInfo(
  isOnline: boolean,
  conn?: NetworkInfoLike | null,
  fallbackStrong: ConnectionQuality = '4g'
): ConnectionQuality {
  if (!isOnline) {
    return 'offline';
  }
  const rawType = (conn?.type || '').toLowerCase();
  const effectiveType = (conn?.effectiveType || '').toLowerCase();

  if (rawType === 'wifi' || rawType === 'ethernet') {
    return 'wifi';
  }
  if (rawType === 'none' || rawType === 'offline') {
    return 'offline';
  }
  if (effectiveType === 'slow-2g' || effectiveType === '2g') {
    return '2g';
  }
  if (effectiveType === '3g') {
    return '3g';
  }
  if (effectiveType === '4g') {
    return typeof conn?.downlink === 'number' && conn.downlink >= 25 ? '5g' : '4g';
  }
  if (rawType === 'cellular') {
    return '4g';
  }
  return fallbackStrong;
}

export function classifySyncError(err: unknown): SyncErrorCategory {
  const msg =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (
    msg.includes('AUTH_EXPIRED') ||
    msg.includes('Unauthorized') ||
    msg.includes('Sign in required')
  ) {
    return 'AUTH_EXPIRED';
  }
  if (msg.includes('OWNERSHIP_REJECTED')) {
    return 'OWNERSHIP_REJECTED';
  }
  if (msg.includes('PERMANENT_VALIDATION')) {
    return 'PERMANENT_VALIDATION';
  }
  return 'TRANSIENT_NETWORK';
}

/**
 * Purges local cached records that have been confirmed synced to Convex
 * more than 14 days ago. Unsynced / IN_FLIGHT / NEEDS_REVIEW records are never purged.
 */
export function purgeExpiredSyncedCache(
  records: LocalCachedRecord[],
  nowMs: number = Date.now()
) {
  const retained: LocalCachedRecord[] = [];
  const purged: LocalCachedRecord[] = [];

  for (const record of records) {
    const isSyncedAndExpired =
      record.syncStatus === 'SYNCED' &&
      record.syncedAtMs !== undefined &&
      nowMs - record.syncedAtMs > FOURTEEN_DAYS_MS;

    if (isSyncedAndExpired) {
      purged.push(record);
    } else {
      retained.push(record);
    }
  }

  const freedKb = purged.reduce((sum, r) => sum + r.sizeKb, 0);
  return {
    retained,
    purgedCount: purged.length,
    freedMb: Number((freedKb / 1024).toFixed(2)),
  };
}

export interface SequentialSyncDeps {
  getConnectionQuality: () => ConnectionQuality;
  allowWeakManual?: boolean;
  leaseTtlMs?: number;
  now?: () => number;
  recoverStaleInFlight: (leaseTtlMs: number, nowMs: number) => void;
  getNextPendingRecord: () => LocalCachedRecord | null;
  countPendingRecords: () => number;
  markInFlight: (id: string, syncAttemptId: string, nowMs: number) => void;
  uploadSingleRecord: (record: LocalCachedRecord) => Promise<SingleSyncAckResult>;
  deleteSyncedRecord?: (id: string, syncedAtMs: number) => void;
  markSynced?: (id: string, syncedAtMs: number) => void;
  markPendingRetry: (id: string, errorMessage: string) => void;
  markNeedsReview: (id: string, errorMessage: string) => void;
  onItemConfirmed?: (
    syncedSoFar: number,
    initialTotal: number,
    record: LocalCachedRecord,
    ack: SingleSyncAckResult
  ) => void;
}

export interface SequentialSyncRunSummary {
  syncedCount: number;
  quarantinedCount: number;
  remainingPendingCount: number;
  stoppedReason:
    | 'COMPLETED'
    | 'EMPTY'
    | 'WEAK_SIGNAL'
    | 'AUTH_EXPIRED'
    | 'TRANSIENT_NETWORK';
  lastError?: string;
}

/**
 * ADR-001 Decision 2 & 3 Core Queue Runner:
 * Strictly uploads one queued record at a time in FIFO order. Awaits individual
 * server confirmation and persists `SYNCED` locally before moving to the next entry.
 * Pauses safely without data loss if signal drops below 4G / 5G / Wi-Fi or auth expires.
 */
export async function runSequentialSyncQueue(
  deps: SequentialSyncDeps
): Promise<SequentialSyncRunSummary> {
  const nowFn = deps.now ?? Date.now;
  const leaseTtlMs = deps.leaseTtlMs ?? IN_FLIGHT_LEASE_TTL_MS;

  deps.recoverStaleInFlight(leaseTtlMs, nowFn());

  const initialTotal = deps.countPendingRecords();
  if (initialTotal === 0) {
    return {
      syncedCount: 0,
      quarantinedCount: 0,
      remainingPendingCount: 0,
      stoppedReason: 'EMPTY',
    };
  }

  let syncedCount = 0;
  let quarantinedCount = 0;

  while (true) {
    const quality = deps.getConnectionQuality();
    if (!deps.allowWeakManual && !isStrongConnectionForSync(quality)) {
      return {
        syncedCount,
        quarantinedCount,
        remainingPendingCount: deps.countPendingRecords(),
        stoppedReason: 'WEAK_SIGNAL',
      };
    }

    const next = deps.getNextPendingRecord();
    if (!next) {
      return {
        syncedCount,
        quarantinedCount,
        remainingPendingCount: deps.countPendingRecords(),
        stoppedReason: 'COMPLETED',
      };
    }

    const attemptId = generateOfflineRecordId('attempt');
    deps.markInFlight(next.id, attemptId, nowFn());

    try {
      const ack = await deps.uploadSingleRecord(next);
      if (!ack || ack.syncStatus !== 'SYNCED') {
        throw new Error('Upload missing SYNCED approval from server');
      }
      if (deps.deleteSyncedRecord) {
        deps.deleteSyncedRecord(ack.localRecordId, ack.syncedAtMs);
      } else if (deps.markSynced) {
        deps.markSynced(ack.localRecordId, ack.syncedAtMs);
      }
      syncedCount += 1;
      deps.onItemConfirmed?.(syncedCount, initialTotal, next, ack);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Network error during upload';
      const category = classifySyncError(err);

      if (category === 'OWNERSHIP_REJECTED' || category === 'PERMANENT_VALIDATION') {
        deps.markNeedsReview(next.id, message);
        quarantinedCount += 1;
        continue;
      }

      deps.markPendingRetry(next.id, message);
      return {
        syncedCount,
        quarantinedCount,
        remainingPendingCount: deps.countPendingRecords(),
        stoppedReason:
          category === 'AUTH_EXPIRED' ? 'AUTH_EXPIRED' : 'TRANSIENT_NETWORK',
        lastError: message,
      };
    }
  }
}
