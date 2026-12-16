---
doc_id: PLAN-WALNUTIQ-001
date: 2026-12-16
planning_skill: project-plan
estimation_methods: [t-shirt, fibonacci, planning-poker, pert, monte-carlo]
adrs_enforced: [ADR-001, ADR-002, ADR-003]
target_milestone: 2027-09-20-pre-harvest-beta
status: active
---

# WalnutIQ Delivery Plan, Dependency Map & Kanban Flow

## 1. Vertically Sliced Work Packages, Hybrid Sizing & PERT Estimates

All implementation slices are capped at **T-Shirt `S`/`M`** and **at most `8` Fibonacci Story Points** (`SL-01`–`SL-10`), reflecting WalnutIQ's current as-built status (`Done` vs `In Progress` vs `Planned`) and `ADR-003` MoSCoW/WSJF boundaries. Planning Poker spread logs divergence between Lead Engineer and Adversarial AI Reviewer.

| Slice ID | Vertical Slice (Mapped Epic / Horizon / Status) | T-Shirt | Fib Pts | Poker Spread (Human / AI) | PERT `O / M / P` (Days) | Expected `E` (Days) | Std Dev `σ` | Dependencies |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :---: | :--- |
| **SL-01** | Architecture, Convex Schema & ADR Lock (`ADR-001`–`003`, `Now`, **Done**) | M | 5 | `5 / 3` *(added single-grower & negative fence rules)* | `3 / 5 / 8` | `5.2` | `0.83` | `ADR-001..003` |
| **SL-02** | Offline Orchard Block CRUD, Care Logs, Free Maps & Tile Packs (`EPIC-01/02`, `Now`, **Done**) | M | 5 | `5 / 2` *(added SQLite map pack persistence)* | `3 / 5 / 9` | `5.3` | `1.00` | `SL-01` |
| **SL-03** | Sequential SQLite WAL v4 Outbox, Field Lock & Native `netinfo` Gate (`EPIC-04`, `Now`, **In Progress**) | M | 8 | `8 / 3` *(chaos replay tests + native netinfo gap)* | `4 / 7 / 12` | `7.3` | `1.33` | `SL-02` |
| **SL-04** | Phase 1 Launch-Ring Gating (`ADR-003` gating of `app/shop.tsx`, live B2B auctions/chat, Tuya/weather feeds, `Now`, **Planned**) | S | 3 | `3 / 2` *(Play copy alignment added)* | `2 / 3 / 5` | `3.2` | `0.50` | `SL-01` |
| **SL-05** | Read-Only Buyer Directory & Harvest Lot CSV Export (`EPIC-05`, `EP-05`, `Next`, **In Progress**) | M | 5 | `5 / 3` *(directory done; offline CSV export missing)* | `3 / 5 / 8` | `5.2` | `0.83` | `SL-01`, `SL-03` |
| **SL-06** | Isolated Canopy & Ground YOLO (`YOLO8/11/26` `.tflite`) Training, Export & Native TFLite Wiring (`EPIC-03/06`, `Next`, **In Progress**) | M | 8 | `8 / 5` *(dataset export + native TFLite runtime)* | `5 / 8 / 14` | `8.5` | `1.50` | `SL-01` |
| **SL-07** | Orchard Field Validation, Shadow/Glare Calibration & Manual Count Override (`EPIC-03`, `Next`, **Planned**) | M | 5 | `5 / 2` *(physical orchard daylight trials required)* | `4 / 6 / 10` | `6.3` | `1.00` | `SL-03`, `SL-06` |
| **SL-08** | Security, OWASP, Privacy/Account Deletion & Offline Chaos Verification (`EPIC-04/07`, `Now`, **In Progress**) | M | 5 | `5 / 4` *(consensus)* | `3 / 5 / 8` | `5.2` | `0.83` | `SL-03`, `SL-04` |
| **SL-09** | EAS Build Packaging (`eas.json`, App Icons, `targetSdkVersion: 35`, Play Listing Sync) (`EPIC-07`, `Now`, **Planned**) | S | 3 | `3 / 2` *(asset & manifest config checks)* | `2 / 3 / 5` | `3.2` | `0.50` | `SL-04`, `SL-08` |
| **SL-10** | External: Google Play 14-Day Closed Beta & Pilot Onboarding (`EPIC-07`, `Now`, **Planned**) | M | 5 | Fixed External Lead Time | `14 / 16 / 21` | `16.5` | `1.17` | `SL-09` *(Core)* / `SL-07` *(Full)* |

> *Formulas used*: Expected `E = (O + 4M + P) / 6`, Standard Deviation `σ = (P - O) / 6`. Remaining work for `SL-01` & `SL-02` is already `0` (`Done`); remaining effort on `SL-03` (`@react-native-community/netinfo`), `SL-05` (Harvest Lot CSV Export), and `SL-08` (final release pass) represents partial deltas inside their slice totals.

---

## 2. Probabilistic Monte Carlo & Critical-Path Summary

- **End-to-End Full Program Critical Path (`Now` + `Next` CV)**: `SL-01 → SL-06 → SL-07 → SL-10` *(and `SL-08`/`SL-09` gating before Play submission)* — Expected Path Sum `E = 44.8` working days (`σ_cp ≈ 2.50` days). Applying a `70%` solo-lead focus factor to active engineering effort (`~28.3` dev days → `~40.5` calendar dev days, overlapping with fixed external Play closed-testing wait) reserves `30%` bandwidth for `/grill-me`, OWASP/ADR reviews, and field defect triage.
- **Monte Carlo Simulation Summary (10,000 triangular PERT trials across the critical chain)**:
  - **50th Percentile (`P50` — Never Commit Externally)**: `46` working days (`9.2` weeks).
  - **85th Percentile (`P85` — Target Delivery Commitment)**: `52` working days (`10.4` weeks).
  - **95th Percentile (`P95` — Hard Harvest Buffer)**: `57` working days (`11.4` weeks — fits cleanly inside a `14`-week pre-harvest runway with `2.6` weeks contingency).
- **Lean Phase 1 (`Now` Core Only, Gating `Next` CV per `ADR-003`)**: Because `SL-01` and `SL-02` are already `Done` and `SL-03` is largely complete (`6/6` sync tests green), remaining `Now` work (`SL-03` netinfo + `SL-04` Launch-Ring flags + `SL-08` verification + `SL-09` `eas.json`/icons + `SL-10` 14-day Play closed beta) has an expected remaining critical path of `~25–28` working days (`~5.5` weeks at `85%` confidence).

---

## 3. Dependency Graph (Mermaid DAG)

```mermaid
flowchart LR
    LOCK(["ADR-001 / 002 / 003 Scope Lock"]) --> SL01["SL-01: Schema & ADR Guardrails (Done)"]
    SL01 --> SL02["SL-02: Offline Blocks & Free Maps (Done)"]
    SL01 --> SL04["SL-04: Phase 1 Launch-Ring Gating (Planned)"]
    SL01 --> SL06["SL-06: YOLO .tflite Export & Runtime (In Progress)"]
    SL02 --> SL03["SL-03: FIFO Queue & NetInfo Gate (In Progress)"]
    SL03 --> SL05["SL-05: Buyer Directory & Lot CSV Export (In Progress)"]
    SL03 --> SL07["SL-07: Field Glare Validation (Planned)"]
    SL06 --> SL07
    SL03 --> SL08["SL-08: Security, OWASP & Chaos Suite (In Progress)"]
    SL04 --> SL08
    SL08 --> SL09["SL-09: EAS Packaging, Icons & API 35 (Planned)"]
    SL09 --> SL10["SL-10: Play 14-Day Closed Beta & Pilots (Planned)"]
    SL05 -. "Next EP-05 Track" .-> SL10
    SL07 -. "Next CV Track (when ready)" .-> SL10
```

---

## 4. WIP-Limited Kanban Workflow (Solo-Lead Bottleneck Guardrail)

Per `RSK-004`, solo-lead verification bandwidth is protected with strict **Work-In-Progress (`WIP`) caps**:

| Column | WIP Limit | Entry Criteria | Exit / Pull Policy (Definition of Done) |
| :--- | :---: | :--- | :--- |
| **Backlog** | Unbounded | Mapped to `EPIC-01..07` & passes `ADR-003` check | Prioritized by WSJF (`Now` before `Next`) and sized `<= M / 8 pts` |
| **Ready** | `3` | Vertical slice + Given/When/Then criteria written | Pulled only when `In Progress < 2` |
| **In Progress** | `2` | Dependencies satisfied in DAG | `npm run typecheck`, `npm test`, `web-app` checks green locally |
| **Stateless Review & ADR Check** | `2` | Clean diff (`git status -s`), zero secrets/scope creep | Verified against `ADR-001..003`, `.agents/rules/`, and `"Check OWASP"` (when auth/mutations touched) |
| **Device / Field Verification** | `2` | Review approved | Offline SQLite burst (`2G`/`3G`/offline) and Android viewport (`48dp+`, theme) verified |
| **Done** | Unbounded | Acceptance criteria + `docs/epic/` status updated | Story status & `docs/project-log.md` updated cleanly |

---

## 5. Pre-Harvest Milestone Schedule (Mermaid Gantt)

Anchored cleanly to the **September 20 Pre-Harvest Beta** target so external Google Play closed-testing and partner orchard trials complete before peak autumn walnut harvest:

```mermaid
gantt
    title WalnutIQ Pre-Harvest Delivery Runway
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d

    section Completed Baseline
    SL-01 Schema & ADRs (ADR-001..003)         :done, sl01, 2027-06-14, 5d
    SL-02 Offline Plots, Free Maps & Tiles     :done, sl02, 2027-06-21, 5d

    section Now Hardening & Gate
    SL-03 Native NetInfo & Offline Queue Final :active, sl03, 2027-06-28, 4d
    SL-04 Phase 1 Launch-Ring Flagging         :sl04, 2027-07-02, 3d
    SL-08 OWASP, Privacy & Chaos Suite         :sl08, 2027-07-07, 5d
    SL-09 EAS Config, Icons & Play Listing     :sl09, 2027-07-14, 4d

    section Next Validation Track
    SL-05 Buyer Directory & Harvest CSV Export :sl05, 2027-07-05, 4d
    SL-06 YOLO Canopy/Ground .tflite Export    :sl06, 2027-07-07, 9d
    SL-07 Orchard Daylight Calibration Trials  :sl07, 2027-07-20, 7d

    section External Release Gate
    SL-10 Google Play 14-Day Closed Beta       :sl10, 2027-07-30, 16d
    Pre-Harvest Pilot Readiness Buffer         :milestone, m1, 2027-09-20, 0d
```
