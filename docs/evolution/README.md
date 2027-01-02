# Stage 12: Evolution, Continuous Improvement & Retirement (`WalnutIQ` — Tier 1 Full)

> **Milestone / Baseline:** `WalnutIQ: Tree Care & AI Count` (`com.walnutiq.analysis`, `app.json` `version: "1.0.0"`, `android.versionCode: 1`) | **Current `HEAD`:** `66404f0` | **Date:** `2027-01-01`  
> **Release Track Policy:** **`CLOSED_TESTING_ONLY`** — Public Google Play General Availability (GA) remains **`BLOCKED`** pending Ultralytics **`AGPL-3.0`** resolution (Enterprise License vs. `Apache-2.0`/`MIT` detector swap vs. `AGPL-3.0` compliance), Gate 5 blockers (`BLK-02`, `BLK-03`, `BLK-05`, `BLK-06`), Open-Meteo commercial terms, and qualified legal/DPO review.  
> **Gate Status:** **Gate 10 / HITL Gate 5 (Autonomy, Cost & Decommissioning)** = **`Pending Human Sign-Off`**.  
> **Honesty Labels:** Unmeasured telemetry, experiment results, and savings are marked `Not Measured Locally` / `Not Run`; planning projections and cadences are marked `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`; pending approvals are marked `Pending Human Sign-Off`.

---

## 1. Stage 12 Artefact Index (`docs/evolution/` + `ADR-008`)

| Artefact | Purpose | Status |
| :--- | :--- | :---: |
| [retrospective-cycle-01.md](./retrospective-cycle-01.md) | Cycle-01 observed wins, friction points, technical debt (`knip` / model IDs / `expires_at` flags), and security/licence learnings | `Recorded` |
| [evolution-to-vision-loop.md](./evolution-to-vision-loop.md) | Structured Cycle-02 feedback loop mapping learnings back to `docs/epic/` & `docs/project-log.md` within the Negative Scope Fence | `Active` |
| [experiments/exp-01-batch-triage-hints.md](./experiments/exp-01-batch-triage-hints.md) | Governed experiment charter for batch triage hints (hypothesis, zero-PII metrics, `expires_at`, kill switch) | **`Not Run`** |
| [decommissioning/legacy-prototype-and-model-sunset.md](./decommissioning/legacy-prototype-and-model-sunset.md) | Safe retirement protocol for legacy prototype helpers/assets & `YOLO11n` artifacts (SHA-256 + HITL deletion gates) | `Active Policy` |
| [decommissioning/play-console-sunset-plan.md](./decommissioning/play-console-sunset-plan.md) | Google Play Internal / Closed Testing halt & sunset plan (version-bumped hotfix rule; GA blocked) | `Active Policy` |
| [decommissioning/finops-decommission-log.md](./decommissioning/finops-decommission-log.md) | Monthly read-only FinOps & idle-resource sweep ledger (AI-training opt-out, zero-traffic endpoints, vendor gates) | `Not Measured Locally` |
| [retention-and-erasure-matrix.md](./retention-and-erasure-matrix.md) | System-by-system retention, EXIF/GPS strip & reversible-linkage-key check (`DPA 2018 s. 171` risk), erasure workflow & legal flags | `Pending Legal / DPO Review` |
| [gate-10-evolution-and-retirement-signoff.md](./gate-10-evolution-and-retirement-signoff.md) | Final Stage 12 roll-up of Stages 7–12 & **HITL Gate 5** (Autonomy, Cost & Decommissioning) checklist | **`Pending Human Sign-Off`** |
| [../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md](../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md) | New immutable ADR proposal governing model/prototype sunset, `AGPL-3.0` hold, and experiment flag expiry | `Proposed` |

---

## 2. Stage 7–11 Cross-Links (Zero Duplication)

Stage 12 references — and intentionally does **not** copy verbatim — existing canonical documentation:

| Stage | Canonical Path | Key Scope |
| :--- | :--- | :--- |
| **Stage 1 — Vision & Scope** | [../epic/README.md](../epic/README.md) · [../project-log.md](../project-log.md) | Portfolio MoSCoW (`55%` Must / `25%` Should / `20%` Could), `Won't Have` Negative Scope Fence (`ADR-003`) |
| **Stage 7 — Testing (Gate 05)** | [../testing/gate-05-quality-readiness-signoff.md](../testing/gate-05-quality-readiness-signoff.md) · [../testing/iso-25010-audit.md](../testing/iso-25010-audit.md) | `npm run test:all` (`72/72` Node `5/5`, `4/4` Python, `0` TS/Convex/arch errors); StrykerJS `89.12%` (`2026-12-29`); Gate 5 = `HOLD` |
| **Stage 8 — Security, DPIA & Licences** | [../security/README.md](../security/README.md) · [../security/dpia-walnutiq.md](../security/dpia-walnutiq.md) · [../security/licence-ip-register.md](../security/licence-ip-register.md) | Threat Dragon `v2.2.0`, `TR_KVKK`/`UK_GDPR` consent, client JPEG EXIF strip, `AGPL-3.0` & Open-Meteo holds |
| **Stage 9 — Deployment & ML Export** | [../deployment/rollback-drill-log.md](../deployment/rollback-drill-log.md) · [../deployment/stage-09-deploy.example.yml](../deployment/stage-09-deploy.example.yml) · [../../infra/ml-export/README.md](../../infra/ml-export/README.md) | SHA-pinned deploy blueprint, rollback drills (a)/(b)/(c), `weights/manifest.json` SHA-256, `PENDING_EXPORT` weights |
| **Stage 10 — Transition & Runbooks** | [../transition/README.md](../transition/README.md) · [../transition/adoption-and-handoff.md](../transition/adoption-and-handoff.md) | TNA (`P-01`–`P-05`), dead-infra audit ledger, RACI, ADKAR/Kotter/Bridges, `runbooks/01–05` |
| **Stage 11 — Live Operations (Gate 09)** | [../operations/README.md](../operations/README.md) · [../operations/gate-09-live-operations-signoff.md](../operations/gate-09-live-operations-signoff.md) | `CLOSED_TESTING_ONLY` lock, SLOs, zero-PII telemetry, alert routing, 5 service runbooks |
| **CI Workflow** | [../../.github/workflows/ci-quality-and-security.yml](../../.github/workflows/ci-quality-and-security.yml) | SHA-pinned Node 22 / Python 3.11 / `npm run test:all` / `npm audit` / Trivy `v0.35.0` |

---

## 3. Explicitly `N/A` / Absent Capabilities

- **`knip` Automated Dead-Code CLI:** `Not Installed Locally` (not listed in `package.json` `devDependencies`). Stage 10's manual read-only dead-infra ledger in [../transition/adoption-and-handoff.md](../transition/adoption-and-handoff.md) serves as the current inventory.
- **ADR Numbers `ADR-006` / `ADR-007`:** `N/A — Unassigned in this repository`. Existing immutable Accepted ADRs are `ADR-001` through `ADR-005`; `ADR-008` is added cleanly without modifying prior ADRs.
- **Live Stripe Webhook (`convex/http.ts`):** `N/A — Not Yet Deployed`. `app/shop.tsx` is gated behind `EXPO_PUBLIC_LAUNCH_RING=phase1` (`ADR-004`).
- **Companion Web Admin / Wholesaler Portal (`walnutIQ-Web-app` / Vercel):** External sibling repository; Vercel preview cleanup, Pro ToS, AI-training opt-out, and desktop `BatchTriageGrid` telemetry are `Not Measured Locally` here.
- **Self-Hosted VPS / Coolify Instance:** `N/A — Reference Pattern Only` ([../../infra/reference-coolify/README.md](../../infra/reference-coolify/README.md)).
- **Exported ML Binaries (`yolov11n-walnut-int8.onnx`, `.tflite`):** `PENDING_EXPORT` ([../../infra/ml-export/yolov11n-checksums.sha256](../../infra/ml-export/yolov11n-checksums.sha256)).
