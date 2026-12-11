---
id: US-008
epic: EPIC-04
title: Single-Grower Field Ownership & 14-Day Auto-Purge
status: Done
priority: P0
date: 2026-12-11
---

# US-008: Single-Grower Field Ownership & 14-Day Auto-Purge

## User Story
**As a** walnut grower and data owner,  
**I want** every orchard field strictly bound to a single grower and synced local records automatically purged after 14 days while unsynced items stay protected forever,  
**So that** no other user can overwrite my field data and phone storage never fills up without risking unsynced harvests.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** an `orchardField` with `localFieldId` is owned by User A, **When** User B submits an update or harvest batch referencing that `localFieldId`, **Then** `convex/orchardFields.ts` and `convex/sync.ts` reject it with `OWNERSHIP_REJECTED` and the client quarantines the conflicting queue entry to `NEEDS_REVIEW`.
- [x] **Given** local SQLite holds `SYNCED` rows older than 14 days alongside `PENDING_UPLOAD`, `IN_FLIGHT`, and `NEEDS_REVIEW` rows of any age, **When** auto-purge runs on mount or post-sync, **Then** only expired `SYNCED` rows are deleted while all unsynced/review rows remain intact and stale `IN_FLIGHT` leases (`> 60_000 ms`) recover to `PENDING_UPLOAD`.

## Not Included (Scope Guardrail)
- Multi-grower shared field editing or manager/worker delegation (`EPIC-08` Phase 2 v2).

## Technical & Architectural Touchpoints
- **Files / Modules**: `convex/orchardFields.ts`, `convex/sync.ts`, `convex/schema.ts` (`by_local_field_id`, `harvestBatches`), `src/services/sqliteCache.ts`, `src/providers/ConvexClerkProvider.tsx`, `tests/offlineSync.adr001.test.ts`.
- **Contracts / ADRs**: `docs/adrs/ADR-001-offline-harvest-batch-sync.md` Decisions 1, 5, 6.

## Verification
- Execute `node --experimental-strip-types --test tests/offlineSync.adr001.test.ts` and `npm run typecheck`.
