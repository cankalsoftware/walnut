import { mutation, MutationCtx, query } from './_generated/server';
import { v } from 'convex/values';
import { assertValidOptionalHarvestMoisturePct } from '../src/domain/contracts/moisture';

export type OfflineSyncRecordType =
  | 'YOLO_SCAN'
  | 'CARE_LOG'
  | 'TUYA_SENSOR_SNAPSHOT'
  | 'HARVEST_BATCH';

export interface OfflineSyncItem {
  localRecordId: string;
  recordType: OfflineSyncRecordType;
  title: string;
  sizeKb: number;
  createdAtMs: number;
  orchardFieldId?: string;
  payloadJson?: string;
  payloadHash?: string;
}

export interface SyncAckResult {
  localRecordId: string;
  syncStatus: 'SYNCED';
  syncedAtMs: number;
  serverRecordId?: string;
  deduplicated?: boolean;
}

const offlineSyncItemValidator = v.object({
  localRecordId: v.string(),
  recordType: v.union(
    v.literal('YOLO_SCAN'),
    v.literal('CARE_LOG'),
    v.literal('TUYA_SENSOR_SNAPSHOT'),
    v.literal('HARVEST_BATCH')
  ),
  title: v.string(),
  sizeKb: v.number(),
  createdAtMs: v.number(),
  orchardFieldId: v.optional(v.string()),
  payloadJson: v.optional(v.string()),
  payloadHash: v.optional(v.string()),
});

/**
 * Pure helper kept for local unit formatting of sync acknowledgment payloads.
 */
export function buildSyncAcknowledgments(
  items: OfflineSyncItem[],
  syncedAtMs: number = Date.now()
): SyncAckResult[] {
  return items.map((item) => ({
    localRecordId: item.localRecordId,
    syncStatus: 'SYNCED',
    syncedAtMs,
  }));
}

function parseOptionalJson(payloadJson?: string): Record<string, unknown> | null {
  if (!payloadJson || !payloadJson.trim()) {
    return null;
  }
  try {
    const parsed = JSON.parse(payloadJson) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    throw new Error('PERMANENT_VALIDATION: Invalid JSON in offline record payload.');
  }
}

async function assertSingleGrowerFieldOwnership(
  ctx: MutationCtx,
  userId: string,
  orchardFieldId?: string
): Promise<void> {
  if (!orchardFieldId || !orchardFieldId.trim()) {
    return;
  }
  const existingField = await ctx.db
    .query('orchardFields')
    .withIndex('by_local_field_id', (q) => q.eq('localFieldId', orchardFieldId))
    .first();

  if (existingField && existingField.userId !== userId) {
    throw new Error(
      `OWNERSHIP_REJECTED: Field "${orchardFieldId}" is attached to a different grower.`
    );
  }
}

async function syncOneRecordForUser(
  ctx: MutationCtx,
  userId: string,
  item: OfflineSyncItem,
  syncedAtMs: number
): Promise<SyncAckResult> {
  if (!item.localRecordId.trim()) {
    throw new Error('PERMANENT_VALIDATION: localRecordId is required.');
  }

  await assertSingleGrowerFieldOwnership(ctx, userId, item.orchardFieldId);
  const payload = parseOptionalJson(item.payloadJson);

  if (item.recordType === 'HARVEST_BATCH') {
    const existing = await ctx.db
      .query('harvestBatches')
      .withIndex('by_user_and_local_record_id', (q) =>
        q.eq('userId', userId).eq('localRecordId', item.localRecordId)
      )
      .first();

    if (existing) {
      return {
        localRecordId: item.localRecordId,
        syncStatus: 'SYNCED',
        syncedAtMs: existing.syncedAtMs,
        serverRecordId: String(existing._id),
        deduplicated: true,
      };
    }

    const weightKg = Number(payload?.weightKg);
    const lotCode =
      typeof payload?.lotCode === 'string' && payload.lotCode.trim()
        ? payload.lotCode.trim()
        : item.title.trim();
    const variety =
      typeof payload?.variety === 'string' && payload.variety.trim()
        ? payload.variety.trim()
        : 'Chandler';

    if (!Number.isFinite(weightKg) || weightKg <= 0) {
      throw new Error(
        'PERMANENT_VALIDATION: Harvest batch must provide positive weightKg.'
      );
    }

    const moisturePct = assertValidOptionalHarvestMoisturePct(
      payload?.moisturePct,
      'PERMANENT_VALIDATION'
    );

    const insertedId = await ctx.db.insert('harvestBatches', {
      userId,
      localRecordId: item.localRecordId,
      orchardFieldId: item.orchardFieldId,
      lotCode,
      variety,
      weightKg,
      moisturePct,
      hullSplitPct:
        typeof payload?.hullSplitPct === 'number'
          ? payload.hullSplitPct
          : undefined,
      notes: typeof payload?.notes === 'string' ? payload.notes : undefined,
      payloadHash: item.payloadHash,
      capturedAtMs: item.createdAtMs,
      syncedAtMs,
    });

    return {
      localRecordId: item.localRecordId,
      syncStatus: 'SYNCED',
      syncedAtMs,
      serverRecordId: String(insertedId),
      deduplicated: false,
    };
  }

  if (item.recordType === 'YOLO_SCAN') {
    const existing = await ctx.db
      .query('yoloScans')
      .withIndex('by_user_and_local_record_id', (q) =>
        q.eq('userId', userId).eq('localRecordId', item.localRecordId)
      )
      .first();

    if (existing) {
      return {
        localRecordId: item.localRecordId,
        syncStatus: 'SYNCED',
        syncedAtMs: existing.syncedAtMs,
        serverRecordId: String(existing._id),
        deduplicated: true,
      };
    }

    const modeRaw = payload?.mode;
    const mode =
      modeRaw === 'ground' || modeRaw === 'growth' ? modeRaw : 'canopy';
    const insertedId = await ctx.db.insert('yoloScans', {
      userId,
      localRecordId: item.localRecordId,
      orchardFieldId: item.orchardFieldId,
      treeId:
        typeof payload?.treeId === 'string' && payload.treeId.trim()
          ? payload.treeId.trim()
          : 'orchard-default',
      mode,
      detectedCount:
        typeof payload?.detectedCount === 'number' ? payload.detectedCount : 0,
      hullSplitCount:
        typeof payload?.hullSplitCount === 'number' ? payload.hullSplitCount : 0,
      estimatedTotalNuts:
        typeof payload?.estimatedTotalNuts === 'number'
          ? payload.estimatedTotalNuts
          : 0,
      estimatedWeightKg:
        typeof payload?.estimatedWeightKg === 'number'
          ? payload.estimatedWeightKg
          : 0,
      avgDiameterMm:
        typeof payload?.avgDiameterMm === 'number'
          ? payload.avgDiameterMm
          : undefined,
      capturedAtMs: item.createdAtMs,
      syncedAtMs,
    });

    return {
      localRecordId: item.localRecordId,
      syncStatus: 'SYNCED',
      syncedAtMs,
      serverRecordId: String(insertedId),
      deduplicated: false,
    };
  }

  if (item.recordType === 'CARE_LOG') {
    const existing = await ctx.db
      .query('careLogs')
      .withIndex('by_user_and_local_record_id', (q) =>
        q.eq('userId', userId).eq('localRecordId', item.localRecordId)
      )
      .first();

    if (existing) {
      return {
        localRecordId: item.localRecordId,
        syncStatus: 'SYNCED',
        syncedAtMs: existing.syncedAtMs,
        serverRecordId: String(existing._id),
        deduplicated: true,
      };
    }

    const catRaw = payload?.category;
    const category =
      catRaw === 'pruning' ||
      catRaw === 'feeding' ||
      catRaw === 'harvest' ||
      catRaw === 'winter'
        ? catRaw
        : 'watering';

    const insertedId = await ctx.db.insert('careLogs', {
      userId,
      localRecordId: item.localRecordId,
      orchardFieldId: item.orchardFieldId,
      category,
      title: item.title,
      notes: typeof payload?.notes === 'string' ? payload.notes : undefined,
      completed:
        typeof payload?.completed === 'boolean' ? payload.completed : true,
      loggedAtMs: item.createdAtMs,
      syncedAtMs,
    });

    return {
      localRecordId: item.localRecordId,
      syncStatus: 'SYNCED',
      syncedAtMs,
      serverRecordId: String(insertedId),
      deduplicated: false,
    };
  }

  const existingSnapshot = await ctx.db
    .query('tuyaSensorSnapshots')
    .withIndex('by_user_and_local_record_id', (q) =>
      q.eq('userId', userId).eq('localRecordId', item.localRecordId)
    )
    .first();

  if (existingSnapshot) {
    return {
      localRecordId: item.localRecordId,
      syncStatus: 'SYNCED',
      syncedAtMs: existingSnapshot.syncedAtMs,
      serverRecordId: String(existingSnapshot._id),
      deduplicated: true,
    };
  }

  const insertedId = await ctx.db.insert('tuyaSensorSnapshots', {
    userId,
    localRecordId: item.localRecordId,
    orchardFieldId: item.orchardFieldId,
    sensorNodeId:
      typeof payload?.sensorNodeId === 'string'
        ? payload.sensorNodeId
        : 'tuya-field-node',
    category:
      typeof payload?.category === 'string' ? payload.category : 'soil',
    label: item.title,
    valueDisplay:
      typeof payload?.valueDisplay === 'string'
        ? payload.valueDisplay
        : 'Synced',
    subValueDisplay:
      typeof payload?.subValueDisplay === 'string'
        ? payload.subValueDisplay
        : `${item.sizeKb} KB`,
    recordedAtMs: item.createdAtMs,
    syncedAtMs,
  });

  return {
    localRecordId: item.localRecordId,
    syncStatus: 'SYNCED',
    syncedAtMs,
    serverRecordId: String(insertedId),
    deduplicated: false,
  };
}

async function requireActiveSyncUser(ctx: MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error('AUTH_EXPIRED: Sign in required to sync offline records');
  }
  const user = await ctx.db
    .query('users')
    .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
    .first();
  if (user?.accountStatus === 'banned') {
    throw new Error('Forbidden: this account has been suspended by moderation.');
  }
  return identity;
}

/**
 * ADR-001 Primary Sequential Sync Endpoint:
 * Persists ONE local offline record for the authenticated single grower using
 * compound `(userId, localRecordId)` idempotency and returns an individual ACK.
 */
export const syncSingleOfflineRecord = mutation({
  args: {
    item: offlineSyncItemValidator,
  },
  handler: async (ctx, args): Promise<SyncAckResult> => {
    const identity = await requireActiveSyncUser(ctx);
    return await syncOneRecordForUser(ctx, identity.subject, args.item, Date.now());
  },
});

/**
 * ADR-005 Authoritative Cloud Export Query (EP-05):
 * Returns the authenticated grower's synced `harvestBatches` in chronological FIFO order
 * so CSV exports read exclusively from the cloud database (never mixing local rows).
 */
export const listMyHarvestBatches = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .first();
    if (user?.accountStatus === 'banned') {
      return [];
    }
    const rows = await ctx.db
      .query('harvestBatches')
      .withIndex('by_user', (q) => q.eq('userId', identity.subject))
      .collect();
    return rows
      .slice()
      .sort((a, b) => a.capturedAtMs - b.capturedAtMs)
      .map((row) => ({
        localRecordId: row.localRecordId,
        lotCode: row.lotCode,
        orchardFieldId: row.orchardFieldId,
        variety: row.variety,
        weightKg: row.weightKg,
        moisturePct: row.moisturePct,
        hullSplitPct: row.hullSplitPct,
        notes: row.notes,
        capturedAtMs: row.capturedAtMs,
        syncedAtMs: row.syncedAtMs,
      }));
  },
});
