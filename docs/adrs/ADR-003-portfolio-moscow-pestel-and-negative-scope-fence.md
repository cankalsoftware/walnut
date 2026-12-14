---
id: ADR-003
title: Portfolio MoSCoW Boundaries (<= 60% Must Ceiling), WSJF Now-Next-Later Roadmap & PESTEL Invariants
status: Accepted
date: 2026-12-14
applies_to:
  - docs/epic/
  - app/
  - src/
  - convex/
  - web-app/
epics:
  - EP-01
  - EP-02
  - EP-03
  - EP-04
  - EP-05
  - EPIC-01
  - EPIC-02
  - EPIC-03
  - EPIC-04
  - EPIC-05
  - EPIC-06
  - EPIC-07
  - EPIC-08
moscow_tier: Must (55%) / Should (25%) / Could (20%) / Wont_Fence
roadmap_horizon: Now / Next / Later
pestel_invariants:
  - Political/Legal: Zero in-app payment escrow, invoicing settlement, or funds custody in Phase 1 (regulatory perimeter trigger)
  - Technological: Rural dead-zone offline-first field operation committed before cloud/AI/marketplace expansion
  - Environmental/Safety: Strict walnut phenology & read-only field logs before IoT hardware probe/actuator or drone/multispectral telemetry
  - Economic: Strict <= 60% DSDM Must-Have effort ceiling protecting Should/Could delivery buffers
supersedes: null
---

# ADR-003: Portfolio MoSCoW Boundaries (<= 60% Must Ceiling), WSJF Now-Next-Later Roadmap & PESTEL Invariants

## Context
As WalnutIQ evolved across 4 platform tiers (mobile app, Convex backend, Web Admin/ML Studio, Python YOLO pipeline), pre-PMF prototypes crossed beyond core offline orchard utility into live commerce, B2B multi-currency trading, sensor telemetry, and CV pipelines. To stop uncontrolled scope creep before public release, WalnutIQ locks authoritative **Portfolio MoSCoW Boundaries**, **WSJF (Cost of Delay / Job Size) Now–Next–Later Sequencing**, and **PESTEL Invariants** directly into governance.

- **PESTEL, MoSCoW & WSJF Alignment**: Protects the **55% Must-Have** commitment (`<= 60%` DSDM ceiling), preserves **25% Should Have** + **20% Could Have** contingency, commits `EP-01`–`EP-04` to **Now**, defers `EP-05` + assisted CV prototyping to **Next**, isolates external/payment integrations in **Later**, and erects a hard **`Won't Have — Phase 1` Negative Scope Fence** against regulatory and hardware complexity triggers.

## Decision

### 1. Portfolio MoSCoW Effort Allocation & Boundaries
- **Must Have (`55%` planned effort — safely under `60%` DSDM ceiling)**:
  - **`EP-01` Offline Orchard Plot & Tree-Block Registry**: Local-first block/plot capture and mapping (`EPIC-01`, `EPIC-02` core, `EPIC-07` baseline).
  - **`EP-02` Seasonal Tree Care, Irrigation & Frost-Event Field Log**: Year-round walnut lifecycle checklists, countdowns, and field log capture (`EPIC-02` care calendar).
  - **`EP-03` Harvest Batch & Yield Weight Recording with Offline Queueing**: SQLite WAL offline harvest/scan queue with unique IDs (`EPIC-04` / `ADR-001` client queue).
- **Should Have (`25%` planned effort)**:
  - **`EP-04` Sync-on-Reconnect Cloud Backup & Multi-Device Conflict Resolution**: Sequential 1-by-1 FIFO sync, single-grower `OWNERSHIP_REJECTED` enforcement, idempotency, and 14-day purge (`EPIC-04` / `ADR-001` server sync).
- **Could Have (`20%` planned effort — protected delivery contingency)**:
  - **`EP-05` Read-Only Wholesale Buyer Contact Directory & Harvest Lot CSV Export**: Passive buyer directory lookup and grower-initiated harvest lot CSV export (`EPIC-05` scoped subset).
- **Won't Have — Phase 1 (Explicit Negative Scope Fence)**:
  1. **No In-App Payment Escrow, Invoicing Settlement, or Funds Custody** (regulatory/KYC perimeter trigger — includes hardware checkout/escrow settlement).
  2. **No Live Drone Imagery, Multispectral Satellite Telemetry, or IoT Soil-Probe Ingestion** (blocks Tuya hardware ingestion/control and aerial/multispectral feeds from Phase 1 core commitment).
  3. **No Automated Multi-Currency Wholesale Auction Bidding Engine** (live B2B `price_offer` / multi-currency `TRY`/`USD`/`EUR` negotiation threads stay outside Phase 1 Must/Now commitments).

### 2. WSJF Now–Next–Later Roadmap Sequencing
- **`Now` (High Confidence — Committed to Field Trials & Core Release)**:
  - `EP-01`, `EP-02`, `EP-03`, `EP-04` (offline grower utility + reliable deferred cloud sync).
- **`Next` (Shaped — Pending Field Validation)**:
  - `EP-05` (read-only wholesale buyer directory + harvest lot CSV export/provenance sheets) + assisted CV yield estimation prototyping (`EPIC-03` / `EPIC-06`) **only once real orchard photo baselines exist**.
- **`Later` (Exploratory — Uncommitted)**:
  - Regulated partner-hosted wholesale settlement integration (via licensed third-party payment provider, never custom custody) and external live weather/sensor API feeds (`weatherApiService.ts`, Tuya IoT feeds).

## Consequences
- **Positive**: Establishes an unambiguous line between committed Phase 1 (`Now`: `EP-01`–`EP-04`), validation-gated `Next` (`EP-05` + CV prototyping), `Later` exploratory integrations, and `Won't Have` forbidden zones.
- **Trade-offs**: Already-prototyped subsystems in `app/` and `convex/` (`app/shop.tsx`, `app/(tabs)/community.tsx`, live B2B `price_offer` threads, `app/sensor-settings.tsx`, `weatherApiService.ts`, and simulated CV capture) are formally classified as **Premature Scope Creep / Over-Built Prototypes** requiring Launch-Ring gating or explicit Phase 2 deferral before public launch unless promoted via ADR supersession.

## Agent Guardrails (Non-Negotiable)
- **MUST**: Keep `Must Have` effort strictly `<= 60%` (`EP-01`–`EP-03`); verify every new feature request against `docs/epic/README.md` before writing code.
- **MUST NOT**: Build or enable in-app payment escrow, funds custody, automated multi-currency auction bidding, drone/multispectral telemetry, or live IoT soil-probe ingestion inside Phase 1 (`Now`) flows.
- **MUST**: Require harvest-lot exports in `EP-05` to operate as offline/read-only CSV export + read-only buyer directory prior to introducing interactive marketplace negotiations in later phases.
- **MUST**: Gate any `Next` (`EP-03`, `EP-05`, `EPIC-06`) or `Later` (weather/sensor/payment) prototype surface behind explicit launch configuration or `EPIC-08` deferral when preparing a focused Phase 1 release.
- **MUST**: Record any approved horizon promotion (`Later`/`Next` -> `Now`) by superseding this ADR (`ADR-004+`) and updating `docs/epic/README.md` + `docs/project-log.md`.

## Verification
- Confirm all files in `docs/epic/` (`README.md`, `concepts-brief.md`, `EPIC-01..08`, `stories/US-001..016`) reflect `EP-01..05` MoSCoW (`<= 60%` Must ceiling), WSJF `Now/Next/Later`, and `Won't Have` Negative Scope Fence alignment with zero broken links.
