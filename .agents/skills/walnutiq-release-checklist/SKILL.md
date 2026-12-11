---
name: walnutiq-release-checklist
description: Pre-release hygiene, security, verification, and commit summary checklist for WalnutIQ mobile, Convex, and web-app changes.
---

# WalnutIQ Release Checklist

Follow this workflow before preparing any PR, commit, or Google Play / Vercel release candidate:

1. **Diff & Secret Review**:
   - Run `git status -s` and `git diff --stat`.
   - Confirm `.env.local`, `.env`, signing keystores, `*.pt` / raw datasets, and unshared local `docs/*.md` files are NOT staged.
   - Confirm only intended exceptions (`docs/adrs/`, `docs/epic/`, `docs/project-log.md`, `docs/ai-customizations-guide.md`) appear from `docs/`.
2. **Release-Gate & Safety Checks**:
   - Verify `weights/manifest.json` accurately reflects exported `.tflite` files (`ready` & `fallbackSimulation`).
   - Run `"Check OWASP"` (`bootstrap-project-agents` read-only audit) if auth, Clerk JWT config, Convex mutations (`sync.ts`, `shop.ts`, `orchardFields.ts`, `marketplace.ts`), or dependencies changed.
   - Verify `web-app/index.html` retains `noindex, nofollow` (Admin Portal stays non-indexed).
3. **Full Verification Suite**:
   - `npm run typecheck`
   - `npm test`
   - `pnpm --prefix web-app run typecheck`
   - `pnpm --prefix web-app run build`
   - `python -m py_compile backend/yolo/scripts/export_weights.py`
4. **GitHub Commit / PR Summary**:
   - Draft Conventional Commits title (`feat(...)`, `fix(...)`, `docs(...)`), `## Summary`, `## Changed Files`, and exact `## Verification` outputs observed.
5. **Post-Deploy / Marketing Sync**:
   - When companion marketing pages on `pinarlik.com/walnutIQ` change, trigger IndexNow from the companion site deployment pipeline and record milestones in `docs/project-log.md`.
