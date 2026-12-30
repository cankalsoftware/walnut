# Cutover & Early-Life Support (ELS) / Hypercare Plan (`WalnutIQ`)

- **Cutover Strategy:** **Phased Pilot Cohort** (Google Play **Internal Testing** -> **Closed Testing** track ONLY under `CLOSED_TESTING_ONLY` / `AGPL-3.0` hold; **no Big-Bang public GA**).
- **Freeze Window:** `24 hours pre-cutover schema & env-flag freeze` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`
- **Last-Known-Good Commit SHA:** `e0a426530584af994feae7f09563349b338621fe`
- **Rollback Owner:** `Pending Human Assignment` *(Engineering Maintainer)*

---

## 1. Pre-Cutover Checks
- [ ] ORR / PRR reviewed & signed for Closed Testing ([orr-checklist.md](./orr-checklist.md)).
- [ ] `CLERK_JWT_ISSUER_DOMAIN`, `ADMIN_EMAILS`, and `EXPO_PUBLIC_LAUNCH_RING=phase1` verified in Convex Dashboard & EAS build env (**names only**).
- [ ] Convex cloud snapshot exported prior to deploying `listMyHarvestBatches` ([runbooks/05-backup-and-restore.md](./runbooks/05-backup-and-restore.md)).
- [ ] Plain-language pilot notice sent to participating growers (notes `CALIBRATION` camera preview, offline FIFO sync + immediate post-ACK clearing, and 5-day unsynced warning pop-up).
- [ ] `docs/walnut-agronomy-sources-research.md` confirmed excluded from GitHub (local-only).

## 2. Cutover Sequence (Closed Testing Pilot)

| Step | Action / Exact Command | Expected Signal | Owner | Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | `npm run test:all` | Exit `0` (`51/51` `5×` determinism, `4/4` Python, `0` arch violations) | Eng Lead | `Local Verified` |
| 2 | `npx convex deploy` | `listMyHarvestBatches` & `syncSingleOfflineRecord` active on staging/prod Convex | Eng Lead | `Pending Execution` |
| 3 | `eas build --platform android --profile preview` *(or `production` AAB for Closed Testing)* | Clean build artifact using `eas.json`, `icon.png`, `adaptive-icon.png` | Eng Lead | `Pending Execution` |
| 4 | Upload artifact to Google Play **Internal / Closed Testing** track *(do NOT promote to Production GA)* | Track status active for invited pilot emails only | Product / Eng | `Pending Execution` |
| 5 | Run [runbooks/01-health-and-smoke-checks.md](./runbooks/01-health-and-smoke-checks.md) on real Android device | Cold launch, consent modal, offline capture -> Wi-Fi ACK delete, cloud-only CSV export pass | QA / Pilot Lead | `Pending Execution` |

## 3. Measurable Back-Out Triggers
Abort rollout and run [runbooks/02-rollback-and-recovery.md](./runbooks/02-rollback-and-recovery.md) immediately if any of the following occurs:
- Any `S4` crash, boot loop, or failed Clerk authentication loop affecting pilot testers.
- Any evidence of local SQLite row loss **without** confirmed server `SYNCED` ACK (`ADR-005` invariant violation).
- `EP-05` CSV export returning mixed/unapproved local data or formula-unescaped output.
- Broken `TR_KVKK` / `UK_GDPR` first-launch consent modal or missing privacy/complaints contact.
- Repeated `OWNERSHIP_REJECTED` or `AUTH_EXPIRED` errors on valid single-grower accounts.

## 4. Legacy Retirement Rules
- Do **not** retire growers' existing paper field notebooks or manual harvest spreadsheets during pilot launch.
- Retire legacy tracking only after each pilot grower completes **2 consecutive clean cycles** of offline field capture -> Wi-Fi/4G/5G FIFO sync (zero 5-day warnings remaining) -> cloud-only `EP-05` CSV export matching physical scale totals.

## 5. Early-Life Support (ELS) / Hypercare Window & Exit Criteria
- **Duration:** `2–4 weeks` covering active pilot harvest usage `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.
- **Exit Criteria:**
  - `0` open `SEV-1` / `SEV-2` incidents.
  - All Gate 3 human usability sessions (`G-P1`–`G-P5` in `docs/ux/usability-test-plan.md`) recorded.
  - Live staging rollback drills (a), (b), and (c) signed off in [docs/deployment/rollback-drill-log.md](../deployment/rollback-drill-log.md).
  - Recurring pilot Q&As folded into [onboarding/README.md](./onboarding/README.md) via KCS v6 PRs.
