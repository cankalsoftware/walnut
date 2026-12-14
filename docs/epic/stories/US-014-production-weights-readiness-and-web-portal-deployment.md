---
id: US-014
epic: EPIC-07
title: Production YOLO Weights Readiness & Portal Release
moscow: Could # CV weights align with Next horizon unless promoted to Now launch bundle
roadmap_horizon: Next
status: Planned
priority: P1
required_adrs:
  - ADR-002
  - ADR-003
date: 2026-12-14
---

# US-014: Production YOLO Weights Readiness & Portal Release

## User Story
**As a** release engineer shipping WalnutIQ v1,  
**I want** real trained canopy and ground `.tflite` weights bundled in `weights/` with `ready: true` (`fallbackSimulation: false`) and the companion `walnut.pinarlik.com` web admin portal deployed and smoke-tested,  
**So that** growers receive real on-device AI walnut counts and production telemetry sync out of the box.

## Acceptance Criteria (Given / When / Then)
- [ ] **Given** trained canopy (`walnut_canopy`) and ground (`walnut_ground`) models exported via `export_weights.py`, **When** inspecting `weights/manifest.json`, **Then** both entries point to valid `.pt`/`.tflite` files with `ready: true` and `fallbackSimulation: false`.
- [ ] **Given** the release candidate commit, **When** executing CI/local release checks across mobile, offline sync tests, and `web-app/`, **Then** `npm run typecheck`, `tests/offlineSync.adr001.test.ts`, and `web-app` `vite build` all pass cleanly.

## Not Included (Negative Scope / Won't Have Guardrail)
- Dynamic OTA cloud model CDN swaps (`EPIC-08` / `Later`) or drone/multispectral CV models (`Won't Have — Phase 1` in `ADR-003`).

## Technical & Architectural Touchpoints
- **Files / Modules**: `weights/manifest.json`, `weights/canopy/`, `weights/ground/`, `web-app/package.json`, `web-app/src/App.tsx`, `tests/offlineSync.adr001.test.ts`.
- **Contracts / ADRs / PESTEL**: `EPIC-03` (`US-006`), `docs/adrs/ADR-001-offline-harvest-batch-sync.md`, `docs/adrs/ADR-002-free-maps-offline-tiles-and-shop-orders.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Verification
- Run `npm run typecheck`, `node --experimental-strip-types --test tests/offlineSync.adr001.test.ts`, `npm --prefix web-app run build`, and confirm `weights/manifest.json` flags (`ready: true`, `fallbackSimulation: false`).
