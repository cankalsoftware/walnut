# Runbook 05: Backup, Export & Restore Procedure

**Severity:** `Routine / SEV-1 on data loss` | **Owner:** Engineering Maintainer | **Last Verified:** `Pending Execution` (live Convex snapshot restore drill not yet executed)

## 1. Two-Layer Data Protection Model (`ADR-005`)
- **Handset Layer (SQLite WAL `offline_cache`):** Unsynced records stay on-device indefinitely (uncapped until device disk limit; `SQLITE_FULL` surfaced cleanly) until individual Convex `SYNCED` approval deletes them. Records unsynced `>= 5 days` trigger `StaleOfflineDataWarningModal`.
- **Cloud Layer (Convex Database):** Source of truth for all synced orchard records (`orchardFields`, `harvestBatches`, `yoloScans`, `careLogs`, `tuyaSensorSnapshots`, `marketplaceListings`, `users`).

## 2. Backup Procedure (Cloud Snapshot — Run Before Schema Changes)
```powershell
npx convex export --path ./backups/convex-snapshot-YYYY-MM-DD.zip
```
*(Store snapshot archives outside Git in encrypted backup storage — never commit `*.zip` exports.)*

## 3. Restore Procedure (Staging Verification First)
```powershell
npx convex import --replace ./backups/convex-snapshot-YYYY-MM-DD.zip
```
1. Test restore into a **non-production staging** Convex deployment first.
2. Verify row counts and run [01-health-and-smoke-checks.md](./01-health-and-smoke-checks.md) before touching production.

## 4. Grower-Level Authoritative Export (`EP-05`)
- Growers run **Export Harvest Lots CSV (EP-05)** inside `app/sensor-settings.tsx`.
- Strictly refuses to mix local and cloud rows: uploads all queued local records first, blocks if `unsyncedLocalCount > 0`, and exports strictly from `convex/sync.ts` `listMyHarvestBatches`.

## 5. Escalation & KCS v6 Update
- Live backup/restore timing remains **`Pending Execution`** until rehearsed against staging Convex.
- **KCS v6 trigger:** Update backup path/commands here if Convex CLI flags change.
