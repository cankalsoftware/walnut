import { MutationCtx, QueryCtx } from '../_generated/server';
import { Doc } from '../_generated/dataModel';

declare const process: { env: Record<string, string | undefined> };

const GRID_STEP_DEG = 0.04;

/**
 * Reads configured server-side admin emails from Convex env vars (`ADMIN_EMAILS`
 * comma-separated, or legacy single `ADMIN_EMAIL`). Never hardcode personal emails.
 */
export function getConfiguredAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL ?? '';
  return raw
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Strictly checks admin elevation using only the verified Clerk JWT `identity`.
 * Requires `emailVerified === true` (never `!== false`) and configured env match.
 */
export function isVerifiedAdminIdentity(identity: {
  email?: string;
  emailVerified?: boolean;
}): boolean {
  if (identity.emailVerified !== true) {
    return false;
  }
  const normalizedEmail = (identity.email ?? '').trim().toLowerCase();
  if (!normalizedEmail) {
    return false;
  }
  return getConfiguredAdminEmails().includes(normalizedEmail);
}

export type ConvexAuthCtx = QueryCtx | MutationCtx;

/**
 * Normalizes a phone input string to international `+` format (`+<digits>`) and
 * strips any spaces, hyphens, or leading trunk `0` after a separator.
 */
export function normalizeE164Phone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error(
      'Enter your mobile number starting with + and your country code (e.g. +44 77… or +90 57…).'
    );
  }
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) {
    throw new Error(
      'Use only + and digits (e.g. +447712345678 or +905712345678).'
    );
  }
  if (!trimmed.startsWith('+')) {
    if (trimmed.startsWith('0')) {
      throw new Error(
        'Start with + and your country code, and remove the leading 0 (e.g. +44 77… or +90 57…). Tap ? for country codes.'
      );
    }
    throw new Error(
      'Start with + followed by your country code (e.g. +44 77… or +90 57…).'
    );
  }
  const sepIdx = trimmed.search(/[-\s]/);
  let digits: string;
  if (sepIdx > 0) {
    const countryDigits = trimmed.slice(1, sepIdx).replace(/\D/g, '');
    const localDigits = trimmed
      .slice(sepIdx + 1)
      .replace(/\D/g, '')
      .replace(/^0+/, '');
    if (!countryDigits || countryDigits.startsWith('0')) {
      throw new Error(
        'Country code cannot start with 0. Use + and your country code (e.g. +44 77… or +90 57…).'
      );
    }
    if (countryDigits.length > 4) {
      throw new Error(
        'Check your 1–4 digit country code after + (e.g. +44 77… or +90 57…).'
      );
    }
    if (!localDigits) {
      throw new Error(
        'Enter your phone number after the country code (e.g. +44 77… or +90 57…).'
      );
    }
    digits = `${countryDigits}${localDigits}`;
  } else {
    digits = trimmed.slice(1).replace(/\D/g, '');
    if (digits.startsWith('0')) {
      throw new Error(
        'Country code cannot start with 0. Use + and your country code (e.g. +44 77… or +90 57…).'
      );
    }
  }
  if (digits.length < 8 || digits.length > 15) {
    throw new Error(
      'Enter 8–15 digits including country code after + (e.g. +44 77… or +90 57…).'
    );
  }
  return `+${digits}`;
}

/**
 * Deterministically snaps coordinates to a ~4 km public spatial grid centroid
 * to support buyer distance sorting without exposing exact orchard locations.
 */
export function snapApproxCoords(
  lat?: number,
  lng?: number
): { approxLat?: number; approxLng?: number } {
  if (
    lat === undefined ||
    lng === undefined ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return {};
  }
  const snap = (val: number) =>
    Number((Math.round(val / GRID_STEP_DEG) * GRID_STEP_DEG).toFixed(4));
  return {
    approxLat: snap(lat),
    approxLng: snap(lng),
  };
}

/**
 * Computes a lowercase hex SHA-256 digest using Web Crypto (available in Convex runtime).
 */
export async function hashStringSha256(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Verifies Clerk JWT identity and ensures the caller's account is not banned.
 */
export async function requireSignedIn(ctx: ConvexAuthCtx): Promise<{
  identity: NonNullable<Awaited<ReturnType<ConvexAuthCtx['auth']['getUserIdentity']>>>;
  user: Doc<'users'> | null;
}> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error('Unauthorized: Clerk authentication required');
  }
  const user = await ctx.db
    .query('users')
    .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
    .first();

  if (user?.accountStatus === 'banned') {
    throw new Error('Forbidden: this account has been suspended by moderation.');
  }
  return { identity, user };
}

/**
 * Non-throwing admin verification for read queries that return `[]` to non-admins.
 */
export async function isAdminCaller(ctx: ConvexAuthCtx): Promise<boolean> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return false;

  const user = await ctx.db
    .query('users')
    .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
    .first();

  if (user?.role === 'admin') {
    return true;
  }
  return isVerifiedAdminIdentity(identity);
}

/**
 * Strictly enforces administrator privileges on server queries and mutations.
 */
export async function requireAdmin(ctx: ConvexAuthCtx) {
  const { identity, user } = await requireSignedIn(ctx);

  if (!(isVerifiedAdminIdentity(identity) || user?.role === 'admin')) {
    throw new Error('Forbidden: administrator permissions required');
  }
  return { identity, user };
}

/**
 * Ensures the caller has completed Marketplace onboarding (compulsory phone + accountType).
 */
export async function requireCompletedOnboarding(ctx: ConvexAuthCtx): Promise<{
  identity: NonNullable<Awaited<ReturnType<ConvexAuthCtx['auth']['getUserIdentity']>>>;
  user: Doc<'users'>;
}> {
  const { identity, user } = await requireSignedIn(ctx);
  if (!user || !user.phone || !user.accountType) {
    throw new Error(
      'Complete your mobile number and Producer/Wholesaler role setup in Account first.'
    );
  }
  if (user.accountStatus === 'suspended') {
    throw new Error('Account temporarily suspended by moderation.');
  }
  return { identity, user };
}

/**
 * Ensures a Wholesaler caller has completed their public buyer profile before contacting sellers.
 */
export async function requireCompletedWholesalerProfile(ctx: ConvexAuthCtx) {
  const { identity, user } = await requireCompletedOnboarding(ctx);
  const profile = await ctx.db
    .query('wholesalerProfiles')
    .withIndex('by_user', (q) => q.eq('userId', identity.subject))
    .first();

  if (!profile || !profile.isProfileComplete) {
    throw new Error(
      'Complete your Wholesaler Buyer Profile (company, phone, region, bio, and how you work) before contacting producers.'
    );
  }
  return { identity, user, profile };
}
