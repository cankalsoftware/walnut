---
id: EPIC-02
title: Orchard Fields, Annual Care Calendar & Sensors
moscow: Must # EP-01 Offline Plot Registry + EP-02 Seasonal Care/Frost Log (Live Sensor/Weather = Later scope drift)
roadmap_horizon: Now # Core EP-01/EP-02 = Now; Tuya/Weather telemetry = Later
status: Done
priority: P0
required_adrs:
  - ADR-001
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# EPIC-02: Orchard Fields, Annual Care Calendar & Sensors

## Business Goal & User Value
Empower walnut growers to register mapped orchard blocks, perform 4-quadrant yield sampling, follow an annual agronomic calendar tailored to soil and climate zones, and monitor live weather alongside Tuya orchard sensor telemetry.

## Target Personas
- Walnut Producer / Grower
- Dual-Role Producer-Wholesaler

## In Scope
- Orchard dashboard (`app/(tabs)/index.tsx`) with block management (`OrchardFieldsSection.tsx`), interactive map boundary picker (`FieldGoogleMapPicker.tsx`, `FieldNeighborhoodSnapshot.tsx`), geometry helpers (`src/utils/orchardGeometry.ts`), and 4-quadrant sampling persistence (`convex/orchardFields.ts`).
- Year-round walnut care plan (`app/(tabs)/calendar.tsx`, `src/data/walnutLifecycle.ts`) with pruning, irrigation, NPK/Zinc/Boron fertilization, blight/husk-fly, harvest, and winter chill-hour cycles plus overdue alerts (`OverdueCareAlertModal.tsx`, `CareVisualGuideModal.tsx`) and admin broadcast sync (`convex/careBroadcasts.ts`).
- Live Tuya sensor slot telemetry (`OrchardSensorCard.tsx`, `app/sensor-settings.tsx`), weather integration (`src/services/weatherApiService.ts`), free-only zero-key tile maps (`mapTileProviders.ts`) with grower-permitted offline field tile packs (`offlineMapCacheService.ts`, SQLite `offline_map_packs`), and seasonal analytics (`app/(tabs)/analytics.tsx`).

## Explicit Out of Scope (Scope-Creep Lock)
- Live two-way Tuya actuator / irrigation valve control AND **Phase 1 IoT soil-probe ingestion / live drone / multispectral telemetry** (`Won't Have` Negative Scope Fence in `ADR-003`; external weather & sensor feeds belong in `Later` horizon).
- Note (**Scope Drift Flag**): Existing Tuya slot UI (`app/sensor-settings.tsx`, `OrchardSensorCard.tsx`) and live Open-Meteo API polling (`src/services/weatherApiService.ts`) exceed `EP-01`/`EP-02` `Now` boundaries and must remain offline-optional / gated under `ADR-003`.
- Multi-grower shared field editing or farm-hand RBAC (`EPIC-08` / Phase 2 v2; blocked by `ADR-001` single-grower lock).
- Non-walnut tree crop phenology calendars (`EPIC-08` / Phase 2 v2).

## Dependencies, PESTEL Invariants & Architectural Guardrails
- **Dependencies**: Convex (`orchardFields`, `careDefaults`, `orchardOverrides`, `careCards`, `careNotifications`), free map tile providers (`esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap`), `offlineMapCacheService.ts`, Expo Notifications, and optional Weather API.
- **PESTEL & Negative Scope Guardrails**: Single-grower ownership per `localFieldId` enforced at `convex/orchardFields.ts` (`ADR-001` Decision 1); zero IoT soil-probe ingestion or drone/multispectral telemetry in Phase 1 (`ADR-003`).
- **Required ADR Boundaries**: `docs/adrs/ADR-001-offline-harvest-batch-sync.md`, `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Epic Acceptance Criteria
- [x] Growers can create/update orchard blocks with GPS pins, spacing, tree counts, and 4-quadrant yield estimates.
- [x] Daily/weekly care schedules reflect global admin `careDefaults` combined with per-grower `orchardOverrides`.
- [x] Orchard dashboard renders sensor telemetry cards and overdue care alerts cleanly in light and dark modes.

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-003 | Orchard Field Mapping & 4-Quadrant Sampling | Done | P0 | [US-003](./stories/US-003-orchard-field-mapping-and-quadrant-sampling.md) |
| US-004 | Year-Round Care Calendar & Sensor Telemetry | Done | P0 | [US-004](./stories/US-004-year-round-care-calendar-and-sensor-telemetry.md) |
