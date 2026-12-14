---
id: EPIC-04
title: Offline-First Harvest & Field Sync (ADR-001)
moscow: Must # EP-03 Harvest Offline Queue (Must 55% ceiling) + EP-04 Cloud Sync Backup (Should 25%)
roadmap_horizon: Now
status: Done
priority: P0
required_adrs:
  - ADR-001
  - ADR-003
date: 2026-12-14
---

# EPIC-04: Offline-First Harvest & Field Sync (`ADR-001`)

## Business Goal & User Value
Guarantee zero data loss and zero duplicate harvest-weight accounting in rural cellular dead zones by queueing scans, care logs, sensor snapshots, and harvest batches in local SQLite WAL storage and syncing strictly one record at a time over strong connections (`Wi-Fi`, `4G`, `5G`) with individual server ACKs and automatic 14-day local cleanup.

## Target Personas
- Walnut Producer / Grower
- Platform & ML Admin (Support/Operations)

## In Scope
- Convex schema additions (`harvestBatches` table, `by_local_field_id` on `orchardFields`, compound `by_user_and_local_record_id` on synced tables in `convex/schema.ts`).
- Single-grower field ownership enforcement (`convex/orchardFields.ts`, `convex/sync.ts` returning `OWNERSHIP_REJECTED` on cross-grower collision).
- Single-record sync mutation (`syncSingleOfflineRecord`) with structured payload parsing, deterministic error categorization (`PERMANENT_VALIDATION`, `OWNERSHIP_REJECTED`, `AUTH_EXPIRED`), and replay deduplication.
- Client SQLite WAL v3 queue (`src/services/sqliteCache.ts`), strong-signal detection (`src/services/networkQualityService.ts`), sequential FIFO queue runner (`src/services/offlineSyncService.ts`), provider wiring (`src/providers/ConvexClerkProvider.tsx`), and 14-day auto-purge.
- Adversarial conflict/fault-injection suite (`tests/offlineSync.adr001.test.ts`).

## Explicit Out of Scope (Scope-Creep Lock)
- Parallel or multi-record bulk batch upload as the primary sync path (Explicitly prohibited by `ADR-001` Decision 2).
- Multi-worker conflict CRDT merge / shared offline field editing (Tracked under `EPIC-08` / Phase 2 v2).
- Background native OS silent push wakeups when the app is terminated.

## Dependencies, PESTEL Invariants & Architectural Guardrails
- **Dependencies**: `expo-sqlite`, `@clerk/expo`, `convex`, Web/RN connectivity APIs.
- **PESTEL & Negative Scope Guardrails**: Must obey all 6 decisions in `docs/adrs/ADR-001-offline-harvest-batch-sync.md` (`one grower per field`, `FIFO 1-by-1 ACK`, `wifi/4g/5g gate`, `collision-resistant IDs`, `NEEDS_REVIEW` poison-pill isolation, `14-day post-sync purge only`) and `ADR-003` (`EP-03` / `EP-04` `Now` baseline).
- **Required ADR Boundaries**: `docs/adrs/ADR-001-offline-harvest-batch-sync.md`, `docs/adrs/ADR-003-portfolio-moscow-pestel-and-negative-scope-fence.md`.

## Epic Acceptance Criteria
- [x] Queue refuses auto-sync on `offline`, `2g`, or `3g` and pauses cleanly mid-queue if signal degrades.
- [x] Record `N+1` never uploads until record `N` receives a confirmed server ACK and SQLite commits `SYNCED`.
- [x] All 6 adversarial tests in `tests/offlineSync.adr001.test.ts` pass and `npm run typecheck` succeeds with zero errors.

## User Stories
| Story ID | Title | Status | Priority | File |
| :--- | :--- | :--- | :--- | :--- |
| US-007 | Sequential Offline Harvest Sync with Signal Gate | Done | P0 | [US-007](./stories/US-007-sequential-offline-harvest-sync-with-signal-gate.md) |
| US-008 | Single-Grower Field Ownership & 14-Day Auto-Purge | Done | P0 | [US-008](./stories/US-008-single-grower-ownership-and-14-day-local-purge.md) |
