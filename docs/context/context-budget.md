# Context Budget & Lessons Pruning Log (`WalnutIQ`, Chapter 16)

**Last Measured:** `2027-01-02` *(post-edit UTF-8 measurement across `AGENTS.md` and `.agents/rules/*.md`)*  
**Token Formula:** `ceil(chars / 4)` character-based estimate *(not tokenizer-exact; live provider billing counts `Not Measured Locally`)*.

---

## 1. Always-Loaded Static Context Floor

| File | Lines | Characters (UTF-8) | Est. Tokens (`ceil(chars / 4)`) | Role |
| :--- | :---: | :---: | :---: | :--- |
| `AGENTS.md` | `58` | `5072` | `1268` | Workspace golden-path entrypoint & Convex rule block |
| `.agents/rules/architecture-and-conventions.md` | `22` | `2194` | `549` | Layering, Expo/Convex conventions & pure domain guards |
| `.agents/rules/governance-and-workflow.md` | `43` | `6770` | `1693` | Directory ownership & drift-prevention workflow |
| `.agents/rules/lessons-learned.md` | `42` | `3170` | `793` | Recorded runtime gotchas & debugging rules |
| `.agents/rules/quality-and-security.md` | `29` | `3634` | `909` | Pre-release quality & OWASP 2025/2026 guardrails |
| **Total Static Floor** | **`194`** | **`20840`** | **`5210`** | *(`ceil(20840 / 4)`; sum of rounded rows is `5212`)* |

- **Budget Ceiling Target:** `<= 260` lines / `<= 6500` est. tokens `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.
- **Headroom:** `66` lines / `1290` est. tokens remaining below ceiling `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.
- **Note:** `AGENTS.md` includes the Convex-managed `<!-- BEGIN:convex-agent-rules -->` block (re-added automatically by `npx convex dev`).

---

## 2. `lessons-learned.md` Pruning Audit

| Date | Active Recorded Entries | Stale Entries Pruned | Notes |
| :--- | :---: | :---: | :--- |
| `2027-01-02` | **`5`** | **`0`** | Fenced `Entry Template` block excluded from count. All `5` dated entries (`2026-12-11`) remain active. |

---

## 3. Prompt & Fixture Inventory

| Prompt Asset | Model | `review_date` | Paired Fixture | App-Side Validator |
| :--- | :--- | :---: | :--- | :--- |
| [../prompts/orchard-triage-summary.prompt.md](../prompts/orchard-triage-summary.prompt.md) | `gemini/gemini-4-neon` | `2027-06-30` | [../prompts/fixtures/orchard-triage-summary.valid.json](../prompts/fixtures/orchard-triage-summary.valid.json) | `validateOrchardTriageSummaryOutput` ([promptOutputSchemas.ts](../../src/domain/prompts/promptOutputSchemas.ts)) |
| [../prompts/orchard-care-brief.prompt.md](../prompts/orchard-care-brief.prompt.md) | `gemini/gemini-4-neon` | `2027-06-30` | [../prompts/fixtures/orchard-care-brief.valid.json](../prompts/fixtures/orchard-care-brief.valid.json) | `validateOrchardCareBriefOutput` ([promptOutputSchemas.ts](../../src/domain/prompts/promptOutputSchemas.ts)) |

> **Provider Decoding Note:** Provider constrained decoding ignores JSON Schema `minLength` and `maxLength`. All bounds and `additionalProperties: false` checks are enforced in application code (`src/domain/prompts/promptOutputSchemas.ts`).

---

## 4. Automated Enforcement Gate

- **Command:** `pnpm run audit:prompts` (or `npm run audit:prompts`) → `scripts/audit-prompt-assets.mjs`
- **CI Integration:** Read-only step in [../../.github/workflows/ci-quality-and-security.yml](../../.github/workflows/ci-quality-and-security.yml)
- **PR Reviewer Config:** [../../.pr_agent.toml](../../.pr_agent.toml) (`gemini/gemini-4-neon`, `reasoning_effort = "high"`, fallback `gemini/gemini-4-hydrogen`)
- **Unit Tests:** [../../tests/auditPromptAssets.test.ts](../../tests/auditPromptAssets.test.ts)
- **Enforced 5 Invariants:**
  1. Valid YAML frontmatter + unexpired ISO `YYYY-MM-DD` `review_date` in `docs/prompts/*.prompt.md`.
  2. Zero hits for banned deprecated model IDs across source, `.github/`, `.agents/`, `docs/prompts/`, `scripts/`, and `.pr_agent.toml` (ID built dynamically so the script never self-matches).
  3. Zero volatile `{{...}}` placeholders before `<!-- STATIC PREFIX END -->` in every `*.prompt.md`.
  4. Valid fixture JSON schema + recursive zero GPS, EXIF, lat/lon, geolocation, email, phone, address, or IP keys and zero email/EXIF/IPv4 string values (`DPA 2018 s. 171` hygiene).
  5. Zero committed `.agents/mcp_config.json` files (`git ls-files`).
