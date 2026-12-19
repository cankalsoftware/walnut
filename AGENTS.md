# WalnutIQ (`walnutiq-tree-care-ai-count`) — Agent Golden-Path Guide

## 1. Platform Overview & Stack
WalnutIQ is a 4-tier walnut orchard platform sharing a single Convex + Clerk cloud backend:
- **Mobile App (`app/`, `src/`)**: Expo Router (`expo@57`, React Native `0.86`, TypeScript), offline-first SQLite WAL (`expo-sqlite`), live camera (`expo-camera`), Clerk Expo (`@clerk/expo`), and free-tile orchard mapping.
- **Cloud Backend (`convex/`)**: Real-time Convex schema, single-grower field ownership (`ADR-001`), sequential offline sync (`syncSingleOfflineRecord`), B2B marketplace, hardware shop (`shopOrders`), and Clerk JWT auth (`convex/auth.config.ts`).
- **Web Admin & ML Studio (`web-app/`)**: React 18 + Vite (`pnpm`) internal portal (`walnut.pinarlik.com`, `noindex, nofollow`) for dataset prep, Tab 5 local/Colab training, global care broadcasts, shop admin, and dispute moderation.
- **Python ML Worker (`backend/`)**: FastAPI (`backend/server.py`) + Ultralytics YOLO (`backend/yolo/`) with isolated datasets (`walnut_canopy`, `walnut_ground`) exporting `.pt` and `.tflite` weights into `weights/`.

## 2. Package Managers & Verification Commands
- **Root Mobile & Tests (`package.json`)**: `npm` (Node `22.6+` required for native type-stripped tests).
  - Typecheck: `npm run typecheck`
  - Unit & `ADR-001` tests: `npm test`
  - Expo dev server: `npx expo start --clear`
- **Web Admin (`web-app/package.json`)**: `pnpm` (honors `pnpm.overrides` for `@rollup/wasm-node`).
  - Typecheck: `pnpm --prefix web-app run typecheck`
  - Production build: `pnpm --prefix web-app run build`
  - Dev server: `pnpm --prefix web-app dev`
- **Backend / Convex**:
  - Convex dev: `npx convex dev`
  - Python worker syntax check: `python -m py_compile backend/yolo/scripts/export_weights.py`

## 3. Shell & Environment Gotchas
- On Windows PowerShell 5.1, chain commands with `;` and check `$LASTEXITCODE` — do **not** use `&&` or `||`.
- Only `docs/adrs/`, `docs/architecture/`, `docs/personas/`, `docs/ux/`, `docs/epic/`, `docs/project-log.md`, and `docs/ai-customizations-guide.md` are tracked in `.gitignore` exceptions; all other files in `docs/` remain local-only.
- Copy `.env.example` -> `.env.local` and `web-app/.env.example` -> `web-app/.env.local`; never commit real keys or local machine paths.

## 4. Governance & Project Knowledge
- **Architecture Decision Records**: Read [docs/adrs/README.md](./docs/adrs/README.md) (`## Agent Guardrails (Non-Negotiable)`) before altering offline sync, orchard field ownership, maps, shop checkout, or YOLO weight export.
- **Project Scope & Epics**: Read [docs/epic/README.md](./docs/epic/README.md) before adding features or crossing v1-vs-v2 / MoSCoW boundaries (`ADR-003`).
- **Decision Log & Backlog**: Record new feature requests, referrals, and key decisions in [docs/project-log.md](./docs/project-log.md).
- **Rules & Workflows**: Follow modular rules in `.agents/rules/` (including pre-release & OWASP checks in `.agents/rules/quality-and-security.md`), repeatable domain skills in `.agents/skills/` (`walnutiq-yolo-export`), and global `github-deploy-summary` for commit/PR descriptions.
