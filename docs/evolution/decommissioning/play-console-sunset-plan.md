# Google Play Internal / Closed Testing Halt & Sunset Plan (`WalnutIQ`, Stage 12)

> **Release Track Policy:** **`CLOSED_TESTING_ONLY`** — Public Google Play GA remains **`BLOCKED`** pending Ultralytics **`AGPL-3.0`** clearance, Gate 5 blockers (`BLK-02`, `BLK-03`, `BLK-05`, `BLK-06`), Open-Meteo commercial licensing, and legal/DPO sign-off.  
> **Operational Halt Runbook:** Cross-link [../../operations/runbooks/play-console-halt-rollback.md](../../operations/runbooks/play-console-halt-rollback.md) *(not duplicated here)*.

---

## 1. Fundamental Play Console Halt & Sunset Rule

- **Halting a rollout stops new installs and updates ONLY.**
- Google Play **cannot downgrade** or remotely wipe builds already installed on tester devices.
- Existing Internal / Closed Testing users running a faulty or deprecated build require publishing a **new hotfix AAB with a strictly higher `android.versionCode`** in [../../../app.json](../../../app.json) (currently `"versionCode": 1`, `"version": "1.0.0"`).

---

## 2. Track Sunset Scenarios

| Scenario | Permitted Action | Existing Tester Requirement | Data Safety Check |
| :--- | :--- | :--- | :--- |
| **Temporary Defect Halt** | Halt rollout on **Internal** or **Closed Testing** track | Publish hotfix AAB with incremented `android.versionCode` | Confirm `offline_cache` expand-only compatibility (`ADR-005`) |
| **Retire Closed Testing Cohort / Sunset App** | Remove testers & deactivate Closed Testing track *(after notice window)* | Publish optional final read-only/export notice build if needed | Require growers to finish FIFO upload & export cloud-only `EP-05` CSV **before** uninstalling |
| **Block Public GA Promotion** | Keep Production track empty/unreleased | N/A (`CLOSED_TESTING_ONLY`) | Locked by `AGPL_3_0_HOLD=ACTIVE` & `ADR-008` |

---

## 3. Tester Sunset Communication & Data-Protection Sequence

Before decommissioning any Closed Testing track:
1. **Advance Notice:** Send plain-language notice (`>= 14 days` recommended `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`) stating the sunset date and advising testers **not** to uninstall or clear app data while unsynced offline records remain.
2. **Drain Local SQLite Queues:** Ask testers to connect to Wi-Fi / 4G / 5G so all `PENDING_UPLOAD` rows achieve server `SYNCED` ACK (`ADR-005`). Any tester with `>= 5`-day-old records receives `StaleOfflineDataWarningModal`.
3. **Authoritative Cloud Export:** Guide testers to export their synced records via the cloud-only `EP-05` CSV export (`app/sensor-settings.tsx`).
4. **Account & Data Erasure Path:** Remind testers they may delete their account and cloud/local records anytime in-app (`app/auth.tsx` → Delete Account modal calling `deleteClerkAndConvexAccount` / `deleteMyAccountData`) or contact `EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL` via `app/legal.tsx` / `app/contact.tsx`.
5. **Final Backend Decommission Hold:** Do **not** drop Convex tables, backups, or Clerk users until the legal/DPO retention review in [../retention-and-erasure-matrix.md](../retention-and-erasure-matrix.md) completes and **HITL Gate 5** approves.
