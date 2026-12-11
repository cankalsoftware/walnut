---
id: US-016
epic: EPIC-08
title: Phase 2 Two-Way Tuya Control, Cloud OTA ML & Full i18n
status: Deferred
priority: P2
date: 2026-12-11
---

# US-016: Phase 2 Two-Way Tuya Control, Cloud OTA ML & Full i18n

## User Story
**As an** expanding orchard operator or platform admin in Phase 2 (v2),  
**I want** remote two-way Tuya irrigation valve control with hardware safety interlocks, multi-crop calendars/models, automated cloud GPU training + OTA `.tflite` delivery, and full multi-locale mobile i18n/RTL support,  
**So that** WalnutIQ scales across hardware automation, international regions, and additional tree nut crops.

## Acceptance Criteria (Given / When / Then)
- [ ] **Given** hardware fail-safe timers and confirmed device state ACKs, **When** a grower toggles an irrigation valve from mobile, **Then** Tuya cloud confirms valve state and bounds maximum runtime automatically.
- [ ] **Given** newly trained checksummed `.tflite` model releases, **When** mobile clients sync on `Wi-Fi`, **Then** updated weights validate checksum before switching active inference binaries.

## Not Included (Scope Guardrail)
- Strictly excluded from v1 releases (`EPIC-01`–`EPIC-07`).

## Technical & Architectural Touchpoints
- **Files / Modules**: Future extensions to `app/sensor-settings.tsx`, `src/services/yoloService.ts`, `weights/manifest.json`, `web-app/src/components/LocalTrainingTab.tsx`, mobile localization bundles.
- **Contracts / ADRs**: Requires hardware-safety and OTA-signing ADRs prior to Phase 2 implementation.

## Verification
- Deferred until v1 post-launch Phase 2 kickoff gate.
