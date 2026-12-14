---
id: EPIC-08
title: Negative Scope Fence (Won't Have) & Later Horizon
moscow: Wont # Explicit Won't Have — Phase 1 Negative Scope Fence & Later Exploratory Horizon
roadmap_horizon: Later
status: Deferred
priority: P2
required_adrs:
  - ADR-003
date: 2026-12-14
---

# EPIC-08: Negative Scope Fence (`Won't Have`) & `Later` Horizon

## Business Goal & User Value
Enforce the **Explicit Negative Scope Fence (`Won't Have — Phase 1`)** and **`Later` Horizon** rules from [ADR-003](../adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md) so regulatory custody triggers, IoT/drone ingestion, and multi-currency auction complexity cannot silently creep into Phase 1 (`Now`).

## Target Personas
- Commercial Cooperative Orchard Teams
- Wholesale Buyers & Logistics Partners
- Platform & ML Admin

## Negative Scope Fence (`Won't Have — Phase 1`) & `Later` Horizon Items
- **Regulated Payment Settlement (`Won't Have` in Phase 1 -> `Later`)**: In-app payment escrow, invoicing settlement, or funds custody (only partner-hosted regulated settlement via licensed 3rd-party provider, never custom custody, in `Later`).
- **Drone, Multispectral & IoT Ingestion (`Won't Have` in Phase 1 -> `Later`)**: Live drone imagery, multispectral satellite telemetry, IoT soil-probe ingestion, and live two-way Tuya actuator/valve control + external weather API feeds.
- **Automated Multi-Currency Wholesale Auction Bidding (`Won't Have` in Phase 1)**: Automated multi-currency bidding engines (beyond read-only `EP-05` buyer directory & lot CSV export).
- **Team & Platform Expansions (`Deferred`)**: Multi-user shared orchard editing/RBAC beyond `ADR-001` single-grower ownership, multi-crop non-walnut phenology, automated cloud GPU training + OTA `.tflite` hot-swapping, and full mobile i18n/RTL.

## Explicit Out of Scope (Even for Phase 2 Until Approved)
- Unregulated consumer social feeds or ad-supported adtech tracking inside the mobile client.
- Autonomous hardware actuator triggers running without explicit safety interlocks and user confirmation.

## Dependencies, PESTEL Invariants & Architectural Guardrails
- **Dependencies**: Successful `Now` (`EP-01`–`EP-04`) and `Next` (`EP-05`) field validation, regulatory/licensing sign-off for any 3rd-party settlement partner, and new ADRs (`ADR-004+`) superseding `ADR-001` / `ADR-003`.
- **PESTEL & Negative Scope Guardrails**: Moving any item out of `EPIC-08` requires updating `docs/epic/README.md` via Scope-Creep Change Control and verifying the `<= 60%` Must-Have ceiling.
- **Required ADR Boundaries**: `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Epic Acceptance Criteria
- [ ] Deferred stories remain untouched in `app/`, `src/`, `convex/`, and `web-app/` during v1 hardening.
- [ ] Prior to starting Phase 2, each promoted capability receives a dedicated ADR and security/compliance review.

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-015 | Phase 2 B2B Escrow & Multi-User Orchard Teams | Deferred | P2 | [US-015](./stories/US-015-phase2-b2b-escrow-and-shared-orchard-teams.md) |
| US-016 | Phase 2 Two-Way Tuya Control, Cloud OTA ML & Full i18n | Deferred | P2 | [US-016](./stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md) |
