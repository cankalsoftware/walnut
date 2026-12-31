# Privacy-Safe Product & Operational BI Spec (`WalnutIQ`, Stage 11 — Tier 1 Full)

> **Privacy Rule:** Zero PII, zero raw GPS coordinates, zero phone numbers/emails, zero third-party ad/GA SDKs. Report **only** aggregated cohort counts/ratios aligned with [telemetry-schema.md](./telemetry-schema.md) and [docs/security/dpia-walnutiq.md](../security/dpia-walnutiq.md).  
> **Honesty Note:** All live baseline values are **`Not Measured Locally`** until Closed Testing telemetry is collected; targets are planning estimates marked **`[ESTIMATE / ASSUMPTION — NOT SIMULATED]`**.

---

## 1. Core Privacy-Safe KPI Catalog

| KPI ID | KPI Name | Exact Formula / Definition | Source (Zero-PII Aggregate) | Target | Current Baseline | Decision Trigger |
| :-: | :--- | :--- | :--- | :---: | :---: | :--- |
| **KPI-01** | **Closed-Test Activation Rate** | `(Invited pilot accounts completing >= 1 orchard block OR >= 1 saved capture within 7 days) / (Total invited pilot accounts)` | Aggregated Convex counts (no individual IDs exported) | `>= 70%` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `Not Measured Locally` | If `< 50%`, review onboarding tour (`OnboardingTourModal.tsx`) & [onboarding/README.md](../transition/onboarding/README.md) |
| **KPI-02** | **Offline-to-Cloud Sync Success Rate** | `(Records reaching server SYNCED ACK) / (Total eligible FIFO sync attempts on wifi/4g/5g)` | `syncSingleOfflineRecord` outcome counts (`SYNCED` vs `NEEDS_REVIEW` / failed) | `>= 99.0%` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `Not Measured Locally` | If `< 97%`, freeze feature changes & run [offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) |
| **KPI-03** | **5-Day Stale Backlog Rate** | `(Active pilot devices with >= 1 unsynced record >= 5 days old) / (Active pilot devices)` | `StaleUnsyncedWarningState` aggregate event counts (`stale_5day_warning_shown`) | `<= 5%` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `Not Measured Locally` | If `> 10%`, investigate cellular handoff (`NetInfo`) & retry UX |
| **KPI-04** | **Manual Count Override Rate** | `(Saved captures where grower adjusted AI/preview count) / (Total saved canopy/ground captures)` | `cv_manual_override_used` aggregate ratio (`isCalibrationPreview` split) | Track baseline *(no punitive target while `CALIBRATION`)* | `Not Measured Locally` | High override rate post-export flags model drift / shadow-lighting slice weakness |
| **KPI-05** | **Role & Account Conversion** | `(Demo sessions completing sign-in)` and share selecting `producer`, `wholesaler`, or dual-role (`enableOrchardTools`) | Aggregated `users` role counts *(zero PII)* | Baseline observation `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `Not Measured Locally` | Informs Phase 2 B2B/wholesaler prioritization |
| **KPI-06** | **Paid Upgrade Conversion** *(Phase 2)* | `(Active accounts converting to paid tier / hardware checkout)` | `shopOrders` / Phase 2 billing aggregates | `N/A — Phase 1 Free Closed Test` | `N/A` | Activates only after `EXPO_PUBLIC_LAUNCH_RING=full` & Stripe webhook deployment |

---

## 2. Reporting Cadence & Guardrails

- **Review Cadence:** Weekly aggregate snapshot during the `2–4 week` ELS / Hypercare window (`[ESTIMATE / ASSUMPTION — NOT SIMULATED]`).
- **Small-Cell Suppression:** Do not slice published pilot metrics below `n = 5` accounts per region/group to prevent grower re-identification in small rural cohorts.
- **Consent Gate:** Optional behavioral KPIs (`KPI-04` interaction splits) fire **only** when `analyticsTelemetry === true` under `TR_KVKK` / `UK_GDPR` consent; core reliability metrics (`KPI-02`, `KPI-03`) stay strictly operational and zero-PII.
- **Cost & Autonomy Review:** Any paid BI warehouse or automated KPI agent budget is deferred to **Chapter 15 (HITL Gate 5 — Autonomy, Cost & Decommissioning)**.
