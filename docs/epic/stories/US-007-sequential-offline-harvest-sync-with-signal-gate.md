---
id: US-007
epic: EPIC-04
title: Sequential Offline Harvest Sync with Signal Gate
moscow: Must # EP-03 Harvest Batch & Yield Weight Offline Queue (55% Must ceiling)
roadmap_horizon: Now
status: Done
priority: P0
required_adrs:
  - ADR-001
  - ADR-003
date: 2026-12-14
---

# US-007: Sequential Offline Harvest Sync with Signal Gate

## User Story
**As a** grower logging harvest batches in remote orchards,  
**I want** my offline scans, care logs, and harvest batches queued in SQLite WAL and uploaded strictly one entry at a time only on strong `Wi-Fi`, `4G`, or `5G` connections,  
**So that** weak `2G`/`3G` handoffs or single corrupt entries never cause silent overwrites, double-counted weights, or blocked queues.

## Acceptance Criteria (Given / When / Then)
- [x] **Given** connectivity is `offline`, `2g`, or `3g`, **When** automatic sync triggers, **Then** `isStrongConnectionForSync` returns `false` and items remain safely queued in SQLite as `PENDING_UPLOAD`.
- [x] **Given** multiple queued items exist and signal is `4g`, `5g`, or `wifi`, **When** `runSequentialSyncQueue` executes, **Then** items upload strictly 1-by-1 in FIFO (`createdAtMs ASC`) order through `api.sync.syncSingleOfflineRecord`, waiting for server ACK + SQLite `SYNCED` commit before starting record `N+1` and halting cleanly if signal drops mid-queue.
- [x] **Given** a server ACK fails to reach the client after commit or a row has a `PERMANENT_VALIDATION` / `OWNERSHIP_REJECTED` error, **When** retried or classified, **Then** duplicate replays deduplicate idempotently via `(userId, localRecordId)` and poison-pill entries move to `NEEDS_REVIEW` without blocking valid subsequent batches.

## Not Included (Negative Scope / Won't Have Guardrail)
- Primary multi-record bulk upload (`syncOfflineBatch` kept strictly as deprecated wrapper delegating item-by-item per `ADR-001`).

## Technical & Architectural Touchpoints
- **Files / Modules**: `src/services/offlineSyncService.ts`, `src/services/networkQualityService.ts`, `src/services/sqliteCache.ts`, `src/providers/ConvexClerkProvider.tsx`, `convex/sync.ts`, `convex/schema.ts`, `tests/offlineSync.adr001.test.ts`.
- **Contracts / ADRs / PESTEL**: `docs/adrs/ADR-001-offline-harvest-batch-sync.md` (Decisions 2, 3, 4, 5) + `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md` (`EP-03` offline harvest queue).

## Verification
- Execute `node --experimental-strip-types --test tests/offlineSync.adr001.test.ts` (6/6 passing) and `npm run typecheck`.
