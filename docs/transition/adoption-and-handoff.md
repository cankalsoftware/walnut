# Dead-Infra Audit, ELS / RACI Handoff & Change Adoption (`WalnutIQ`)

> **Baseline Commit**: `e0a426530584af994feae7f09563349b338621fe` (`v0.9.0-rc1`)  
> **Posture**: Read-only dead-infrastructure audit — **zero files deleted automatically**. Confirm any cleanup candidate with the owner before pruning.

---

## 1. Dead-Infra Check Ledger (Read-Only)

| Surface | Item / Path | Classification | Evidence / Note | Recommended Action |
| :--- | :--- | :--- | :--- | :--- |
| **CI Workflows** | `.github/workflows/ci-quality-and-security.yml` | `Active` | 40-char SHA-pinned CI running `npm run test:all`, `npm audit`, and Trivy `v0.35.0` | Keep |
| **Deployment Blueprint** | `docs/deployment/stage-09-deploy.example.yml` | `Intentional Reference (Keep)` | Example manual `workflow_dispatch` blueprint (kept under `docs/deployment/`) | Keep |
| **Reference Infra** | `infra/reference-coolify/*` | `Intentional Reference (Keep)` | Explicitly labeled **Reference Pattern Only — No Live VPS Connected** | Keep |
| **ML Export Manifest** | `infra/ml-export/*` | `Active` | Tracks `PENDING_EXPORT` weights, real `weights/manifest.json` SHA-256, and `AGPL-3.0` hold | Keep |
| **External Contract** | `docs/architecture/contracts/openapi.yaml` | `Intentional Reference (Keep)` | Documents FastAPI routes hosted in separate `walnutIQ-Web-app` ML Studio repo | Keep |
| **Launch-Ring Gated Surfaces** | `app/shop.tsx`, `app/(tabs)/community.tsx`, `convex/shop.ts`, `src/services/weatherApiService.ts` | `Intentional Reference (Keep)` | Disabled in default `phase1` via `EXPO_PUBLIC_LAUNCH_RING=phase1` (`ADR-004`) | Keep gated |
| **Env Keys (Unused in Code)** | `EXPO_PUBLIC_TUYA_CLIENT_ID`, `EXPO_PUBLIC_TUYA_REGION`, `EXPO_PUBLIC_STRIPE_CHECKOUT_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | `Candidate for Cleanup` | Present in `.env.example` as Phase 2 / optional checkout placeholders; zero `process.env.*` reads in current `src/`, `app/`, or `convex/` | Confirm w/ owner whether to prune or mark `# Phase 2` |
| **Env Keys (Read in Code, Missing from `.env.example`)** | `CLERK_SECRET_KEY` (`convex/users.ts:765`), `EXPO_PUBLIC_WEATHERAPI_KEY` (`src/services/weatherApiService.ts:410`) | `Unknown — Confirm With Owner` | Config-doc drift: read at runtime, absent from `.env.example` | Add names (placeholders only) to `.env.example` |
| **Superseded 14-Day Helpers** | `markSingleRecordSyncedInSqlite`, `markRecordsSyncedInSqlite`, `purgeExpiredSyncedInSqlite`, `runFourteenDayAutoPurge`, `eligibleForPurgeCount` | `Candidate for Cleanup` | Superseded by `ADR-005` immediate post-ACK deletion (`deleteSyncedRecordInSqlite`); kept for backward-compat / existing property tests | Deprecate cleanly in a future PR |
| **Local-Only Research** | `docs/walnut-agronomy-sources-research.md` | `Intentional Reference (Keep)` | Local-only USDA / CWB / MSU Extension notes (gitignored by `docs/*`) | Keep local-only |

---

## 2. Stakeholder Handoff & RACI Matrix

*(R = Responsible, A = Accountable, C = Consulted, I = Informed)*

| Activity / Artefact | Product / Business Owner | Engineering Maintainer | Operations / Support | Legal / Compliance |
| :--- | :---: | :---: | :---: | :---: |
| Release Go / No-Go (`orr-checklist.md`) | `A` | `R` | `C` | `C` |
| Incident Triage & Rollback (`runbooks/02`, `03`) | `I` | `R` | `A` | `I` |
| Onboarding & KCS v6 Living Docs (`onboarding/`) | `C` | `R` | `R` | `I` |
| Privacy, Complaints Intake & Licence Gates (`AGPL-3.0`, DPIA) | `A` | `C` | `R` | `R` |
| Secret & Token Rotation (`runbooks/04`) | `I` | `R` | `C` | `I` |
| Convex Snapshot Backup & Restore (`runbooks/05`) | `I` | `R` | `A` | `I` |

### Handoff Package Notes
- **Escalation Roster:** `Pending Human Assignment` *(add primary & backup owners outside Git or via ticket queue before Closed Testing starts)*.
- **Support Triage Macros (Starter Topics):**
  1. *Offline Data Still Queued*: Confirm Wi-Fi / 4G / 5G signal (`@react-native-community/netinfo`), sign-in state (`AUTH_EXPIRED`), and reassure grower that zero rows are deleted until cloud `SYNCED` approval.
  2. *5-Day Warning Pop-Up*: Explain device-loss risk, advise **not** uninstalling or clearing app storage, and guide tap on **Sync Now**.
  3. *Camera Shows `CALIBRATION` Preview*: State honestly that `.tflite` weights are still pending (`weights/manifest.json` `ready: false`) and growers can use the manual override stepper.
  4. *CSV Export Blocked by Unsynced Rows*: Explain cloud-only rule (`ADR-005`) — finish uploading queued records first so local and cloud totals are never mixed.
- **Known Limitations & SLE Targets:**
  - `weights/manifest.json` remains `ready: false` (`CALIBRATION` preview; `AGPL-3.0` hold active).
  - Target initial pilot support response window: `<= 2 business days` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.
- **Data-Protection Complaints Intake:**
  - Current route: `app/legal.tsx` displays controller email configured via `EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL` (`privacy@walnutiq.app` fallback).
  - **Action Required**: Confirm a dedicated intake inbox/form and formal acknowledgement/resolution workflow before public launch; **flag applicable statutory deadlines (e.g., UK DUAA / ICO / Türkiye KVKK Law No. 6698) for human legal counsel verification** (do not hardcode unverified statutory deadlines in app copy).

---

## 3. Organisational Change Management & Resistance Mitigation

| Model | Focus Area | Concrete `WalnutIQ` Action / Status |
| :--- | :--- | :--- |
| **Prosci ADKAR** | Individual adoption (`Awareness`, `Desire`, `Knowledge`, `Ability`, `Reinforcement`) | **Awareness**: Explain why offline SQLite clears after cloud approval + why 5-day warning protects harvests. **Desire**: Emphasize zero lost dead-zone logs and single authoritative CSV export. **Knowledge**: 1-page quick-start card (`onboarding/`). **Ability**: Pilot sessions (`G-P1`–`G-P5`) with gloved daylight tasks. **Reinforcement**: KCS v6 updates + clean sync status feedback. |
| **Kotter's 8-Step Process** | Organisational momentum & iterative accelerators | Start with a small **Closed Testing** pilot cohort (`cutover-plan.md`), demo quick wins (offline capture -> instant Wi-Fi FIFO sync -> clean cloud CSV), communicate plainly in release notes without jargon, and gate public GA behind human sign-off. |
| **William Bridges' Transition Model** | Supporting humans through `Endings`, `Neutral Zone`, and `New Beginnings` | **Endings**: Acknowledge retiring ad-hoc paper/spreadsheet logs only after 2 clean pilot cycles. **Neutral Zone**: Run parallel pilot overlap with the 5-day warning pop-up and `FEATURE_CLOUD_SYNC_ENABLED` kill switch as safety nets. **New Beginnings**: Reinforce trust with honest `CALIBRATION` AI labels and `< 75%` human override controls. |
