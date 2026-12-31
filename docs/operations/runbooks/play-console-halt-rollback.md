# Runbook: Google Play Console Halt & Hotfix Rollback (`WalnutIQ`)

> **Severity:** `SEV-1` / `SEV-2` | **Release Track Lock:** **`CLOSED_TESTING_ONLY`**  
> **Cross-Links:** [docs/transition/runbooks/02-rollback-and-recovery.md](../../transition/runbooks/02-rollback-and-recovery.md) · [docs/deployment/rollback-drill-log.md](../../deployment/rollback-drill-log.md)  
> **AI Triage Rule:** Read-only prep & local verification only — **human owner** executes Google Play Console halt and EAS release submission.

---

## 1. Critical Play Console Rule
- **Halting a rollout stops new installs and updates only.**
- Google Play **cannot downgrade** devices that already installed a faulty build. Existing testers require publishing a **new hotfix AAB with a strictly higher `android.versionCode`** in [app.json](../../../app.json) (currently `"versionCode": 1`, `"version": "1.0.0"`).

---

## 2. Step 1 — Immediate Containment (Human Action in Play Console)
1. Open Google Play Console → select `WalnutIQ: Tree Care & AI Count` (`com.walnutiq.analysis`).
2. Navigate to **Testing → Internal testing** or **Closed testing** *(never promote to Production GA while `AGPL_3_0_HOLD=ACTIVE`)*.
3. Click **Manage track → Halt rollout** on the faulty release to stop new installs/updates immediately.
4. If the fault involves outbound cloud sync corruption or `ADR-005` deletion risk, **also** run [offline-sync-backlog-check.md](./offline-sync-backlog-check.md) to activate the kill switch (`EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED=false` / `FEATURE_CLOUD_SYNC_ENABLED=false`).

---

## 3. Step 2 — Local Verification & Hotfix Rollback Build
Revert the offending commit locally (never force-push `main`), bump `android.versionCode` strictly above the halted build in `app.json`, and run the full repository verification suite:

**Windows PowerShell 5.1:**
```powershell
# 1. Confirm current versionCode in app.json
Select-String -Path 'app.json' -Pattern '"version"|"versionCode"'

# 2. Revert offending commit on a hotfix branch (human selects SHA)
# git checkout -b hotfix/revert-faulty-release
# git revert <BAD_COMMIT_SHA>

# 3. Increment expo.android.versionCode in app.json before building
# 4. Run full local verification gates
npm run test:all; Write-Host "EXIT=$LASTEXITCODE"
```

**Build & Submit Hotfix AAB (Human Action — Requires EAS Auth):**
```powershell
eas build --platform android --profile production
# Upload the resulting .aab ONLY to Internal / Closed Testing (CLOSED_TESTING_ONLY)
```

*(Note: verify `eas.json` profiles before running; live EAS cloud build execution is tracked under `BLK-02`.)*

---

## 4. Step 3 — Post-Rollback Checks & Communication
- [ ] Confirm faulty track rollout shows **Halted** in Play Console.
- [ ] Verify hotfix tester installs cleanly, preserves existing local SQLite `offline_cache` rows (expand-only compatibility), and clears `SEV-1`/`SEV-2` trigger.
- [ ] Send plain-language tester notice advising pilot growers **not** to uninstall or clear app storage while unsynced offline rows exist (5-day warning safety rule).
- [ ] Record outcome, UTC timestamp, and `versionCode` in [docs/deployment/rollback-drill-log.md](../../deployment/rollback-drill-log.md).
