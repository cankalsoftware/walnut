# Gate 10 — Evolution, Retirement & HITL Gate 5 Sign-Off (`WalnutIQ`, Stage 12)

**Date:** `2027-01-01` | **Baseline `HEAD`:** `66404f0` | **Release Track Lock:** **`CLOSED_TESTING_ONLY`**  
**Gate 10 / HITL Gate 5 Decision:** **`Pending Human Sign-Off`**  
**Public Google Play GA Decision:** **`No-Go`** *(Blocked pending `AGPL-3.0` commercial decision, Gate 5 blockers, Open-Meteo commercial terms, and qualified legal/DPO review)*

---

## 1. Stage 7–12 Full Lifecycle Evidence Roll-Up

| Stage / Gate | Canonical Artefacts | Current Status | Key Observed Evidence / Open Caveats |
| :--- | :--- | :---: | :--- |
| **Stage 7 — Testing & Quality (Gate 05)** | [../testing/gate-05-quality-readiness-signoff.md](../testing/gate-05-quality-readiness-signoff.md) | **`HOLD`** *(Local `PASS`)* | `npm run test:all` Exit `0` (`72/72` Node `5/5`, `4/4` Python, `0` TS/Convex/arch errors); StrykerJS `89.12%` (`2026-12-29`). Open P0: `BLK-02`, `BLK-03`, `BLK-05`, `BLK-06`. |
| **Stage 8 — Security, DPIA & Licences** | [../security/README.md](../security/README.md) · [../security/dpia-walnutiq.md](../security/dpia-walnutiq.md) · [../security/licence-ip-register.md](../security/licence-ip-register.md) | **`Partial / Legal Pending`** | OWASP 2025/2026 code fixes, SHA-pinned CI + Trivy `v0.35.0`, client JPEG EXIF strip, `TR_KVKK`/`UK_GDPR` consent; DPO sign-off, server-side EXIF gate, Open-Meteo & `AGPL-3.0` holds open. |
| **Stage 9 — Deployment & ML Export** | [../deployment/rollback-drill-log.md](../deployment/rollback-drill-log.md) · [../../infra/ml-export/README.md](../../infra/ml-export/README.md) | **`Local Verified / Live Pending`** | Reversions (a)/(c) unit verified; live staging drills (a)/(b)/(c) `Pending Live Staging Execution`. `weights/manifest.json` SHA-256 verified; `.onnx`/`.tflite` `PENDING_EXPORT`. |
| **Stage 10 — Transition & ORR** | [../transition/README.md](../transition/README.md) · [../transition/adoption-and-handoff.md](../transition/adoption-and-handoff.md) | **`Present — Live Pending`** | TNA (`P-01`–`P-05`), dead-infra audit, RACI, 5 general runbooks, ADKAR/Kotter/Bridges complete. |
| **Stage 11 — Live Operations (Gate 09)** | [../operations/README.md](../operations/README.md) · [../operations/gate-09-live-operations-signoff.md](../operations/gate-09-live-operations-signoff.md) | **`Pending Human Sign-Off`** | Full Tier 1 SLOs, zero-PII telemetry, `SEV-1`–`SEV-3` routing, 5 service runbooks; external paging `Pending Pre-Commercial Setup`. |
| **Stage 12 — Evolution & Retirement (Gate 10 / HITL Gate 5)** | [./README.md](./README.md) · [../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md](../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md) | **`Pending Human Sign-Off`** | Cycle-01 retro, Cycle-02 vision loop, `EXP-01` charter (`Not Run`), model/Play/FinOps decommissioning protocols, retention/erasure matrix & `ADR-008` (`Proposed`). |

---

## 2. HITL Gate 5 Checklist — Autonomy, Cost & Decommissioning

| Pillar | Verification Item | Status |
| :--- | :--- | :---: |
| **Autonomy Boundary** | AI agents strictly limited to read-only probes, redacted log review, local tests/checks, and draft PRs — zero autonomous production deploys, env/secret mutations, `ready: true` flips, Play Store halts, or deletions ([../operations/alert-routing.md](../operations/alert-routing.md), `ADR-008`) | `Policy Documented — Pending Human Sign-Off` |
| **FinOps & Cost Ceilings** | Monthly read-only sweep ledger established ([./decommissioning/finops-decommission-log.md](./decommissioning/finops-decommission-log.md)); live cloud spend caps & Vercel Pro AI-training opt-out verified outside Git | `Not Measured Locally — Pending Human Sign-Off` |
| **Decommissioning & Model Sunset** | Off-Colab SHA-256 verification, `CLOSED_TESTING_ONLY` Play Console hotfix `android.versionCode` rule, `AGPL-3.0` hold, and HITL deletion gates codified (`ADR-008`) | `Policy Documented — Pending Human Sign-Off` |
| **Retention & Erasure** | System-by-system erasure matrix & `DPA 2018 s. 171` pseudonymization warning published ([./retention-and-erasure-matrix.md](./retention-and-erasure-matrix.md)) | `Pending Legal / DPO Review` |

---

## 3. Open Pre-GA Conditions (Consolidated)

1. **`AGPL-3.0` Commercial Hold (`BLK-03` / `ADR-008`):** Select Option A (Ultralytics Enterprise License), Option B (`AGPL-3.0` compliance), or Option C (**`Apache-2.0`/`MIT` detector swap**) + complete off-Colab SHA-256 export checks.
2. **Hardware & Human Evidence (`BLK-02`, `BLK-05`, `BLK-06`):** Live EAS Android build, `.maestro/` + SBTM device runs (`0` open `S4`), and `5` real human grower usability sessions (`G-P1`–`G-P5`).
3. **Legal / DPO / Regulatory Verification:** Qualified counsel review of **TR KVKK**, **UK GDPR**, **DUAA**, and **DPA 2018 s. 171** items (complaints deadlines, lawful bases, cross-border DPAs, backup-erasure replay, and mandatory server-side EXIF/GPS + linkage-key deletion before external ML transfer).
4. **Commercial Vendor & Config Hygiene:** Resolve Open-Meteo commercial terms (or default to MET Norway `CC-BY-4.0`), verify companion `walnutIQ-Web-app` Vercel Pro ToS + AI-training opt-out, align Clerk Dashboard MFA + `8`-char password policy, reconcile `CLERK_SECRET_KEY` / `EXPO_PUBLIC_WEATHERAPI_KEY` in `.env.example`, and execute live staging rollback drills (a)/(b)/(c).
5. **External Alerting & Named Roster:** Assign named owners in [../operations/hypercare-raci.md](../operations/hypercare-raci.md) and configure pre-commercial uptime/error notifications ([../operations/alert-routing.md](../operations/alert-routing.md)).
6. **Stripe Paid Checkout *(Only When Enabling Phase 2)*:** Implement raw-body `Stripe-Signature` verification & idempotency in `convex/http.ts` before enabling `EXPO_PUBLIC_LAUNCH_RING=full`.

---

## 4. Human Sign-Off *(Do Not Pre-Check by AI)*

| Role | Name / Handle | Decision | Date | Signature / Ref |
| :--- | :--- | :-: | :-: | :-: |
| **Product / Business Owner** | `_______________` | **`Pending Human Sign-Off`** | `____-__-__` | `_______________` |
| **Engineering Maintainer** | `_______________` | **`Pending Human Sign-Off`** | `____-__-__` | `_______________` |
| **Operations / Support Lead** | `_______________` | **`Pending Human Sign-Off`** | `____-__-__` | `_______________` |
| **Legal / DPO Reviewer** | `_______________` | **`Pending Human Sign-Off`** | `____-__-__` | `_______________` |
