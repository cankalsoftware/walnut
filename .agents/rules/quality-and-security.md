# Quality, Testing & DevSecOps Security Rules

## 1. Agile / XP Quality
- **Verification Gate**: After any code edit, run the matching check(s) before declaring completion:
  - Mobile / Convex / Shared TS: `npm run typecheck`, `npm test`, `npm run arch:check`, or `npm run test:all`
  - Python domain contracts: `npm run test:python` and `python -m py_compile backend/__init__.py backend/domain/__init__.py backend/domain/contracts.py`
- **Test Coverage for Bug Fixes**: Any fix to offline sync, ownership, pricing, or tile/cache math must preserve or add unit tests in `tests/`.
- **Small-Batch Scope**: Keep patches scoped to the active story/ADR; avoid unrequested drive-by rewrites.

## 2. DevSecOps & Secret Hygiene
- **Zero Committed Secrets**: Never place API keys (`STRIPE_SECRET_KEY`, `AIza...`, `sk_live_`, Clerk secrets, Tuya secrets), passwords, PII, personal emails, or local workstation paths/usernames (`C:\Users\...`) into source files, `AGENTS.md`, `.agents/`, `docs/adrs/`, `docs/epic/`, or `docs/project-log.md`.
- **Agent File-Read Boundary**: Terminal sandboxing alone does **not** block built-in `read_file`. Configure explicit workspace **Deny rules** for `.env*` (excluding `.env.example`), `*.keystore`, `*.jks`, and `*.pem`, and never inspect `.env.local`.
- **Client vs. Server Env Vars**: Only non-secret client keys may use `EXPO_PUBLIC_` or `VITE_` prefixes. Never query server/admin secrets from unauthenticated public Convex queries.
- **Authoritative Server Computation**: Mutations creating financial/commerce records (`convex/shop.ts` `createOrder`), marketplace offers, or moderation actions (`convex/marketplace.ts`) MUST derive prices and check auth/ownership server-side.

## 3. Supply Chain & Dependency Hygiene
- Reuse installed dependencies (`expo-camera`, `expo-sqlite`, `convex`, `@clerk/expo`) before introducing new packages.
- Confirm explicit user approval and verify lockfiles / run `npm audit` or `pnpm audit` when adding external packages.

## 4. OWASP & Agentic Security Gate (`ASI02` / `ASI04`)
- Run `"Check OWASP"` (`bootstrap-project-agents` read-only audit) before releasing changes to auth, Clerk JWT config, Convex mutations, checkout/shop flows, external fetchers, or `.agents/` scripts.
- Treat `.agents/skills/` and external scripts/downloaders as executable code; require explicit human approval before triggering live external side effects (production EAS builds, remote deployments, or Stripe live charges).

## 5. Pre-Release & PR Hygiene Checklist
- **Diff & Secret Hygiene**: Review `git status -s` and `git diff --stat`; verify `.env.local`, `.env`, signing keystores, `*.pt`, generated `docs/test-results/*` / `docs/security-results/*` (only `.gitkeep` tracked) / `.stryker-tmp/`, and unshared local `docs/*.md` files are never staged (only `docs/adrs/`, `docs/architecture/`, `docs/personas/`, `docs/ux/`, `docs/testing/`, `docs/security/`, `docs/egm/`, `docs/deployment/`, `docs/transition/`, `docs/epic/`, `docs/project-log.md`, and `docs/ai-customizations-guide.md` are tracked from `docs/`).
- **Release Gate Checks**: Confirm `weights/manifest.json` accurately reflects exported `.tflite` weights (`ready` & `fallbackSimulation`), and review `docs/testing/gate-05-quality-readiness-signoff.md`.
- **Full Verification Suite**: Pass `npm run test:all` (covers `typecheck`, Convex `tsc`, `5×` determinism, `test:python`, and `arch:check`), plus targeted `npm run test:mutation` and `npm audit --omit=dev`.
- **Commit Summaries & Post-Deploy**: Use the global `github-deploy-summary` skill for commit/PR summaries and record milestones in `docs/project-log.md`.
