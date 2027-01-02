# Governance, Directory Ownership & Drift-Prevention Workflow

## 1. Directory Ownership Map
- **Application Code**:
  - `app/` — Expo Router screens & tabs (mobile UI)
  - `src/` — Mobile providers, pure domain (`src/domain/contracts/moisture.ts`, `src/domain/vision/`), DIP vision adapter (`src/adapters/vision/YieldInferenceAdapter.ts`), services (`sqliteCache.ts`, `offlineSyncService.ts`, `offlineMapCacheService.ts`, `yoloService.ts` facade), theme, components
  - `convex/` — Real-time schema, auth guards, sync, marketplace, orchard fields, broadcasts, shop (imports pure `src/domain/contracts/` only)
  - `backend/` — Pure Python domain contracts (`backend/domain/contracts.py`) and `backend/importlinter.toml`
  - `weights/` — Exported `.pt` / `.tflite` artifacts & `manifest.json`
  - `scripts/.dependency-cruiser.mjs` — Deterministic JS/TS module-boundary fitness functions (`npm run arch:check` / `arch:graph`)
  - `scripts/audit-prompt-assets.mjs` & `.pr_agent.toml` — Zero-dependency 5-invariant prompt/fixture/model/MCP audit gate (`npm run audit:prompts` / `pnpm run audit:prompts`) aligned to `gemini/gemini-4-neon` (fallback `gemini/gemini-4-hydrogen`)
- **Tests**:
  - `tests/` — Adversarial unit/integration suites (`tests/offlineSync.adr001.test.ts`, `tests/designTokens.test.ts`, `tests/moistureContract.test.ts`, `tests/yieldInference.test.ts`)
- **Shared Version-Controlled Specs & Decisions (Tracked via `.gitignore` exceptions)**:
  - `docs/adrs/` — Accepted Architecture Decision Records & guardrails (`ADR-001`, `ADR-002`, `ADR-003`, ...)
  - `docs/architecture/` — 13 standalone Mermaid diagrams (`diagrams/01`–`13` + `README.md`) and OpenAPI `3.1.0` / AsyncAPI `3.1.0` / ODCS `v3.2.0` contracts (`contracts/`)
  - `docs/personas/` — Grounded audience, operator, ecosystem, and adversarial personas (`P-01`–`P-07`, `README.md` + `personas.md`) consumed by Stage 4 architecture diagrams
  - `docs/ux/` — Stage 5 UX/UI blueprints (`user-journeys.md`, `ia-and-page-anatomy.md`, `persona-device-matrix.md`, `design-tokens.json`, `usability-test-plan.md`, `wireframes/*.drawio.svg`)
  - `docs/testing/` — Stage 6 ISTQB test strategy & 19-process matrix, ISO/IEC 25010:2023 quality audit, mobile field exploratory charters, and Gate 5 quality readiness sign-off
  - `docs/security/` — OWASP Threat Dragon threat model (`walnutiq-threat-dragon.json`), UK GDPR / KVKK DPIA draft (`dpia-walnutiq.md`), commercial license & IP register (`licence-ip-register.md`), and CIA/STRIDE/ASVS summary
  - `docs/egm/` — Dated design-vs-code drift reports (`YYYY-MM-DD_DRIFT_REPORT.md`) and stateless Goldfish `/egm-review` reports
  - `docs/deployment/` — Stage 9 manual deployment workflow example (`stage-09-deploy.example.yml`), rollback drill log, and Five-Pillar release summaries (`release-summaries/`)
  - `docs/transition/` — Stage 10 Diátaxis/KCS v6 onboarding, ORR/PRR checklist, cutover plan, 5 executable runbooks (`runbooks/`), read-only dead-infra audit, RACI handoff, and ADKAR/Kotter/Bridges change management
  - `docs/operations/` — Stage 11 Live Operations & Observability (Tier 1 Full): `CLOSED_TESTING_ONLY` cutover lock, PRR/ORR checklist, SLO catalog, zero-PII telemetry schema, ELS/Hypercare RACI & complaints intake, `SEV-1`–`SEV-3` alert routing & read-only AI triage rules, privacy-safe product BI spec, 5 service-specific runbooks (`runbooks/`), and `gate-09-live-operations-signoff.md`
  - `docs/evolution/` — Stage 12 Evolution, Continuous Improvement & Retirement (Tier 1 Full, HITL Gate 5 / Gate 10): Cycle-01 retro (`knip`/model-ID/`expires_at` hygiene), Cycle-02 evolution-to-vision loop, `EXP-01` batch triage hints charter (`Not Run`), decommissioning protocols (legacy/model sunset, Play Console sunset, FinOps idle sweep), retention/erasure matrix (`DPA 2018 s. 171` risk), and `gate-10-evolution-and-retirement-signoff.md` *(paired with proposed `ADR-008`)*
  - `docs/prompts/` & `docs/context/` — Chapter 16 structured-output prompts (`*.prompt.md` with static prefix markers & flat JSON Schemas), sanitized zero-GPS/EXIF/PII JSON fixtures (`fixtures/`), app-side length validators (`src/domain/prompts/promptOutputSchemas.ts`), UTF-8 static context budget (`context-budget.md`), and one-page context map (`context-map.md`)
  - `infra/` — Portable Coolify/Docker/Render reference blueprints (`reference-coolify/`, no live VPS) and reproducible ML export manifest/checksums (`ml-export/`, `AGPL-3.0` `CLOSED_TESTING_ONLY` hold)
  - `docs/test-results/` & `docs/security-results/` — Folder stubs only (`.gitkeep` tracked; generated reports ignored in `.gitignore`)
  - `docs/epic/` — Master project scope (`README.md`), `concepts-brief.md`, `EPIC-01..08`, and `stories/US-001..016`
  - `docs/project-log.md` — Canonical chronological log of key ideas, backlog, implemented requests/decisions, and consolidated review history
  - `docs/ai-customizations-guide.md` — Workspace & global customization loading priority and directory tree
- **Local-Only Internal Docs (Ignored by `.gitignore` `docs/*`)**:
  - Top-level internal planning notes and release copy directly under `docs/*.md`
- **Agent Configuration**:
  - `AGENTS.md`, `.agents/rules/`, `.agents/skills/` (domain workflows only, e.g., `walnutiq-yolo-export`; commit summaries use global `github-deploy-summary`)

## 2. Drift-Prevention Protocol
1. **ADRs First**: Before editing files matched by `applies_to` in any `Accepted` ADR under `docs/adrs/`, read its `## Agent Guardrails (Non-Negotiable)` section and obey every `MUST` / `MUST NOT` rule.
2. **Scope Check Before Coding**: Check new requests against [docs/epic/README.md](../../docs/epic/README.md) (`In Scope` vs `EPIC-08` Phase 2 v2). Never silently pull Phase 2 features into v1 without `/grill-me` review and updating `docs/epic/` + `docs/adrs/`.
3. **Immutable ADR History**: Never delete or silently alter an `Accepted` ADR decision; supersede via a new numbered ADR (`000N-...`) with `supersedes: ADR-XXXX`.
4. **Keep Decisions & Backlog Synced**: Record architectural pivots, new feature requests, referrals, and future ideas in [docs/project-log.md](../../docs/project-log.md).
5. **Architecture Diagram, UX & Contract Parity**: Keep `docs/personas/` aligned with `01-c4-system-context.mmd`, `04-uml-use-case.mmd`, `11-bpmn-swimlane.mmd`, and `12-dfd-level-0-and-1.mmd`, keep `docs/ux/` and `docs/ux/wireframes/` aligned with routes, tabs, offline sync states, and CV calibration/override UX, and keep `docs/architecture/diagrams/` (`07-uml-class.mmd` <-> `10-erd.mmd` <-> `12-dfd-level-0-and-1.mmd`) and `docs/architecture/contracts/` (`openapi.yaml`, `asyncapi.yaml`, `walnut-ml-datasets.odcs.yaml`) aligned whenever schemas, sync state transitions, FastAPI endpoints, or accepted ADRs change.
