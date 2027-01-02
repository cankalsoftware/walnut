# WalnutIQ (`walnutiq-tree-care-ai-count`) — Agent Golden-Path Guide

## 1. Platform Overview & Stack
WalnutIQ is a mobile-first walnut orchard app (Android & iOS) backed by Convex + Clerk:
- **Mobile App (`app/`, `src/`)**: Expo Router (`expo@57`, React Native `0.86`, TypeScript), pure domain layer (`src/domain/contracts/moisture.ts`, `src/domain/vision/`), DIP vision adapter (`src/adapters/vision/YieldInferenceAdapter.ts`), offline-first SQLite WAL (`expo-sqlite`), live camera (`expo-camera`), Clerk Expo (`@clerk/expo`), and free-tile orchard mapping.
- **Cloud Backend (`convex/`)**: Real-time Convex schema, single-grower field ownership (`ADR-001`), sequential offline sync (`syncSingleOfflineRecord`), B2B marketplace, hardware shop (`shopOrders`), and Clerk JWT auth (`convex/auth.config.ts`).
- **Python Domain Contracts (`backend/`)**: Pure Python domain contracts (`backend/domain/contracts.py`) guarded by `backend/importlinter.toml` and `tests/test_backend_domain.py`.
- **Weights & Testing (`weights/`, `tests/`, `.maestro/`)**: Exported mobile weight manifest (`weights/manifest.json`, currently `CALIBRATION` preview `ready: false`), Node/Python/StrykerJS suites, and authored Maestro E2E YAML flows.

## 2. Package Managers & Verification Commands
- **Root Mobile & Tests (`package.json`)**: `npm` (Node `22.6+` required for native type-stripped tests).
  - Typecheck: `npm run typecheck`
  - Unit, property, SQLite WAL, token-parity, contract & DIP vision tests: `npm test` (`35` tests across `7` suites)
  - `5×` determinism loop: `npm run test:determinism`
  - Targeted mutation testing (StrykerJS): `npm run test:mutation` (config: `tests/config/stryker.config.mjs`)
  - Python domain BVA & AST import-boundary tests: `npm run test:python`
  - Unified local runner & Markdown report (`docs/test-results/latest-results.md`): `npm run test:all`
  - Architecture boundary check (`dependency-cruiser`): `npm run arch:check` (config: `scripts/.dependency-cruiser.mjs`; Mermaid graph: `npm run arch:graph`)
  - Prompt-asset & context-hygiene audit: `npm run audit:prompts` (or `pnpm run audit:prompts`; script: `scripts/audit-prompt-assets.mjs`)
  - Expo dev server: `npx expo start --clear`
- **Backend / Convex**:
  - Convex dev: `npx convex dev`
  - Python domain syntax check: `python -m py_compile backend/__init__.py backend/domain/__init__.py backend/domain/contracts.py`
  - Python import boundary check (when `import-linter` is installed): `lint-imports --config backend/importlinter.toml`

## 3. Shell & Environment Gotchas
- On Windows PowerShell 5.1, chain commands with `;` and check `$LASTEXITCODE` — do **not** use `&&` or `||`.
- Only `docs/adrs/`, `docs/architecture/`, `docs/personas/`, `docs/ux/`, `docs/testing/`, `docs/security/`, `docs/egm/`, `docs/deployment/`, `docs/transition/`, `docs/operations/`, `docs/evolution/`, `docs/prompts/`, `docs/context/`, `docs/epic/`, `docs/project-log.md`, and `docs/ai-customizations-guide.md` are tracked in `.gitignore` exceptions (`docs/test-results/` and `docs/security-results/` track only `.gitkeep`); all other files in `docs/` remain local-only.
- Copy `.env.example` -> `.env.local`; never commit real keys or local machine paths.
- **Agent File-Read Boundary**: Terminal sandboxing alone does **not** block built-in `read_file`. Configure explicit IDE/agent **Deny rules** for `.env`, `.env.local`, `*.keystore`, `*.jks`, and `*.pem` (never `.env.example`).

## 4. Governance & Project Knowledge
- **Architecture Decision Records**: Read [docs/adrs/README.md](./docs/adrs/README.md) (`## Agent Guardrails (Non-Negotiable)`) before altering offline sync, orchard field ownership, maps, shop checkout, or YOLO weight export.
- **Project Scope & Epics**: Read [docs/epic/README.md](./docs/epic/README.md) before adding features or crossing v1-vs-v2 / MoSCoW boundaries (`ADR-003`).
- **Decision Log & Backlog**: Record new feature requests, referrals, and key decisions in [docs/project-log.md](./docs/project-log.md).
- **Rules & Workflows**: Follow modular rules in `.agents/rules/` (including pre-release & OWASP checks in `.agents/rules/quality-and-security.md`), repeatable domain skills in `.agents/skills/` (`walnutiq-yolo-export`), and global `github-deploy-summary` for commit/PR descriptions.

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
