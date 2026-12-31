# Stage 11 Cutover Lock & Track Governance (`WalnutIQ`)

> **Canonical Step-by-Step Pilot Sequence:** Cross-link [docs/transition/cutover-plan.md](../transition/cutover-plan.md) *(not duplicated here)*.  
> **Release Track Lock:** **`CLOSED_TESTING_ONLY`** — Google Play **Internal Testing** and **Closed Testing** tracks ONLY.  
> **Public GA Status:** **`BLOCKED`** pending Ultralytics **`AGPL-3.0`** resolution ([infra/ml-export/README.md](../../infra/ml-export/README.md), [licence-ip-register.md](../security/licence-ip-register.md)), Gate 5 sign-off (`BLK-02`, `BLK-03`, `BLK-05`, `BLK-06`), Open-Meteo commercial terms, and DPO sign-off on [dpia-walnutiq.md](../security/dpia-walnutiq.md).

---

## 1. Stage 11 Release Track & `AGPL-3.0` Gate

| Track | Permitted? | Governing Condition |
| :--- | :---: | :--- |
| **Google Play Internal Testing** | **Yes** *(after ORR sign-off)* | Invited engineering/QA testers only; `weights/manifest.json` stays `CALIBRATION` preview (`ready: false`) |
| **Google Play Closed Testing** | **Yes** *(pilot cohort)* | Invited grower cohort (`G-P1`–`G-P5`+) with plain-language `CALIBRATION` & 5-day warning notice |
| **Google Play Public Production (GA)** | **`NO — BLOCKED`** | Requires explicit human choice of **Option A** (Ultralytics Enterprise License), **Option B** (`AGPL-3.0` open-source compliance), or **Option C** (`Apache-2.0`/`MIT` detector swap), plus full Gate 5 + DPO approval |

> **Remember the Play Console Rule:** Halting a Closed Testing rollout stops **new installs and updates only**. Existing testers already on a faulty build require a hotfix AAB with a strictly higher `android.versionCode` in `app.json` (currently `1`). See [runbooks/play-console-halt-rollback.md](./runbooks/play-console-halt-rollback.md).

---

## 2. Freeze Windows

- **Pre-Cutover Schema & Env-Flag Freeze:** `24 hours` before each Closed Testing upload `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.
- **Active Harvest Peak Freeze:** Avoid non-emergency breaking changes to `convex/sync.ts`, `src/services/sqliteCache.ts`, or `src/services/offlineSyncService.ts` while pilot growers have queued offline harvest records (`>= 1` unsynced row older than 24h) `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.
- **Emergency Exception:** Security patches (`SEV-1`) and data-loss hotfixes (`ADR-005` invariant breaches) bypass the freeze window with Engineering Lead + Product Owner approval.

---

## 3. Measurable Stage 11 Back-Out Triggers

Initiate [runbooks/play-console-halt-rollback.md](./runbooks/play-console-halt-rollback.md) and/or [runbooks/offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) immediately if any condition occurs:

| Trigger | Threshold / Observed Signal | Immediate Action |
| :--- | :--- | :--- |
| **Local Data-Loss Invariant Breach (`ADR-005`)** | Any local SQLite `offline_cache` row deleted **without** confirmed server `SYNCED` ACK | Freeze rollout; set `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED=false` / `FEATURE_CLOUD_SYNC_ENABLED=false` |
| **Crash / Auth Boot Loop (`SLO-04`)** | Repeated `S4` crash or Clerk sign-in loop on pilot handsets | Halt Play track; run [runbooks/clerk-auth-outage.md](./runbooks/clerk-auth-outage.md) |
| **Sync Backlog / Error Spike (`SLO-02`/`SLO-03`)** | Sync success drops below SLO target or `>= 5`-day warning surges due to backend regression | Pause sync via kill switch; inspect Convex logs & run [runbooks/offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) |
| **CSV Integrity / Privacy Regression** | `EP-05` CSV mixes unsynced local rows, skips formula escaping, or `TR_KVKK`/`UK_GDPR` consent fails to appear on first launch | Halt track; prepare version-bumped hotfix AAB |
| **Model Checksum / `AGPL-3.0` Violation** | Any unverified weight binary or unauthorized `ready: true` flip without human `AGPL-3.0` sign-off | Revert `weights/manifest.json` to `ready: false` via [runbooks/yolo11n-export-fallback.md](./runbooks/yolo11n-export-fallback.md) |

---

## 4. Legacy Retirement Rules (Pilot Safety Net)

1. **Zero Premature Retirement:** Pilot growers keep paper field notebooks and manual spreadsheets running in parallel throughout Closed Testing.
2. **Per-Grower Retirement Threshold:** Retire legacy records only after **2 consecutive clean harvest cycles** showing: (a) offline capture -> Wi-Fi/4G/5G FIFO sync completes with zero 5-day warnings remaining, and (b) cloud-only `EP-05` CSV totals reconcile with physical scale weights.
3. **Decommissioning Governance:** Formal cloud/legacy asset decommissioning, cost ceilings, and AI autonomy budgets are reserved for **HITL Gate 5 (Chapter 15)**.
