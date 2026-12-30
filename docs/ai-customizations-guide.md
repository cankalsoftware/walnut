# AI Customizations & Context Hygiene Guide (`WalnutIQ`)

## 1. Loading Priority & How Customizations Work Together
This repository organizes AI guidance hierarchically so context stays sharp and modular:
1. **`AGENTS.md`** *(always-on repo baseline)*: Tech stack, package manager (`npm`), verification commands, Windows PowerShell gotchas, and governance entry points.
2. **`.agents/rules/`** *(always-on modular guardrails)*: Architecture conventions, Agile/XP & DevSecOps security rules, directory ownership/ADR governance, and verified `lessons-learned.md`.
3. **`.agents/skills/`** *(on-demand domain workflows)*: Repeatable domain workflows such as YOLO training/export (`walnutiq-yolo-export`); pre-release checks live in `.agents/rules/quality-and-security.md`, and PR/commit summaries use the global `github-deploy-summary` skill.
4. **`docs/adrs/` & `docs/epic/`** *(architecture invariants & scope lock)*: Accepted ADRs (`ADR-001`, `ADR-002`, `ADR-003`) and feature scope (`EPIC-01`–`EPIC-08`) checked before touching domain files.
5. **`docs/project-log.md`** *(canonical living ledger)*: Chronological key ideas, backlog items, implemented requests/decisions, consolidated historical review summaries, and external references.
6. **Global config (`~/.gemini/config/`)**: Personal cross-project skills (`bootstrap-project-agents`, `github-deploy-summary`, `project-decision-log`, `code-standards`, `project-plan`, `personas`, `architecture-diagrams-contracts`, `ux-wireframes`) that apply everywhere unless superseded by repo-specific `.agents/`.

## 2. Global vs. Project-Level Rule Decision Guide
- **Put in `.agents/`**: Rules, verification checklists, schemas, or domain workflows specific to WalnutIQ (`walnutiq-yolo-export`, `ADR-001`–`ADR-003` invariants, `.agents/rules/quality-and-security.md`).
- **Keep global (`~/.gemini/config/`)**: General cross-repo capabilities (`github-deploy-summary`, OWASP 2025/2026 checklists, SEO/GEO setup guides, coding standards).

## 3. Repository AI & Spec Directory Tree
```text
├── AGENTS.md
├── scripts/.dependency-cruiser.mjs        (TS/JS fitness functions: npm run arch:check)
├── scripts/run-determinism-loop.mjs       (5x determinism test loop: npm run test:determinism)
├── scripts/run-all-tests.mjs              (Unified Stage 7 runner -> docs/test-results/latest-results.md)
├── tests/config/stryker.config.mjs        (Targeted StrykerJS mutation config: npm run test:mutation)
├── .maestro/                              (Android/iOS mobile E2E YAML flows — Pending Device Run)
├── backend/importlinter.toml              (Python import-linter boundary rules for backend/domain)
├── .agents/
│   ├── rules/
│   │   ├── architecture-and-conventions.md
│   │   ├── governance-and-workflow.md
│   │   ├── lessons-learned.md
│   │   └── quality-and-security.md
│   └── skills/
│       └── walnutiq-yolo-export/SKILL.md
└── docs/
    ├── ai-customizations-guide.md         (Git-tracked via .gitignore exception)
    ├── project-log.md                     (Git-tracked via .gitignore exception)
    ├── adrs/                              (Git-tracked via .gitignore exception)
    │   ├── README.md
    │   ├── 0000-template.md
    │   ├── ADR-001-offline-harvest-batch-sync.md
    │   ├── ADR-002-free-maps-offline-tiles-and-shop-orders.md
    │   └── ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md
    ├── architecture/                      (Git-tracked via .gitignore exception)
    │   ├── diagrams/                      (01..13 standalone .mmd suite + README.md)
    │   └── contracts/                     (openapi.yaml, asyncapi.yaml, walnut-ml-datasets.odcs.yaml + README.md)
    ├── personas/                          (Git-tracked via .gitignore exception)
    │   ├── README.md                      (Executive roster, 7-archetype coverage, Stage 4 diagram matrix)
    │   └── personas.md                    (Detailed dossiers P-01..P-07)
    ├── ux/                                (Git-tracked via .gitignore exception)
    │   ├── README.md                      (Stage 5 UX/UI blueprint index)
    │   ├── user-journeys.md               (4 journeys w/ emotional friction & Nielsen H1-H10)
    │   ├── ia-and-page-anatomy.md         (Mermaid topology, landmarks, mobile 4-zone, roving tabindex)
    │   ├── persona-device-matrix.md       (360px / 768px / 1280px+ matrix & pruning ledger)
    │   ├── design-tokens.json             (W3C DTCG tokens mirroring src/theme/colors.ts)
    │   ├── usability-test-plan.md         (Gate 3 5-grower field & 3-wholesaler keyboard protocol)
    │   └── wireframes/                    (3 five-state .drawio.svg wireframes + README.md)
    ├── testing/                           (Git-tracked via .gitignore exception)
    │   ├── README.md                      (Stage 6 testing index & book-alignment delta)
    │   ├── test-strategy-and-matrix.md    (ISTQB v4 19-process matrix & mobile-only boundary)
    │   ├── iso-25010-audit.md             (9-pillar ISO/IEC 25010:2023 audit & fix map)
    │   ├── mobile-field-test-charter.md   (SBTM Android/iOS exploratory field charters)
    │   └── gate-05-quality-readiness-signoff.md (Gate 5 HOLD record & open P0/P1 blockers)
    ├── security/                          (Git-tracked via .gitignore exception)
    │   ├── README.md                      (CIA Triad, DFD drift & ASVS v5.0.0 L2 summary)
    │   ├── dpia-walnutiq.md               (Engineering DPIA draft: UK GDPR / KVKK & LINDDUN-lite)
    │   ├── licence-ip-register.md         (Direct/transitive SPDX inventory & platform terms)
    │   └── walnutiq-threat-dragon.json    (OWASP Threat Dragon v2.2.0 STRIDE threat model)
    ├── egm/                               (Git-tracked via .gitignore exception)
    │   ├── README.md                      (EGM drift & review index)
    │   └── 2026-12-29_DRIFT_REPORT.md     (Design-vs-code drift report)
    ├── deployment/                        (Git-tracked via .gitignore exception)
    │   ├── stage-09-deploy.example.yml    (SHA-pinned manual promotion workflow example)
    │   ├── rollback-drill-log.md          (3-reversion matrix & Play Console halt rule)
    │   └── release-summaries/v0.9.0-rc1.md (Five-Pillar release summary)
    ├── transition/                        (Git-tracked via .gitignore exception)
    │   ├── README.md                      (Stage 10 transition index)
    │   ├── onboarding/README.md           (TNA, Diátaxis & KCS v6 onboarding map)
    │   ├── orr-checklist.md               (Google SRE PRR Go/No-Go checklist)
    │   ├── cutover-plan.md                (Phased Closed Testing pilot cutover & ELS)
    │   ├── adoption-and-handoff.md        (Dead-infra ledger, RACI & ADKAR/Kotter/Bridges)
    │   └── runbooks/01..05-*.md           (5 executable operational runbooks)
    ├── test-results/                      (.gitkeep tracked; generated files ignored)
    ├── security-results/                  (.gitkeep tracked; generated files ignored)
    └── epic/                              (Git-tracked via .gitignore exception)
        ├── README.md
        ├── concepts-brief.md
        ├── feasibility-study.md
        ├── swot-risk-register.md
        ├── delivery-plan.md
        ├── EPIC-01 .. EPIC-08
        └── stories/US-001 .. US-016
```

## 4. Maintaining `lessons-learned.md` & `docs/project-log.md`
- Whenever a tricky bug or tool mismatch is solved, add a concise entry (`YYYY-MM-DD — Title`, Issue, Fix/Rule, Applies To) to `.agents/rules/lessons-learned.md` (or ask `/learn`).
- Whenever a major product decision, backlog deferral, or external referral occurs, append a dated entry in `docs/project-log.md`.
- Keep all files safe for public repos: never store API keys, tokens, passwords, personal emails, or local workstation paths inside `AGENTS.md`, `.agents/`, or `docs/`.
