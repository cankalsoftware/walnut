---
id: US-016
epic: EPIC-08
title: Phase 2 IoT Probes/Valves, Drone/Satellite, Cloud OTA ML & i18n
moscow: Wont # Negative Scope Fence (Won't Have Phase 1) & Later external weather/sensor API feeds
roadmap_horizon: Later
status: Deferred
priority: P2
required_adrs:
  - ADR-003
date: 2026-12-14
---

# US-016: Phase 2 Two-Way Tuya Control, Cloud OTA ML & Full i18n

## User Story
**As an** expanding orchard operator or platform admin in Phase 2 (v2),  
**I want** remote two-way Tuya irrigation valve control with hardware safety interlocks, multi-crop calendars/models, automated cloud GPU training + OTA `.tflite` delivery, and full multi-locale mobile i18n/RTL support,  
**So that** WalnutIQ scales across hardware automation, international regions, and additional tree nut crops.

## Acceptance Criteria (Given / When / Then)
- [ ] **Given** hardware fail-safe timers and confirmed device state ACKs, **When** a grower toggles an irrigation valve from mobile, **Then** Tuya cloud confirms valve state and bounds maximum runtime automatically.
- [ ] **Given** newly trained checksummed `.tflite` model releases, **When** mobile clients sync on `Wi-Fi`, **Then** updated weights validate checksum before switching active inference binaries.

## Not Included (Negative Scope / Won't Have Guardrail)
- Strictly excluded from Phase 1 (`Now`) per `ADR-003`: live drone imagery, multispectral satellite telemetry, IoT soil-probe ingestion/control (`Won't Have`), and uncommitted `Later` external weather/sensor API feeds.

## Technical & Architectural Touchpoints
- **Files / Modules**: Future extensions to `app/sensor-settings.tsx`, `src/services/weatherApiService.ts`, `src/services/yoloService.ts`, `weights/manifest.json`, `web-app/src/components/LocalTrainingTab.tsx`, mobile localization bundles.
- **Contracts / ADRs / PESTEL**: `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`; requires hardware-safety and OTA-signing ADRs prior to `Later` implementation.

## Verification
- Deferred until v1 post-launch Phase 2 kickoff gate.
