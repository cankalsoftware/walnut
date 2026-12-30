# Runbook 01: Health & Read-Only Smoke Checks

**Severity:** `Routine` | **Owner:** Engineering Maintainer | **Last Verified:** Local checks `2026-12-30`; live pilot device checks `Pending Execution`

## 1. Symptoms / When to Use
- Before every pilot cutover, PR merge affecting `convex/` or `src/services/`, or post-rollback recovery check.

## 2. Prerequisites & Safety
- Read-only verification only — zero mutations against live grower data.
- Shell: Windows PowerShell 5.1 (chain with `;`, never `&&` / `||`).

## 3. Automated Local Checks
```powershell
npm run test:all
docker compose -f infra/reference-coolify/docker-compose.yml config --quiet
```
Expected signals:
- `npm run test:all` exits `0` (`typecheck`, Convex `tsc`, `5×` determinism `51/51`, Python `4/4`, `arch:check` `0` violations).
- `docker compose ... config --quiet` exits `0` (confirms reference blueprint YAML validity).

## 4. Pilot Mobile Read-Only / Staging Smoke Checks (`Pending Execution`)
1. Cold-launch the Internal / Closed Testing build in **Aeroplane Mode**; verify first-launch `TR_KVKK` / `UK_GDPR` consent modal renders cleanly with `48 dp` buttons.
2. Confirm scanner screen displays honest **`CALIBRATION`** preview notice while `weights/manifest.json` has `ready: false`.
3. Queue one test offline harvest record; verify it stays stored locally in FIFO date order (`createdAtMs ASC, rowid ASC`).
4. Re-enable Wi-Fi / 4G / 5G; verify record uploads via `syncSingleOfflineRecord`, receives `SYNCED` ACK, and is **deleted locally** immediately afterward (`ADR-005`).
5. Trigger `Export Harvest Lots CSV (EP-05)` in `app/sensor-settings.tsx`; verify it exports strictly from `listMyHarvestBatches` (zero local mixing).

## 5. Escalation & KCS v6 Update
- Any failure blocks cutover; open/update an incident entry in `docs/project-log.md`.
- **KCS v6 trigger:** If a new smoke check step is required, update this runbook via PR.
