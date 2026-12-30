# Portable Self-Hosting Reference Blueprint (`Coolify` / `Docker Compose` / `Render`)

> **Reference Pattern Only — No Live VPS Connected**  
> No production VPS, Coolify server, or Render service is connected to this repository. `WalnutIQ` runs as an Expo mobile app built via EAS (`eas.json`) backed by Convex Cloud and Clerk Auth (the companion web admin portal lives in a separate repository).

## Files

| File | Purpose |
| :--- | :--- |
| [docker-compose.yml](./docker-compose.yml) | Hardened non-root, read-only container reference using an explicit pinned image version (zero `:latest` tags) |
| [coolify.example.env](./coolify.example.env) | Placeholder-only environment variable template (zero real secrets) |
| [render.example.yaml](./render.example.yaml) | Portable Render Blueprint reference with `sync: false` for all secrets |

## Mandatory Hardening Before Any Live VPS Activation
1. Replace the versioned Docker base tag in `docker-compose.yml` (`node:22.14.0-alpine3.21`) with a verified immutable image digest (`node:22.14.0-alpine3.21@sha256:<VERIFIED_DIGEST>`) obtained from Docker Hub / registry inspection.
2. Inject all secrets exclusively through the Coolify/Render secret vault — never commit populated `.env` files.
3. Confirm commercial DPAs (UK GDPR / KVKK) and `CLERK_JWT_ISSUER_DOMAIN` / `ADMIN_EMAILS` values match the target staging or production Convex deployment.
4. Keep `EXPO_PUBLIC_LAUNCH_RING=phase1` until `ADR-003` / `ADR-004` promotion approval is recorded.
