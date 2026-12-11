# AI Customizations & Context Hygiene Guide (`WalnutIQ`)

## 1. Loading Priority & How Customizations Work Together
This repository organizes AI guidance hierarchically so context stays sharp and modular:
1. **`AGENTS.md`** *(always-on repo baseline)*: Tech stack, package managers (`npm` root / `pnpm` in `web-app/`), verification commands, Windows PowerShell gotchas, and governance entry points.
2. **`.agents/rules/`** *(always-on modular guardrails)*: Architecture conventions, Agile/XP & DevSecOps security rules, directory ownership/ADR governance, and verified `lessons-learned.md`.
3. **`.agents/skills/`** *(on-demand repo workflows)*: Step-by-step release checklists and YOLO training/export runbooks loaded only when performing those workflows.
4. **`docs/adrs/` & `docs/epic/`** *(architecture invariants & scope lock)*: Accepted ADRs (`ADR-001`, `ADR-002`) and feature scope (`EPIC-01`–`EPIC-08`) checked before touching domain files.
5. **`docs/project-log.md`** *(living ledger)*: Chronological key ideas, backlog items, implemented requests/decisions, and external references.
6. **Global config (`~/.gemini/config/`)**: Personal cross-project skills (`bootstrap-project-agents`, `project-decision-log`, `code-standards`, `project-plan`) that apply everywhere unless superseded by repo-specific `.agents/`.

## 2. Global vs. Project-Level Rule Decision Guide
- **Put in `.agents/`**: Rules, verification scripts, schemas, or deployment procedures specific to WalnutIQ (`walnutiq-release-checklist`, `walnutiq-yolo-export`, `ADR-001` / `ADR-002` invariants).
- **Keep global (`~/.gemini/config/`)**: General cross-repo capabilities (OWASP 2025/2026 checklists, SEO/GEO setup guides, coding standards).

## 3. Repository AI & Spec Directory Tree
```text
├── AGENTS.md
├── .agents/
│   ├── rules/
│   │   ├── architecture-and-conventions.md
│   │   ├── governance-and-workflow.md
│   │   ├── lessons-learned.md
│   │   └── quality-and-security.md
│   └── skills/
│       ├── walnutiq-release-checklist/SKILL.md
│       └── walnutiq-yolo-export/SKILL.md
└── docs/
    ├── ai-customizations-guide.md         (Git-tracked via .gitignore exception)
    ├── project-log.md                     (Git-tracked via .gitignore exception)
    ├── adrs/                              (Git-tracked via .gitignore exception)
    │   ├── README.md
    │   ├── 0000-template.md
    │   ├── ADR-001-offline-harvest-batch-sync.md
    │   └── ADR-002-free-maps-offline-tiles-and-shop-orders.md
    └── epic/                              (Git-tracked via .gitignore exception)
        ├── README.md
        ├── concepts-brief.md
        ├── EPIC-01 .. EPIC-08
        └── stories/US-001 .. US-016
```

## 4. Maintaining `lessons-learned.md` & `docs/project-log.md`
- Whenever a tricky bug or tool mismatch is solved, add a concise entry (`YYYY-MM-DD — Title`, Issue, Fix/Rule, Applies To) to `.agents/rules/lessons-learned.md` (or ask `/learn`).
- Whenever a major product decision, backlog deferral, or external referral occurs, append a dated entry in `docs/project-log.md`.
- Keep all files safe for public repos: never store API keys, tokens, passwords, personal emails, or local workstation paths inside `AGENTS.md`, `.agents/`, or `docs/`.
