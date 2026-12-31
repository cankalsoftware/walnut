# ELS / Hypercare Window, RACI Matrix & Complaints Intake (`WalnutIQ`, Stage 11)

> **Stage 10 Baseline Cross-Link:** See [docs/transition/adoption-and-handoff.md](../transition/adoption-and-handoff.md) for the read-only dead-infra ledger and ADKAR / Kotter / Bridges change-adoption plan *(not duplicated here)*.

---

## 1. Time-Boxed ELS / Hypercare Window

- **Target Duration:** `2–4 weeks` covering active Closed Testing harvest usage `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.
- **Release Scope:** `CLOSED_TESTING_ONLY` (Google Play Internal / Closed Testing cohort).
- **Exit Criteria:**
  1. `0` open `SEV-1` or `SEV-2` incidents.
  2. Live staging rehearsals for rollback drills (a), (b), and (c) recorded in [docs/deployment/rollback-drill-log.md](../deployment/rollback-drill-log.md).
  3. All `5` human grower daylight usability sessions (`G-P1`–`G-P5`) recorded in [docs/ux/usability-test-plan.md](../ux/usability-test-plan.md).
  4. Recurring pilot support questions folded back into [docs/transition/onboarding/README.md](../transition/onboarding/README.md) and `src/domain/help/helpContent.ts` via KCS v6 PRs.

---

## 2. Stage 11 Live Operations RACI Matrix

*(R = Responsible, A = Accountable, C = Consulted, I = Informed)*

| Live Operations Activity | Product / Business Owner | Engineering Maintainer | Operations / Support | Legal / DPO |
| :--- | :---: | :---: | :---: | :---: |
| `CLOSED_TESTING_ONLY` Hold & `AGPL-3.0` Gate | `A` | `C` | `I` | `R` |
| Play Console Halt & Hotfix `android.versionCode` Bump | `A` | `R` | `C` | `I` |
| Offline Sync Backlog & Kill Switch (`FEATURE_CLOUD_SYNC_ENABLED`) | `I` | `R` | `A` | `I` |
| Clerk Auth Outage & `passwordResetRequests` Triage | `I` | `R` | `A` | `I` |
| Stripe Webhook & Secret Rotation *(Phase 2 Activation)* | `I` | `R` | `C` | `I` |
| `yolov11n` Checksum Verification & Fallback | `A` | `R` | `C` | `C` |
| Zero-PII Telemetry, EXIF/DPIA Continuity & Complaints Intake | `A` | `C` | `R` | `R` |
| Gate 09 Live Operations Sign-Off | `A` | `R` | `C` | `C` |

---

## 3. Escalation Roster

| Role | Primary Owner | Backup Owner | Contact Channel | Status |
| :--- | :--- | :--- | :--- | :---: |
| **Product / Business Owner** | `Pending Human Assignment` | `Pending Human Assignment` | `Pending` *(configure outside Git)* | `Pending` |
| **Engineering Maintainer** | `Pending Human Assignment` | `Pending Human Assignment` | `Pending` *(configure outside Git)* | `Pending` |
| **Operations / Support Lead** | `Pending Human Assignment` | `Pending Human Assignment` | `Pending` *(configure outside Git)* | `Pending` |
| **Legal / DPO Reviewer** | `Pending Human Assignment` | `Pending Human Assignment` | `EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL` *(name only)* | `Pending` |

> *Target pilot support acknowledgement window:* `<= 2 business days` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.

---

## 4. Support Triage Macros (Pilot Ready)

1. **Offline Data Still Queued:** Ask grower to confirm Wi-Fi / 4G / 5G signal (`@react-native-community/netinfo`) and signed-in state (`AUTH_EXPIRED`); reassure them that zero rows are deleted from local SQLite until server `SYNCED` ACK (`ADR-005`).
2. **5-Day Unsynced Warning Pop-Up:** Advise the grower **not** to uninstall the app or clear app storage; explain device-loss risk and guide them to connect to Wi-Fi/4G/5G and tap **Sync Now**.
3. **Camera Shows `CALIBRATION` / Sample Preview:** Confirm honestly that exported `.tflite` model weights are still pending (`weights/manifest.json` `ready: false`); advise using the manual count override stepper.
4. **CSV Export Blocked by Unsynced Rows:** Explain the cloud-only export rule (`ADR-005`) — finish uploading queued records first so local and cloud totals are never mixed.
5. **Mobile-Number Login / Forgot Password:** Confirm format `+<countrycode><number>` (no spaces, dashes, or trunk `0`; Clerk maps internally to `phone_<digits>`). Direct forgot-password requests to the in-app admin queue (`convex/passwordReset.ts` `passwordResetRequests`) or optional WhatsApp link (`EXPO_PUBLIC_ADMIN_WHATSAPP_NUMBER`).
6. **Role Switch Error (`Wholesaler` ↔ `Producer`):** Confirm the latest build skips Clerk `username` updates unless a `phone_`-account mobile number actually changed; ask older sessions changing their login mobile number to sign out and sign back in first.

---

## 5. Accessible Data-Protection Complaints Intake Check

- **Current In-App Surfaces:** `app/legal.tsx` (displays controller email configured via `EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL`, fallback `privacy@walnutiq.app`) and `app/contact.tsx` (support & data-protection complaints page with optional non-PII diagnostics).
- **Operational Intake Readiness:** Formal ticket queue, acknowledgement template, and named complaint handler remain **`Pending Pre-Commercial Setup`**.
- **Statutory Deadline Warning *(Do Not Hardcode Unverified Dates)*:** Statutory acknowledgement and response deadlines under **UK GDPR / Data (Use and Access) Act (DUAA) / ICO complaints guidance** and **Türkiye KVKK (Law No. 6698)** must be **verified by qualified legal counsel / DPO** before publishing any hard SLA timelines in user-facing legal copy.
