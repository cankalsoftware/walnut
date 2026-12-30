/**
 * Clerk + Convex Authentication Configuration (OWASP-02 Hardened)
 * Fails closed unless `CLERK_JWT_ISSUER_DOMAIN` (single URL or comma-separated
 * issuer URLs) is explicitly configured in the Convex deployment.
 * Note: Convex requires every `process.env.*` key referenced in `auth.config.ts`
 * to be set in the deployment environment, so do not reference optional fallback keys here.
 * Never hardcode development Clerk issuers in production config.
 */
declare const process: { env: Record<string, string | undefined> };

const configuredIssuers = (process.env.CLERK_JWT_ISSUER_DOMAIN || '')
  .split(',')
  .map((domain) => domain.trim())
  .filter(Boolean);

export default {
  providers: configuredIssuers.map((domain) => ({
    domain,
    applicationID: 'convex',
  })),
};
