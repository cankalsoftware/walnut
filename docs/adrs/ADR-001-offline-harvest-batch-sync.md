---
id: ADR-001
title: Single-Grower Offline-First Harvest & Field Sync Protocol
status: Accepted
date: 2026-12-11
applies_to:
  - convex/schema.ts
  - convex/orchardFields.ts
  - convex/sync.ts
  - src/services/networkQualityService.ts
  - src/services/offlineSyncService.ts
  - src/services/sqliteCache.ts
  - src/providers/ConvexClerkProvider.tsx
  - tests/offlineSync.adr001.test.ts
epics:
  - EPIC-04
  - EP-03
  - EP-04
moscow_tier: Must / Should # EP-03 Offline Queue (Must 55% ceiling) + EP-04 Cloud Sync Backup (Should 25%)
roadmap_horizon: Now
pestel_invariants:
  - Technological: Zero cellular reception rural orchard operation (SQLite WAL + Wi-Fi/4G/5G gate)
  - Legal/Operational: Strict single-grower field ownership preventing cross-tenant overwrites
supersedes: null
---

# ADR-001: Single-Grower Offline-First Harvest & Field Sync Protocol

- **Status**: Accepted
- **Date**: 2026-12-11
- **Scope**: `convex/schema.ts`, `convex/orchardFields.ts`, `convex/sync.ts`, `src/services/networkQualityService.ts`, `src/services/offlineSyncService.ts`, `src/services/sqliteCache.ts`, `src/providers/ConvexClerkProvider.tsx`
- **Verification Harness**: `tests/offlineSync.adr001.test.ts`

---

## 1. Context & Audited Baseline Defects

WalnutIQ operates in rural orchards with dead zones, 1-bar 2G/3G stalls, captive farm Wi-Fi portals, and intermittent 4G/5G/Wi-Fi handoffs. Prior to ADR-001, auditing the existing offline pipeline uncovered six structural risks for offline harvest-batch logging and field sync:

1. **Missing Domain Payload**: `offline_cache` stored only summary metadata (`title`, `sizeKb`), and `syncOfflineBatch` inserted hardcoded zeroes (`treeId: 'orchard-default'`, `detectedCount: 0`, `estimatedWeightKg: 0`) for YOLO scans.
2. **Timestamp-Only IDs & Silent Overwrites**: `cache-${Date.now()}` combined with `INSERT OR REPLACE` could overwrite records captured within the same millisecond or across NTP clock jumps.
3. **Cross-Tenant Idempotency Collision**: `yoloScans` and `careLogs` indexed `by_local_record_id` globally without `userId`, while `tuyaSensorSnapshots` scanned all user rows with `.collect()` in a loop.
4. **All-or-Nothing Bulk Mutation**: Uploading all `PENDING_UPLOAD` items in a single batch meant one malformed record rolled back every valid item behind it (poison-pill deadlock).
5. **Non-Atomic Client State & No Mutex**: Lack of an `IN_FLIGHT` lease/mutex allowed overlapping sync triggers, and updating SQLite outside a transaction risked torn local acknowledgments on app crash.
6. **Weak-Signal Waste & Unenforced Field Ownership**: Auto-sync attempted uploads regardless of signal quality (`2G`/`3G`), and `orchardFields` lacked a cross-tenant uniqueness check enforcing strictly one grower per field.

---

## 2. Decisions

### Decision 1 — Single-Grower Ownership per Orchard Field
- Every `orchardField` (`localFieldId`) belongs to **strictly one grower (`userId`)**.
- **Enforcement**:
  - `orchardFields` adds index `by_local_field_id` (`['localFieldId']`).
  - `upsertOrchardField` and `syncOneRecordForUser` reject any mutation from a different Clerk `userId` referencing an existing `localFieldId` with an explicit `OWNERSHIP_REJECTED:` error.

### Decision 2 — Strict Sequential One-at-a-Time Sync (No Bulk Sync)
- Queued local records (`PENDING_UPLOAD`) MUST upload **strictly one entry at a time in FIFO (`createdAtMs ASC`) order** through `api.sync.syncSingleOfflineRecord`.
- Bulk syncing all pending records in one request is disallowed for primary sync: record $N+1$ MUST NOT start uploading until record $N$ receives an individual server confirmation ACK and is atomically committed as `SYNCED` inside SQLite.

### Decision 3 — Strong Connectivity Gate (`Wi-Fi`, `4G`, `5G` Only)
- Auto-sync starts ONLY when `isStrongConnectionForSync(quality)` is `true` (`wifi`, `5g`, or `4g`).
- Before sending each next queued record in the sequential loop, the runner re-checks connectivity quality. If the device drops to `offline`, `2g`, or `3g`, the queue **stops cleanly** while keeping remaining entries safely in SQLite as `PENDING_UPLOAD`.

### Decision 4 — Collision-Resistant Client IDs & Compound Tenant Idempotency
- Client IDs MUST use high-entropy uniqueness (`generateOfflineRecordId()` combining timestamp + counter + randomness/crypto UUID) and never overwrite existing distinct rows (`INSERT OR IGNORE` / existence guard).
- Every synced Convex table (`yoloScans`, `careLogs`, `tuyaSensorSnapshots`, `harvestBatches`) enforces compound idempotency via `.index('by_user_and_local_record_id', ['userId', 'localRecordId'])`.
- If a server commit succeeds (`SYNCED`) and the ACK is lost over a flaky tower, replaying the same `localRecordId` for the same `userId` returns `{ syncStatus: 'SYNCED', deduplicated: true }` without double-counting harvest weight.

### Decision 5 — Structured Payload Storage, Atomic SQLite WAL & Poison-Pill Isolation
- SQLite `offline_cache` uses `PRAGMA journal_mode = WAL` and `user_version = 3` storing `orchardFieldId`, `payloadJson`, `payloadHash`, `retryCount`, `lastError`, `syncAttemptId`, and `attemptStartedAtMs`.
- State transitions wrap single-row updates cleanly and classify failures deterministically:
  - `AUTH_EXPIRED` → revert item to `PENDING_UPLOAD` and halt queue until Clerk re-authenticates.
  - `TRANSIENT_NETWORK` → revert item to `PENDING_UPLOAD`, increment `retryCount`, and stop queue until connection stabilizes.
  - `PERMANENT_VALIDATION` / `OWNERSHIP_REJECTED` → quarantine ONLY the bad item to `NEEDS_REVIEW` with `lastError` so subsequent valid batches proceed sequentially.
- Stale `IN_FLIGHT` leases older than `60_000 ms` (e.g., OS kill mid-upload) automatically recover to `PENDING_UPLOAD` before the next pass.

### Decision 6 — Automatic 14-Day Post-Sync Local Purge Invariant
- Purge runs automatically on provider initialization and after sync completion, strictly deleting ONLY `SYNCED` rows where `syncedAtMs < nowMs - 14 days`. Unsynced (`PENDING_UPLOAD`, `IN_FLIGHT`, `NEEDS_REVIEW`) rows are never purged.

---

## 3. SDLC Methodology Comparison (For SDLC Case Study)

| Method | Strengths | Failure Risks | Role in WalnutIQ SDLC |
| :--- | :--- | :--- | :--- |
| **(a) Classical Manual Implementation** | Deep mental ownership of SQLite DDL and transactions. | Slow cross-stack iteration across SQLite + Web fallback + Convex; subtle error-path gaps often omitted under time pressure. | Baseline benchmark for defect rate & velocity. |
| **(b) AI-Augmented Scaffolding + Human-Written Conflict Tests** | High velocity on DTOs, migrations, and Convex boilerplate while humans focus entirely on adversarial distributed tests. | Risk of letting AI weaken failing tests unless human owns the conflict suite. | Primary target engineering workflow: ADR-001 + `tests/offlineSync.adr001.test.ts`. |
| **(c) Bounded Agentic Execution** | End-to-end delivery across schema, queue, provider, and verification in minutes. | Unbounded agents optimize for happy paths (e.g., swallows errors or mocks DB) unless constrained by frozen ADR contracts and adversarial tests. | Executed here with ADR-001 + adversarial fault-injection verification. |

---

## 4. Verification Traceability Matrix

| ADR-001 Invariant | Test Case in `tests/offlineSync.adr001.test.ts` |
| :--- | :--- |
| One-at-a-time FIFO sync (no bulk upload; commit each ACK before next) | `uploads records strictly one-by-one in FIFO order and commits each ACK before next` |
| Strong connectivity gate (`wifi`/`4g`/`5g`) & mid-queue downgrade pause | `blocks weak (2g/3g) sync and pauses mid-queue without data loss if signal drops` |
| Mid-ACK drop replay idempotency (no double-counting harvest weight) | `handles mid-ACK drop cleanly with per-record deduplication on replay` |
| Poison-pill isolation (`PERMANENT_VALIDATION` / `OWNERSHIP_REJECTED` -> `NEEDS_REVIEW`) | `quarantines invalid or unauthorized item to NEEDS_REVIEW while continuing queue` |
| Auth expiry pause (`AUTH_EXPIRED` keeps data `PENDING_UPLOAD`) | `pauses cleanly on AUTH_EXPIRED without dropping or quarantining valid records` |
| Stale `IN_FLIGHT` lease recovery + collision-resistant IDs + 14-day purge safety | `recovers stale IN_FLIGHT leases, generates unique IDs, and never purges unsynced rows` |

---

## Agent Guardrails (Non-Negotiable)
- **MUST**: Enforce strictly one grower (`userId`) per orchard field (`localFieldId`) and reject cross-grower writes with `OWNERSHIP_REJECTED`.
- **MUST**: Sync queued offline records strictly one item at a time in FIFO (`createdAtMs ASC`) order through `syncSingleOfflineRecord`, committing SQLite `SYNCED` before starting record `N+1`.
- **MUST**: Gate auto-sync exclusively on strong connectivity (`wifi`, `4g`, `5g`) and pause cleanly mid-queue on degradation (`2g`, `3g`, `offline`).
- **MUST NOT**: Re-introduce bulk batch uploads as the primary sync loop, timestamp-only IDs (`Date.now()`), `INSERT OR REPLACE` on pending queue rows, or purge rules touching unsynced rows.
- **MUST**: Pass `npm run typecheck` and `npm test` (`tests/offlineSync.adr001.test.ts`) after modifying any file in `applies_to`.
