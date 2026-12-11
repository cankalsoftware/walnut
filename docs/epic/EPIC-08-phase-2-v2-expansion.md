---
id: EPIC-08
title: Phase 2 (v2) Deferred Expansion Scope
status: Deferred
priority: P2
date: 2026-12-11
---

# EPIC-08: Phase 2 (v2) Deferred Expansion Scope

## Business Goal & User Value
Capture all high-value product extensions explicitly excluded from v1 in a single structured backlog epic so post-launch expansion happens intentionally without destabilizing the v1 Google Play and field-sync release.

## Target Personas
- Commercial Cooperative Orchard Teams
- Wholesale Buyers & Logistics Partners
- Platform & ML Admin

## In Scope (Explicitly Deferred to Phase 2 / v2)
- In-app B2B financial escrow, milestone invoicing, and automated payment settlement gateways.
- Multi-user shared orchard editing, farm-hand / agronomist RBAC roles, and team conflict resolution beyond `ADR-001` single-grower ownership.
- Live two-way Tuya actuator and smart irrigation valve hardware commands (switching v1 read-only telemetry to remote control).
- Multi-crop / non-walnut tree crop phenology calendars and vision classes (e.g., pistachio, almond, hazelnut).
- Automated cloud GPU training cluster orchestration and OTA mobile `.tflite` weight delivery.
- Full multi-locale mobile app internationalization (i18n) and RTL localization across every screen.

## Explicit Out of Scope (Even for Phase 2 Until Approved)
- Unregulated consumer social feeds or ad-supported adtech tracking inside the mobile client.
- Autonomous hardware actuator triggers running without explicit safety interlocks and user confirmation.

## Dependencies, Security & Architectural Guardrails
- **Dependencies**: Successful v1 production release (`EPIC-07`), validated B2B marketplace liquidity (`EPIC-05`), and new ADRs (`ADR-002+`) superseding single-grower ownership where team workflows are introduced.
- **Guardrails**: Moving any item out of `EPIC-08` into active engineering requires updating `docs/epic/README.md` via the Scope-Creep Change Control Protocol first.

## Epic Acceptance Criteria
- [ ] Deferred stories remain untouched in `app/`, `src/`, `convex/`, and `web-app/` during v1 hardening.
- [ ] Prior to starting Phase 2, each promoted capability receives a dedicated ADR and security/compliance review.

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-015 | Phase 2 B2B Escrow & Multi-User Orchard Teams | Deferred | P2 | [US-015](./stories/US-015-phase2-b2b-escrow-and-shared-orchard-teams.md) |
| US-016 | Phase 2 Two-Way Tuya Control, Cloud OTA ML & Full i18n | Deferred | P2 | [US-016](./stories/US-016-phase2-tuya-valve-control-ota-models-and-i18n.md) |
