import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { requireSignedIn } from './lib/auth';

const quadrantValidator = v.object({
  quadrantId: v.string(),
  allocatedTrees: v.optional(v.number()),
  sampledTreeLabel: v.string(),
  scannedNutsPerTree: v.number(),
  estimatedWeightKgPerTree: v.number(),
  note: v.string(),
  evidenceStorageIds: v.optional(v.array(v.id('_storage'))),
  updatedAtMs: v.number(),
});

export const listMyOrchardFields = query({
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
    return await ctx.db
      .query('orchardFields')
      .withIndex('by_user', (q) => q.eq('userId', identity.subject))
      .collect();
  },
});

export const upsertOrchardField = mutation({
  args: {
    localFieldId: v.string(),
    name: v.string(),
    variety: v.string(),
    plantedYear: v.number(),
    treeCount: v.number(),
    areaHectares: v.number(),
    canopyDensity: v.union(
      v.literal('open'),
      v.literal('standard'),
      v.literal('dense')
    ),
    seasonYear: v.number(),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    treeSpacingMeters: v.optional(v.number()),
    boundaryPins: v.optional(
      v.array(
        v.object({
          latitude: v.number(),
          longitude: v.number(),
          label: v.optional(v.string()),
        })
      )
    ),
    fieldNote: v.optional(v.string()),
    quadrants: v.array(quadrantValidator),
  },
  handler: async (ctx, args) => {
    const { identity } = await requireSignedIn(ctx);

    if (args.name.trim().length < 1 || args.name.trim().length > 120) {
      throw new Error('Field name must be between 1 and 120 characters.');
    }
    if (args.variety.trim().length > 80) {
      throw new Error('Variety name must be 80 characters or fewer.');
    }
    if ((args.fieldNote?.length ?? 0) > 1000) {
      throw new Error('Field note must be 1000 characters or fewer.');
    }
    if ((args.boundaryPins?.length ?? 0) > 50) {
      throw new Error('Maximum 50 boundary pins allowed per orchard field.');
    }
    if (args.quadrants.length > 16) {
      throw new Error('Maximum 16 quadrants allowed per orchard field.');
    }

    const fieldWithSameId = await ctx.db
      .query('orchardFields')
      .withIndex('by_local_field_id', (q) =>
        q.eq('localFieldId', args.localFieldId)
      )
      .first();

    if (fieldWithSameId && fieldWithSameId.userId !== identity.subject) {
      throw new Error(
        'OWNERSHIP_REJECTED: Each orchard field can only be attached to one grower.'
      );
    }

    const existing =
      fieldWithSameId && fieldWithSameId.userId === identity.subject
        ? fieldWithSameId
        : null;

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        ...args,
        updatedAtMs: now,
      });
      return { id: existing._id, updated: true };
    }

    const id = await ctx.db.insert('orchardFields', {
      userId: identity.subject,
      ...args,
      updatedAtMs: now,
    });
    return { id, updated: false };
  },
});

export const generateEvidenceUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireSignedIn(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const attachQuadrantEvidence = mutation({
  args: {
    localFieldId: v.string(),
    quadrantId: v.string(),
    storageId: v.id('_storage'),
  },
  handler: async (ctx, args) => {
    const { identity } = await requireSignedIn(ctx);

    const existing = await ctx.db
      .query('orchardFields')
      .withIndex('by_user_and_local_id', (q) =>
        q.eq('userId', identity.subject).eq('localFieldId', args.localFieldId)
      )
      .first();

    if (!existing) {
      throw new Error('Field record not found');
    }

    const nextQuadrants = existing.quadrants.map((q) =>
      q.quadrantId === args.quadrantId
        ? {
            ...q,
            evidenceStorageIds: [...(q.evidenceStorageIds ?? []), args.storageId],
            updatedAtMs: Date.now(),
          }
        : q
    );

    await ctx.db.patch(existing._id, {
      quadrants: nextQuadrants,
      updatedAtMs: Date.now(),
    });

    return { attached: true, storageId: args.storageId };
  },
});
