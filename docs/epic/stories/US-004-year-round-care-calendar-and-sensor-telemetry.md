---
id: US-004
epic: EPIC-02
title: Year-Round Care Calendar & Sensor Telemetry
status: Done
priority: P0
date: 2026-12-11
---

# US-004: Year-Round Care Calendar & Sensor Telemetry

## User Story
**As a** walnut grower,  
**I want** an annual care calendar tailored to my soil type with overdue alerts alongside weather and Tuya smart sensor telemetry cards,  
**So that** I never miss critical irrigation, Zinc/Boron feeding, blight spray, or winter chill-hour windows.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** global `careDefaults` and grower `orchardOverrides` exist in Convex, **When** the Care Plan tab opens, **Then** upcoming tasks, cycle countdowns, and `OverdueCareAlertModal` alerts compute dynamically for the grower's soil and location zone.
- [x] **Given** sensor slots and weather feeds load on the dashboard, **When** telemetry updates or admin broadcasts arrive, **Then** `OrchardSensorCard` and `OrchardNotificationCenterModal` display readable metrics and visual guides (`CareVisualGuideModal`).

## Not Included (Scope Guardrail)
- Two-way automated solenoid valve actuation via Tuya hardware (Deferred to `EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `app/(tabs)/calendar.tsx`, `app/(tabs)/analytics.tsx`, `app/sensor-settings.tsx`, `src/data/walnutLifecycle.ts`, `src/services/weatherApiService.ts`, `src/components/OrchardSensorCard.tsx`, `src/components/OverdueCareAlertModal.tsx`, `src/components/OrchardNotificationCenterModal.tsx`, `src/components/CareVisualGuideModal.tsx`, `convex/careBroadcasts.ts`.
- **Contracts / ADRs**: Convex `careDefaults`, `orchardOverrides`, `careCards`, `careNotifications`, `tuyaSensorSnapshots`.

## Verification
- Run `npm run typecheck` and verify calendar countdowns, care modals, and sensor settings render cleanly in both light and dark modes.
