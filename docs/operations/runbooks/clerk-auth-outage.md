# Runbook: Clerk Auth Outage & Offline Fallback Triage (`WalnutIQ`)

> **Severity:** `SEV-2` *(sign-in / JWT validation degraded)* | `SEV-1` *(confirmed auth bypass)*  
> **Key Code Anchors:** [convex/auth.config.ts](../../../convex/auth.config.ts) · [convex/lib/auth.ts](../../../convex/lib/auth.ts) · [convex/passwordReset.ts](../../../convex/passwordReset.ts) · [src/providers/ConvexClerkProvider.tsx](../../../src/providers/ConvexClerkProvider.tsx) · [src/domain/auth/authValidation.ts](../../../src/domain/auth/authValidation.ts)  
> **Cross-Link:** [docs/transition/runbooks/03-dependency-outage-triage.md](../../transition/runbooks/03-dependency-outage-triage.md)

---

## 1. Expected Fail-Closed & Offline Behavior
- `convex/auth.config.ts` references **only** `CLERK_JWT_ISSUER_DOMAIN` (supports single or comma-separated issuer URLs) and fails closed if unset — never add fallback dev issuers.
- During a Clerk outage, signed-out / `AUTH_EXPIRED` growers keep recording offline orchard data locally in SQLite WAL (`ADR-001` / `ADR-005`). Zero local rows are deleted without confirmed server `SYNCED` ACK.
- Mobile-number accounts map `+<countrycode><number>` to Clerk username `phone_<digits>`; `saveAccountSettings` calls Clerk `user.update({ username })` **only** when a `phone_`-registered account actually changes its mobile number (preventing false reverification errors on role switches).

---

## 2. Step 1 — Read-Only Status & JWKS Check
**Windows PowerShell 5.1:**
```powershell
# 1. Verify required env var NAME exists in Convex (never print/commit secret values)
npx convex env list

# 2. Read-only JWKS fetch using your public Clerk issuer domain (non-secret URL)
# Replace <CLERK_ISSUER_DOMAIN> with the public issuer host from Clerk Dashboard
$issuer = 'https://<CLERK_ISSUER_DOMAIN>'
Invoke-RestMethod -Uri "$issuer/.well-known/jwks.json" -TimeoutSec 8 | Select-Object -ExpandProperty keys | Measure-Object | Select-Object Count
```

**Linux / macOS:**
```bash
curl -fsS --max-time 8 "https://<CLERK_ISSUER_DOMAIN>/.well-known/jwks.json" | head -c 300
```

- **Expected Healthy Signal:** HTTP `200` returning JSON `{ "keys": [ ... ] }` with `Count >= 1`.
- **Also verify manually in browser:** Official Clerk status page for active auth/API incidents.

---

## 3. Step 2 — Check Common Repo Config Causes
1. **Unset `CLERK_JWT_ISSUER_DOMAIN` in Convex:** Fails Convex deploy/auth (`auth.config.ts` strict env check). Human sets via Convex Dashboard (do not commit value).
2. **Admin `403` / Missing Access:** Confirm `ADMIN_EMAILS` is configured in Convex Dashboard **and** the operator's Clerk email satisfies `identity.emailVerified === true` (`convex/lib/auth.ts`).
3. **15-Char Password Rejection on Sign-Up:** App enforces `MIN_AUTH_PASSWORD_LENGTH = 8`; verify Clerk Dashboard password policy matches `8` characters minimum.
4. **Forgot-Password Queue Backlogged:** Triage `passwordResetRequests` via `listAdminPasswordResetRequests` (`convex/passwordReset.ts`) once Clerk admin auth is healthy.

---

## 4. Step 3 — Graceful Offline Fallback & Escalation
- If Clerk is experiencing an upstream outage:
  1. Do **not** disable `convex/auth.config.ts`, `requireSignedIn`, or `requireAdmin`.
  2. Notify pilot testers via plain-language note: *"Sign-in is temporarily unavailable. Keep logging harvests offline — records remain safely saved on your device in SQLite until cloud sign-in resumes."*
  3. Pause outbound sync retries only if needed via `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED=false` ([offline-sync-backlog-check.md](./offline-sync-backlog-check.md)).
  4. Escalate to **Engineering Maintainer** -> **Clerk Support** (include UTC timestamps and public Request IDs only — zero tokens/phones/emails).
