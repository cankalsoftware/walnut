---
id: US-004
epic: EPIC-02
title: Year-Round Care Calendar & Sensor Telemetry
moscow: Must # Core Care Calendar = Must (EP-02); External Weather/Tuya IoT = Later/Won't Scope Drift
roadmap_horizon: Now # Care Log = Now; External Weather/Sensor Feeds = Later
status: Done # Scope drift flagged under ADR-003 for sensor/weather feeds
priority: P0
required_adrs:
  - ADR-003
date: 2026-12-14
---

# US-004: Year-Round Care Calendar & Sensor Telemetry

## User Story
**As a** walnut grower,  
**I want** an annual care calendar tailored to my soil type with overdue alerts alongside weather and Tuya smart sensor telemetry cards,  
**So that** I never miss critical irrigation, Zinc/Boron feeding, blight spray, or winter chill-hour windows.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** global `careDefaults` and grower `orchardOverrides` exist in Convex, **When** the Care Plan tab opens, **Then** upcoming tasks, cycle countdowns, and `OverdueCareAlertModal` alerts compute dynamically for the grower's soil and location zone.
- [x] **Given** sensor slots and weather feeds load on the dashboard, **When** telemetry updates or admin broadcasts arrive, **Then** `OrchardSensorCard` and `OrchardNotificationCenterModal` display readable metrics and visual guides (`CareVisualGuideModal`).

## Not Included (Negative Scope / Won't Have Guardrail)
- **Phase 1 Negative Scope Fence (`ADR-003`)**: Live IoT soil-probe ingestion, two-way automated Tuya valve actuation, and committing external live weather/sensor API feeds to `Now` (these sit in `Later` / `Won't Have` until promoted by ADR; existing `sensor-settings.tsx` and `weatherApiService.ts` telemetry slots are flagged as premature scope drift).

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/(tabs)/calendar.tsx`, `app/(tabs)/analytics.tsx`, `app/sensor-settings.tsx`, `src/data/walnutLifecycle.ts`, `src/services/weatherApiService.ts`, `src/components/OrchardSensorCard.tsx`, `src/components/OverdueCareAlertModal.tsx`, `src/components/OrchardNotificationCenterModal.tsx`, `src/components/CareVisualGuideModal.tsx`, `convex/careBroadcasts.ts`.
- **Contracts / ADRs / PESTEL**: Convex `careDefaults`, `orchardOverrides`, `careCards`, `careNotifications`, `tuyaSensorSnapshots`; `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Verification
- Run `npm run typecheck` and verify calendar countdowns, care modals, and sensor settings render cleanly in both light and dark modes.
