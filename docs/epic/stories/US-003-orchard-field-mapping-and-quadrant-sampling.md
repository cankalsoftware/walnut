---
id: US-003
epic: EPIC-02
title: Orchard Field Mapping & 4-Quadrant Sampling
status: Done
priority: P0
date: 2026-12-11
---

# US-003: Orchard Field Mapping & 4-Quadrant Sampling

## User Story
**As a** walnut producer,  
**I want** to register orchard blocks with GPS boundary pins, tree count, variety, spacing, and 4-quadrant tree sampling records,  
**So that** I can track per-field estimated yield and attach evidence blobs for orchard planning and crop insurance.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** a signed-in grower opens Orchard Fields, **When** they drop boundary pins on the map picker and save a field, **Then** `upsertOrchardField` stores coordinates, `treeCount`, `areaHectares`, and 4-quadrant yield estimates in `orchardFields`.
- [x] **Given** an existing `localFieldId` already belongs to Grower A, **When** Grower B tries to claim or update that `localFieldId`, **Then** `convex/orchardFields.ts` rejects the write with `OWNERSHIP_REJECTED`.

## Not Included (Scope Guardrail)
- Multi-grower field sharing or crew task assignment on another grower's block (`EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `src/components/OrchardFieldsSection.tsx`, `src/components/FieldGoogleMapPicker.tsx`, `src/components/FieldGoogleMapPicker.web.tsx`, `src/components/FieldNeighborhoodSnapshot.tsx`, `src/utils/orchardGeometry.ts`, `convex/orchardFields.ts`.
- **Contracts / ADRs**: `docs/adrs/ADR-001-offline-harvest-batch-sync.md` (Decision 1 single-grower lock).

## Verification
- Run `npm run typecheck` and `node --experimental-strip-types --test tests/offlineSync.adr001.test.ts`.
