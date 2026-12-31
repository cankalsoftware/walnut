/**
 * Content: Admin-assisted password recovery endpoints for field growers who sign in
 * with a mobile number and cannot access offline backup codes.
 * Requests are auto-approved for Admin triage only (`autoApprovedForAdmin: true`,
 * `status: 'queued_for_admin'`) — never self-approved for unauthenticated callers.
 * Functions: requestAdminPasswordReset, listAdminPasswordResetRequests,
 * updatePasswordResetRequestStatus
 */
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { normalizeE164Phone, requireAdmin } from './lib/auth';

const DEDUPE_WINDOW_MS = 15 * 60 * 1000;
const MAX_NOTE_LENGTH = 240;

const resetStatusValidator = v.union(
  v.literal('queued_for_admin'),
  v.literal('in_progress'),
  v.literal('resolved'),
  v.literal('dismissed')
);

/**
 * Public unauthenticated intake mutation.
 * Never reveals whether an account exists for the supplied mobile number.
 */
export const requestAdminPasswordReset = mutation({
  args: {
    phone: v.string(),
    channel: v.union(v.literal('in_app'), v.literal('whatsapp')),
    requesterNote: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ ok: true; alreadyQueued: boolean }> => {
    const phone = normalizeE164Phone(args.phone);
    const trimmedNote = (args.requesterNote ?? '')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, MAX_NOTE_LENGTH);
    const now = Date.now();

    const recentRows = await ctx.db
      .query('passwordResetRequests')
      .withIndex('by_phone_created', (q) =>
        q.eq('phone', phone).gte('createdAtMs', now - DEDUPE_WINDOW_MS)
      )
      .collect();

    const activeDuplicate = recentRows.find(
      (row) =>
        row.status === 'queued_for_admin' || row.status === 'in_progress'
    );
    if (activeDuplicate) {
      return { ok: true, alreadyQueued: true };
    }

    const matchedUser = await ctx.db
      .query('users')
      .withIndex('by_phone', (q) => q.eq('phone', phone))
      .first();

    await ctx.db.insert('passwordResetRequests', {
      phone,
      ...(trimmedNote ? { requesterNote: trimmedNote } : {}),
      channel: args.channel,
      ...(matchedUser ? { matchedUserId: matchedUser.clerkId } : {}),
      ...(matchedUser?.displayName
        ? { matchedDisplayName: matchedUser.displayName }
        : {}),
      accountFound: Boolean(matchedUser),
      autoApprovedForAdmin: true,
      status: 'queued_for_admin',
      createdAtMs: now,
    });

    return { ok: true, alreadyQueued: false };
  },
});

/**
 * Admin-only queue listing sorted newest first.
 */
export const listAdminPasswordResetRequests = query({
  args: {
    status: v.optional(resetStatusValidator),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const rows = args.status
      ? await ctx.db
          .query('passwordResetRequests')
          .withIndex('by_status_created', (q) => q.eq('status', args.status!))
          .collect()
      : await ctx.db.query('passwordResetRequests').collect();

    return rows.slice().sort((a, b) => b.createdAtMs - a.createdAtMs);
  },
});

/**
 * Admin-only triage update for password recovery requests.
 */
export const updatePasswordResetRequestStatus = mutation({
  args: {
    requestId: v.id('passwordResetRequests'),
    status: v.union(
      v.literal('in_progress'),
      v.literal('resolved'),
      v.literal('dismissed')
    ),
    adminNotes: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ ok: true }> => {
    const { identity } = await requireAdmin(ctx);
    const trimmedNotes = (args.adminNotes ?? '').trim().slice(0, 500);

    await ctx.db.patch(args.requestId, {
      status: args.status,
      ...(trimmedNotes ? { adminNotes: trimmedNotes } : {}),
      resolvedByAdminId: identity.subject,
      resolvedAtMs: Date.now(),
    });

    return { ok: true };
  },
});
