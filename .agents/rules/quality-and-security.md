# Quality, Testing & DevSecOps Security Rules

## 1. Agile / XP Quality
- **Verification Gate**: After any code edit, run the matching check(s) before declaring completion:
  - Mobile / Convex / Shared TS: `npm run typecheck` and `npm test`
  - Web Admin: `pnpm --prefix web-app run typecheck` and `pnpm --prefix web-app run build`
  - Python ML scripts: `python -m py_compile <modified_script.py>`
- **Test Coverage for Bug Fixes**: Any fix to offline sync, ownership, pricing, or tile/cache math must preserve or add unit tests in `tests/`.
- **Small-Batch Scope**: Keep patches scoped to the active story/ADR; avoid unrequested drive-by rewrites.

## 2. DevSecOps & Secret Hygiene
- **Zero Committed Secrets**: Never place API keys (`STRIPE_SECRET_KEY`, `AIza...`, `sk_live_`, Clerk secrets, Tuya secrets), passwords, PII, personal emails, or local workstation paths/usernames (`C:\Users\...`) into source files, `AGENTS.md`, `.agents/`, `docs/adrs/`, `docs/epic/`, or `docs/project-log.md`.
- **Client vs. Server Env Vars**: Only non-secret client keys may use `EXPO_PUBLIC_` or `VITE_` prefixes. Never query server/admin secrets from unauthenticated public Convex queries.
- **Authoritative Server Computation**: Mutations creating financial/commerce records (`convex/shop.ts` `createOrder`), marketplace offers, or moderation actions (`convex/marketplace.ts`) MUST derive prices and check auth/ownership server-side.

## 3. Supply Chain & Dependency Hygiene
- Reuse installed dependencies (`expo-camera`, `expo-sqlite`, `convex`, `@clerk/expo`) before introducing new packages.
- Confirm explicit user approval and verify lockfiles / run `npm audit` or `pnpm audit` when adding external packages.

## 4. OWASP & Agentic Security Gate (`ASI02` / `ASI04`)
- Run `"Check OWASP"` (`bootstrap-project-agents` read-only audit) before releasing changes to auth, Clerk JWT config, Convex mutations, checkout/shop flows, external fetchers, or `.agents/` scripts.
- Treat `.agents/skills/`, `backend/yolo/` scripts, and external dataset downloaders as executable code; require explicit human approval before triggering live external side effects (production EAS builds, remote deployments, external dataset downloads, or Stripe live charges).
- **Local ML Worker Auth & CORS (`backend/server.py`)**: Keep `ADMIN_WORKER_TOKEN` enforced via `x-admin-token` / `x-worker-token` / `Bearer` header verification on all non-health routes whenever set, and maintain an explicit CORS origin allowlist (`ALLOWED_CORS_ORIGINS` defaulting to `walnut.pinarlik.com` + localhost dev ports — never `allow_origins=["*"]`).

## 5. Pre-Release & PR Hygiene Checklist
- **Diff & Secret Hygiene**: Review `git status -s` and `git diff --stat`; verify `.env.local`, `.env`, signing keystores, `*.pt` / raw datasets, and unshared local `docs/*.md` files are never staged (only `docs/adrs/`, `docs/epic/`, `docs/project-log.md`, and `docs/ai-customizations-guide.md` are tracked from `docs/`).
- **Release Gate Checks**: Confirm `weights/manifest.json` accurately reflects exported `.tflite` weights (`ready` & `fallbackSimulation`), and verify `web-app/index.html` retains `noindex, nofollow`.
- **Full Verification Suite**: Pass `npm run typecheck`, `npm test`, `pnpm --prefix web-app run typecheck`, `pnpm --prefix web-app run build`, and `python -m py_compile backend/server.py backend/yolo/scripts/export_weights.py`.
- **Commit Summaries & Post-Deploy**: Use the global `github-deploy-summary` skill for commit/PR summaries, trigger IndexNow from the companion site deployment pipeline if `pinarlik.com/walnutIQ` pages change, and record milestones in `docs/project-log.md`.
