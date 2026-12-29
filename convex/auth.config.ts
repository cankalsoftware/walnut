/**
 * Clerk + Convex Authentication Configuration (OWASP-02 Hardened)
 * Fails closed unless `CLERK_JWT_ISSUER_DOMAIN` (or comma-separated
 * `CLERK_JWT_ISSUER_DOMAINS`) is explicitly configured in the Convex deployment.
 * Never hardcode development Clerk issuers in production config.
 */
declare const process: { env: Record<string, string | undefined> };

const configuredIssuers = (
  process.env.CLERK_JWT_ISSUER_DOMAINS ||
  process.env.CLERK_JWT_ISSUER_DOMAIN ||
  ''
)
  .split(',')
  .map((domain) => domain.trim())
  .filter(Boolean);

export default {
  providers: configuredIssuers.map((domain) => ({
    domain,
    applicationID: 'convex',
  })),
};
