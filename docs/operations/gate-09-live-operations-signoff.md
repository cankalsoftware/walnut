# Gate 09 — Live Operations Sign-Off (`WalnutIQ`, Stage 11 — Tier 1 Full)

**Date:** `2026-12-31` | **Baseline `HEAD`:** `ba848a3` *(plus verified working-tree UI/auth/popup/scanner changes)*  
**Overall Gate 09 Decision:** **`Pending Human Sign-Off`**  
**Public Google Play GA Decision:** **`No-Go`** *(Locked to **`CLOSED_TESTING_ONLY`**)*  
**Next Governance Gate:** **Chapter 15 — HITL Gate 5 (Autonomy, Cost & Decommissioning)** *(explicitly reserved; not executed here)*

---

## 1. Stage 7–11 Evidence Roll-Up

| Stage / Gate | Canonical Artefacts | Verified Status | Honest Caveats |
| :--- | :--- | :---: | :--- |
| **Stage 7 — Testing & Quality (Gate 05)** | [docs/testing/gate-05-quality-readiness-signoff.md](../testing/gate-05-quality-readiness-signoff.md) · [iso-25010-audit.md](../testing/iso-25010-audit.md) | **`HOLD`** *(Local Automated `PASS`)* | Latest `npm run test:all` Exit `0` (`72/72` Node `5/5` determinism across `13` suites, `4/4` Python, `0` TS/Convex/arch errors); StrykerJS `89.12%` (`2026-12-29`). Open P0 blockers: `BLK-02`, `BLK-03`, `BLK-05`, `BLK-06`. |
| **Stage 8 — Security, DPIA & Licences** | [docs/security/README.md](../security/README.md) · [dpia-walnutiq.md](../security/dpia-walnutiq.md) · [licence-ip-register.md](../security/licence-ip-register.md) · [walnutiq-threat-dragon.json](../security/walnutiq-threat-dragon.json) | **`Partial / Legal Pending`** | OWASP 2025/2026 code fixes complete; client JPEG EXIF strip wired; `TR_KVKK`/`UK_GDPR` geo consent active; DPO sign-off, server-side ML EXIF gate, Open-Meteo commercial terms & `AGPL-3.0` hold remain open. |
| **Stage 9 — Deployment & ML Export** | [docs/deployment/rollback-drill-log.md](../deployment/rollback-drill-log.md) · [stage-09-deploy.example.yml](../deployment/stage-09-deploy.example.yml) · [infra/ml-export/](../../infra/ml-export/README.md) | **`Local Verified / Live Pending`** | Reversions (a) kill switch & (c) expand-only schema unit verified; live staging rehearsals (a)/(b)/(c) **`Pending Live Staging Execution`**. `weights/manifest.json` SHA-256 verified; `.onnx`/`.tflite` **`PENDING_EXPORT`**. |
| **Stage 10 — Transition & ORR** | [docs/transition/README.md](../transition/README.md) · [orr-checklist.md](../transition/orr-checklist.md) · [cutover-plan.md](../transition/cutover-plan.md) · [adoption-and-handoff.md](../transition/adoption-and-handoff.md) | **`Present — Live Pending`** | TNA (`P-01`–`P-05`), Diátaxis/KCS v6 onboarding, 5 general runbooks, dead-infra audit & ADKAR/Kotter/Bridges complete; live Convex deploy & EAS preview build pending. |
| **Stage 11 — Live Operations & Observability** | [docs/operations/README.md](./README.md) · [cutover-plan.md](./cutover-plan.md) · [orr-checklist.md](./orr-checklist.md) · [slo-catalog.md](./slo-catalog.md) · [telemetry-schema.md](./telemetry-schema.md) · [hypercare-raci.md](./hypercare-raci.md) · [alert-routing.md](./alert-routing.md) · [product-bi-spec.md](./product-bi-spec.md) · [runbooks/](./runbooks/) | **`Pending Human Sign-Off`** | Full Tier 1 suite authored with zero fabricated metrics/webhooks; `5` service-specific runbooks grounded in repo truth; live RUM & external paging `Pending Pre-Commercial Setup`. |

---

## 2. Open Pre-GA Blockers & Conditions

1. **`AGPL-3.0` Commercial Hold (`BLK-03`):** Public Google Play GA blocked until human sign-off selects Ultralytics Enterprise License, `AGPL-3.0` open-source compliance, or an `Apache-2.0`/`MIT` detector swap, plus verified off-Colab checksums for `yolov11n-walnut-int8.onnx` and mobile `.tflite` files.
2. **EAS Cloud Build & Physical-Device Testing (`BLK-02`, `BLK-05`):** Execute EAS Android preview/AAB build and run `.maestro/` flows + SBTM charters `CH-01`–`CH-07` on real hardware (`0` open `S4`).
3. **Gate 3 Human Usability (`BLK-06`):** Complete `5` outdoor daylight human grower sessions (`G-P1`–`G-P5`) in [docs/ux/usability-test-plan.md](../ux/usability-test-plan.md) (`>= 90%` completion, `< 45 s`, mean `SUS >= 75`).
4. **Legal / DPO & Commercial API Clearance:** Sign off [dpia-walnutiq.md](../security/dpia-walnutiq.md) (incl. server-side EXIF/GPS re-strip & linkage-key deletion before external ML transfer, UK GDPR / DUAA / KVKK complaints deadlines, and cross-border DPAs), resolve **Open-Meteo** commercial licensing, and verify Vercel Pro ToS + AI-training opt-out on companion `walnutIQ-Web-app`.
5. **Live Staging Drills & Ops Ownership:** Execute live staging drills (a), (b), (c) in [rollback-drill-log.md](../deployment/rollback-drill-log.md), deploy updated Convex schema (`passwordResetRequests`, `listMyHarvestBatches`), assign named owners in [hypercare-raci.md](./hypercare-raci.md), configure external uptime/error alerts ([alert-routing.md](./alert-routing.md)), align Clerk Dashboard password minimum to `8` characters + operator MFA, and reconcile the 2 undocumented runtime env var names (`CLERK_SECRET_KEY`, `EXPO_PUBLIC_WEATHERAPI_KEY`) in `.env.example`.
6. **Stripe Webhook Activation *(Only if Enabling Paid Checkout)*:** Implement raw-body `Stripe-Signature` verification & idempotency in `convex/http.ts` before flipping `EXPO_PUBLIC_LAUNCH_RING=full` for paid shop checkout.

---

## 3. Human Sign-Off *(Do Not Pre-Check by AI)*

| Role | Name / Handle | Decision | Date | Signature / Ref |
| :--- | :--- | :-: | :-: | :-: |
| **Product / Business Owner** | `_______________` | **`Pending Human Sign-Off`** | `____-__-__` | `_______________` |
| **Engineering Maintainer** | `_______________` | **`Pending Human Sign-Off`** | `____-__-__` | `_______________` |
| **Operations / Support Lead** | `_______________` | **`Pending Human Sign-Off`** | `____-__-__` | `_______________` |
| **Legal / DPO Reviewer** | `_______________` | **`Pending Human Sign-Off`** | `____-__-__` | `_______________` |

> **Reserved for Chapter 15:** **HITL Gate 5 (Autonomy, Cost & Decommissioning)** — autonomous agent scope limits, commercial cloud cost ceilings, and legacy/decommission approval.
