# Runbook 04: Secret & Token Rotation Procedure

**Severity:** `Routine / SEV-1 on suspected leak` | **Owner:** Engineering Maintainer | **Last Verified:** `Pending Execution`

> **Security Rule**: This runbook lists **environment variable names only** — never paste keys, tokens, or personal emails into Git, logs, or chat.

## 1. Secret & Config Inventory (Names Only)

| Env Var Name | Location | Rotation Trigger |
| :--- | :--- | :--- |
| `CLERK_SECRET_KEY` | Convex Dashboard (`convex/users.ts`) | Suspected leak or quarterly rotation |
| `CLERK_JWT_ISSUER_DOMAIN` / `CLERK_JWT_ISSUER_DOMAINS` | Convex Dashboard (`convex/auth.config.ts`) | Clerk instance migration |
| `ADMIN_EMAILS` | Convex Dashboard (`convex/lib/auth.ts`) | Admin role change |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | EAS / `.env.local` (public client key) | Clerk instance rotation |
| `EXPO_PUBLIC_CONVEX_URL` | EAS / `.env.local` (public client URL) | Convex deployment migration |
| `EXPO_TOKEN` | GitHub Actions / local EAS CLI secret | Contributor offboarding / suspected leak |
| `CONVEX_DEPLOY_KEY` | GitHub Actions / CI secret | Contributor offboarding / suspected leak |
| `VERCEL_TOKEN` | Companion `walnutIQ-Web-app` CI secret | Contributor offboarding / suspected leak |

## 2. Rotation Steps
1. Generate the replacement token/key in the upstream provider dashboard (Clerk, Convex, Expo, or Vercel).
2. Update the secret in the target vault (**Convex Dashboard**, **EAS Secrets**, **GitHub Repo Secrets**) — **never** inside `.env.example` or committed source files.
3. For `EXPO_PUBLIC_*` changes, trigger a new EAS build for pilot testers.
4. Revoke the **old** token only after verifying sign-in, sync (`syncSingleOfflineRecord`), and `listMyHarvestBatches` succeed with the new value.
5. Run local hygiene verification:
```powershell
git status -s
npm run test:all
```

## 3. Escalation & KCS v6 Update
- On suspected secret exposure in Git history, treat the key as compromised, rotate immediately, and record the incident in `docs/project-log.md`.
- **KCS v6 trigger:** Keep Table 1 synchronized whenever `.env.example` changes.
