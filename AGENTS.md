# WalnutIQ (`walnutiq-tree-care-ai-count`) — Agent Golden-Path Guide

## 1. Platform Overview & Stack
WalnutIQ is a 4-tier walnut orchard platform sharing a single Convex + Clerk cloud backend:
- **Mobile App (`app/`, `src/`)**: Expo Router (`expo@57`, React Native `0.86`, TypeScript), pure domain layer (`src/domain/contracts/moisture.ts`, `src/domain/vision/`), DIP vision adapter (`src/adapters/vision/YieldInferenceAdapter.ts`), offline-first SQLite WAL (`expo-sqlite`), live camera (`expo-camera`), Clerk Expo (`@clerk/expo`), and free-tile orchard mapping.
- **Cloud Backend (`convex/`)**: Real-time Convex schema, single-grower field ownership (`ADR-001`), sequential offline sync (`syncSingleOfflineRecord`), B2B marketplace, hardware shop (`shopOrders`), and Clerk JWT auth (`convex/auth.config.ts`).
- **Web Admin & ML Studio (Moved to sibling repo `../walnutIQ-Web-app/`)**: React 18 + Vite (`pnpm`) standalone portal (`noindex, nofollow`) sharing the same Clerk + Convex backend; owns the Python FastAPI ML worker and Ultralytics YOLO pipeline (`../walnutIQ-Web-app/backend/server.py`, `../walnutIQ-Web-app/backend/yolo/`) with isolated datasets (`walnut_canopy`, `walnut_ground`) exporting `.pt` and `.tflite` weights into sibling `../WalnutIQ/weights/` (or `WALNUTIQ_WEIGHTS_DIR`).
- **Python Domain Contracts (`backend/`)**: Retains pure Python domain contracts (`backend/domain/contracts.py`) guarded by `backend/importlinter.toml`.

## 2. Package Managers & Verification Commands
- **Root Mobile & Tests (`package.json`)**: `npm` (Node `22.6+` required for native type-stripped tests).
  - Typecheck: `npm run typecheck`
  - Unit, token-parity, moisture-contract & DIP vision tests: `npm test`
  - Architecture boundary check (`dependency-cruiser`): `npm run arch:check` (config: `scripts/.dependency-cruiser.mjs`; Mermaid graph: `npm run arch:graph`)
  - Expo dev server: `npx expo start --clear`
- **Web Admin & ML Worker (`../walnutIQ-Web-app/`)**: `pnpm` + Vite (standalone sibling folder; honors `pnpm.overrides` for `@rollup/wasm-node`).
  - Run `pnpm run typecheck`, `pnpm run build`, `pnpm dev`, or `pnpm run bg-worker` from `../walnutIQ-Web-app`.
  - Worker syntax check (from `../walnutIQ-Web-app`): `python -m py_compile backend/server.py backend/yolo/scripts/export_weights.py`
- **Backend / Convex**:
  - Convex dev: `npx convex dev`
  - Python domain syntax check: `python -m py_compile backend/__init__.py backend/domain/__init__.py backend/domain/contracts.py`
  - Python import boundary check (when `import-linter` is installed): `lint-imports --config backend/importlinter.toml`

## 3. Shell & Environment Gotchas
- On Windows PowerShell 5.1, chain commands with `;` and check `$LASTEXITCODE` — do **not** use `&&` or `||`.
- Only `docs/adrs/`, `docs/architecture/`, `docs/personas/`, `docs/ux/`, `docs/epic/`, `docs/project-log.md`, and `docs/ai-customizations-guide.md` are tracked in `.gitignore` exceptions; all other files in `docs/` remain local-only.
- Copy `.env.example` -> `.env.local` and `../walnutIQ-Web-app/.env.example` -> `../walnutIQ-Web-app/.env.local`; never commit real keys or local machine paths.

## 4. Governance & Project Knowledge
- **Architecture Decision Records**: Read [docs/adrs/README.md](./docs/adrs/README.md) (`## Agent Guardrails (Non-Negotiable)`) before altering offline sync, orchard field ownership, maps, shop checkout, or YOLO weight export.
- **Project Scope & Epics**: Read [docs/epic/README.md](./docs/epic/README.md) before adding features or crossing v1-vs-v2 / MoSCoW boundaries (`ADR-003`).
- **Decision Log & Backlog**: Record new feature requests, referrals, and key decisions in [docs/project-log.md](./docs/project-log.md).
- **Rules & Workflows**: Follow modular rules in `.agents/rules/` (including pre-release & OWASP checks in `.agents/rules/quality-and-security.md`), repeatable domain skills in `.agents/skills/` (`walnutiq-yolo-export`), and global `github-deploy-summary` for commit/PR descriptions.
