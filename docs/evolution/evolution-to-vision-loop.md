# Evolution-to-Vision Feedback Loop (`WalnutIQ`, Cycle-02)

> **Purpose:** Map verified Cycle-01 operational, testing, security, and licence learnings cleanly back into **Stage 1** ([../epic/README.md](../epic/README.md) and [../project-log.md](../project-log.md)) **without** violating the `ADR-003` Portfolio MoSCoW ceiling (`<= 60%` Must Have) or **Negative Scope Fence (`Won't Have`)**.  
> **Prioritization Note:** Effort bands and target windows below are planning estimates marked **`[ESTIMATE / ASSUMPTION — NOT SIMULATED]`**.

---

## 1. Prioritized Cycle-02 Backlog Candidates (Feeding Back to Stage 1)

| Priority | Item | Origin (Stage 7–11) | Stage 1 Target (`docs/epic/` / `project-log.md`) | MoSCoW & Horizon Check | Gate / Prerequisite |
| :-: | :--- | :--- | :--- | :---: | :--- |
| **P0** | Execute live EAS Android preview build (`BLK-02`), `.maestro/` & SBTM device run (`BLK-05`), and Gate 3 human usability study (`BLK-06`) | Stage 7 & 10 | `EPIC-07` (`US-013`) & `docs/project-log.md` | **Must (`Now`)** — *already in 55% Must* | Android hardware + `5` human growers (`G-P1`–`G-P5`) |
| **P0** | Resolve `AGPL-3.0` commercial hold (`BLK-03`): choose Enterprise License, `AGPL-3.0` disclosure, or **`Apache-2.0`/`MIT` detector swap** (`ADR-008`) | Stage 8, 9 & 11 | `EPIC-03` (`US-006`) & `ADR-008` | **Could (`Next`)** — *no Must ceiling impact* | Legal/IP + Product Owner sign-off |
| **P0** | Complete legal/DPO review of DPIA, complaints intake SLA, and **server-side EXIF/GPS + linkage-key deletion gate** before ML transfer | Stage 8, 10 & 11 | `EPIC-07` (`US-013`) & `docs/security/dpia-walnutiq.md` | **Must (`Now`)** — *compliance baseline* | Qualified legal / DPO / ICO verification |
| **P1** | Switch default weather API to **MET Norway (`CC-BY-4.0`)** or procure commercial **Open-Meteo** tier | Stage 8 & 11 | `EPIC-02` (`US-004`) | **Should / Later** *(gated in `phase1`)* | Commercial license decision |
| **P1** | Reconcile `2` missing runtime env key names (`CLERK_SECRET_KEY`, `EXPO_PUBLIC_WEATHERAPI_KEY`) in `.env.example` & verify Clerk 8-char policy + MFA | Stage 10 & 11 | `docs/project-log.md` & `docs/operations/orr-checklist.md` | Hygiene — *zero scope expansion* | Engineering Maintainer review |
| **P2** | Optional `knip` dead-code CI step & HITL pruning of `5` superseded 14-day SQLite purge helpers | Stage 10 & 12 | `EPIC-04` cleanup PR | Maintenance — *requires HITL approval* | `ADR-008` + green `npm run test:all` |
| **P2** | Run governed Cycle-02 experiment [`exp-01-batch-triage-hints.md`](./experiments/exp-01-batch-triage-hints.md) on wholesaler batch triage | Stage 5 & 12 | `EPIC-05` (`US-009` read-only subset) | **Could (`Next`)** — *zero escrow/custody* | Opt-in `analyticsTelemetry` & `expires_at` enforced |
| **P2** | Coordinated Expo SDK 58 upgrade to clear remaining `7` waived transitive advisories (`0` critical) | Stage 7 & 12 | `EPIC-01` / `EPIC-07` maintenance | Maintenance — *no breaking `--force`* | Upstream Expo SDK 58 stability |

---

## 2. Negative Scope Fence Enforcement Check (`ADR-003` — Cycle-02)

Every item entering Stage 1 from Cycle-02 **must** pass all three checks before implementation:
- [x] **No in-app payment escrow, invoicing settlement, or funds custody** (Phase 1 `Won't Have` remains locked in `EPIC-08` and gated by `EXPO_PUBLIC_LAUNCH_RING=phase1`).
- [x] **No live drone imagery, multispectral satellite telemetry, or IoT soil-probe ingestion** in Phase 1.
- [x] **No automated multi-currency wholesale auction bidding engine** in Phase 1.
- [x] **DSDM Must Ceiling (`<= 60%`) preserved** (`55%` Must / `25%` Should / `20%` Could); any promotion from `Next`/`Later` into `Now` requires `/grill-me` review and a new ADR.

---

## 3. Loop Execution Cadence
1. **End of Pilot Hypercare (`2–4 weeks` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`):** Refresh [retrospective-cycle-01.md](./retrospective-cycle-01.md) with real pilot device metrics (zero PII).
2. **Stage 1 Sync:** Log approved Cycle-02 entries in [../project-log.md](../project-log.md) and update `status` inside the matching `docs/epic/` story in the same PR.
3. **Architecture & Contract Parity:** Update `docs/adrs/`, `docs/architecture/`, and `docs/ux/` before writing code if any Cycle-02 change touches schemas, sync order, or vision adapters.
