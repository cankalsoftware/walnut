# WalnutIQ — One-Page Context Map (Chapter 16)

1. **Static Rule Footprint:** **`194` lines / `20840` chars / `5210` est. tokens** (`ceil(20840 / 4)`; budget ceiling `<= 260` lines / `<= 6500` est. tokens `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`). Full breakdown & `lessons-learned.md` audit (`5` active entries, `0` pruned): [context-budget.md](./context-budget.md).
2. **Core Governing ADRs (Immutable — Do Not Alter):**
   - [ADR-001](../adrs/ADR-001-offline-harvest-batch-sync.md) — Single-grower offline-first FIFO sync & `OWNERSHIP_REJECTED`.
   - [ADR-002](../adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md) — Free zero-key maps, offline tile packs, server-priced `shopOrders`, fail-hard camera readiness.
   - [ADR-003](../adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md) — Portfolio MoSCoW (`<= 60%` Must ceiling) & Phase 1 Negative Scope Fence.
   - [ADR-004](../adrs/ADR-004-mobile-repo-split-launch-ring-gating-and-drift-reconciliation.md) — Fail-closed `EXPO_PUBLIC_LAUNCH_RING=phase1`, NetInfo enforcement & `EP-05` CSV export.
   - [ADR-005](../adrs/ADR-005-immediate-post-ack-sqlite-delete-and-5-day-unsynced-warning.md) — Immediate post-ACK SQLite deletion, 5-day stale warning & cloud-only CSV export.
   - [ADR-008](../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md) *(Proposed)* — Model/prototype sunset, **`CLOSED_TESTING_ONLY` / `AGPL_3_0_HOLD=ACTIVE`**, and `expires_at` flag policy (`ADR-006`/`ADR-007` unassigned in this repo).
3. **MCP & Secrets Hygiene:** Zero `.agents/mcp_config.json` committed (enforced by [scripts/audit-prompt-assets.mjs](../../scripts/audit-prompt-assets.mjs) Check 5 & `.gitignore`). Terminal sandboxing does **not** block built-in `read_file`; explicit IDE Deny rules for `.env*`, `*.keystore`, `*.jks`, `*.pem`, and `google-services.json` are required (`AGENTS.md`).
4. **Privacy, PECR & EXIF-Stripping Posture:** Geo-aware `TR_KVKK` / `UK_GDPR` consent defaults optional `analyticsTelemetry` and `orchardLocationCalibration` to `false` (`src/domain/privacy/consentPolicy.ts`). Client-side JPEG `APP1`/`APP13`/`COM` EXIF/GPS stripping runs before Convex uploads (`src/domain/privacy/exifStripper.ts`); **server-side re-stripping & linkage-key deletion before external ML transfer remain open pre-GA gates** ([../evolution/retention-and-erasure-matrix.md](../evolution/retention-and-erasure-matrix.md)). **Legal Flag:** UK GDPR, PECR, ICO guidance dates, and `DPA 2018 s. 171` obligations require qualified human legal/ICO verification.
5. **Structured-Output Prompts (`docs/prompts/`):**
   - [orchard-triage-summary.prompt.md](../prompts/orchard-triage-summary.prompt.md) + [fixture](../prompts/fixtures/orchard-triage-summary.valid.json)
   - [orchard-care-brief.prompt.md](../prompts/orchard-care-brief.prompt.md) + [fixture](../prompts/fixtures/orchard-care-brief.valid.json)
   - Flat JSON Schemas (`additionalProperties: false`), zero GPS/EXIF/email/PII fixtures, and mandatory app-side `minLength`/`maxLength` validation in [promptOutputSchemas.ts](../../src/domain/prompts/promptOutputSchemas.ts) *(provider constrained decoding ignores `minLength`/`maxLength`)*.
6. **PR Review & CI Automation:** [.pr_agent.toml](../../.pr_agent.toml) (`gemini/gemini-4-neon`, `reasoning_effort = "high"`, fallback `gemini/gemini-4-hydrogen`); read-only `npm run audit:prompts` wired into [ci-quality-and-security.yml](../../.github/workflows/ci-quality-and-security.yml).
7. **Explicitly `N/A` / Held Scope:**
   - **Live Multi-Stage LLM / Agent Runtime Pipeline inside Mobile Binary:** `N/A — not present in this repository` (prompts under `docs/prompts/` are durable structured-output contracts only).
   - **`.github/workflows/pr-review.yml`:** `N/A — not present in this repository` (PR-Agent config is standalone in `.pr_agent.toml`).
   - **`YOLO11n` Commercial GA Release:** **`BLOCKED — `CLOSED_TESTING_ONLY` / `AGPL_3_0_HOLD=ACTIVE`** (`weights/manifest.json` `ready: false`, `.onnx`/`.tflite` `PENDING_EXPORT`).
   - **Companion Web Admin / ML Studio (`walnutIQ-Web-app`):** External sibling repository (`Not Measured Locally`).
