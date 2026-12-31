# Stage 11 Live Operations & Observability (`WalnutIQ` — Tier 1 Full)

> **Milestone / Baseline:** `WalnutIQ: Tree Care & AI Count` (`com.walnutiq.analysis`, `app.json` `version: "1.0.0"`, `android.versionCode: 1`) | **Current `HEAD`:** `ba848a3`  
> **Release Track Policy:** **`CLOSED_TESTING_ONLY`** — Google Play Internal / Closed Testing only. Public Google Play General Availability (GA) is **blocked** pending Ultralytics `AGPL-3.0` commercial-license / detector-swap resolution ([licence-ip-register.md](../security/licence-ip-register.md), [infra/ml-export/README.md](../../infra/ml-export/README.md)), Gate 5 closure ([gate-05-quality-readiness-signoff.md](../testing/gate-05-quality-readiness-signoff.md)), Open-Meteo commercial licensing, and DPO sign-off on [dpia-walnutiq.md](../security/dpia-walnutiq.md).  
> **Governance Boundary:** **HITL Gate 5 (Autonomy, Cost & Decommissioning)** is explicitly reserved for **Chapter 15** — not executed or pre-approved in Stage 11.  
> **Honesty Labels:** Unmeasured runtime targets are marked `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`; unmeasured live telemetry is marked `Not Measured Locally`; unconfigured external paging/monitoring is marked `Pending Pre-Commercial Setup`; pending human decisions are marked `Pending Human Sign-Off`.

---

## 1. Stage 11 Artefacts (`docs/operations/`)

| Artefact | Purpose | Status |
| :--- | :--- | :---: |
| [cutover-plan.md](./cutover-plan.md) | `CLOSED_TESTING_ONLY` track lock, freeze windows, back-out triggers & legacy retirement delta *(cross-links Stage 10)* | `Active (Pilot Only)` |
| [orr-checklist.md](./orr-checklist.md) | Google SRE PRR/ORR Go/No-Go checklist across Vercel, Convex, Clerk, Stripe, kill switch, EXIF/DPIA & ML checksums | `Blocked (GA)` / `Pending Human Sign-Off` |
| [slo-catalog.md](./slo-catalog.md) | Measurable SLIs/SLOs across offline capture, SQLite outbox sync, Convex API, Clerk auth, Stripe webhooks & companion portal CWV | `Targets Defined (Live Not Measured)` |
| [telemetry-schema.md](./telemetry-schema.md) | Zero-PII client outbox & backend event/log schema, EXIF/GPS redaction (`DPA 2018 s. 171` risk), and prohibited fields | `Active` |
| [hypercare-raci.md](./hypercare-raci.md) | Time-boxed ELS/Hypercare window, RACI matrix, escalation roster, triage macros & complaints intake check | `Pending Human Assignment` |
| [alert-routing.md](./alert-routing.md) | `SEV-1`–`SEV-3` routing matrix, external paging status & read-only AI-assisted triage guardrails | `Pending Pre-Commercial Setup` |
| [product-bi-spec.md](./product-bi-spec.md) | Minimal zero-PII product & operational KPIs (activation, sync success, manual override, role conversion) | `Defined (Live Not Measured)` |
| [runbooks/](./runbooks/) | 5 executable, command-backed incident runbooks (Play Console halt, sync backlog, Stripe, Clerk, YOLO11n fallback) | `Present — Live Pending` |
| [gate-09-live-operations-signoff.md](./gate-09-live-operations-signoff.md) | Closing Stage 11 Gate 09 sign-off rolling up Stages 7–11 *(HITL Gate 5 reserved for Chapter 15)* | **`Pending Human Sign-Off`** |

---

## 2. Stage 7–10 Cross-Links (Zero Duplication)

Stage 11 extends — and does **not** copy verbatim — existing version-controlled artefacts:

| Stage | Canonical Location | Key Evidence / Scope |
| :--- | :--- | :--- |
| **Stage 7 — Testing & Quality (Gate 05)** | [docs/testing/](../testing/README.md) · [gate-05-quality-readiness-signoff.md](../testing/gate-05-quality-readiness-signoff.md) · [iso-25010-audit.md](../testing/iso-25010-audit.md) | `npm run test:all` Exit `0` (`72/72` Node `5/5`, `4/4` Python, `0` TS/Convex/arch errors); StrykerJS `89.12%` (`2026-12-29` baseline); Gate 5 = `HOLD` (`BLK-02`, `BLK-03`, `BLK-05`, `BLK-06`) |
| **Stage 8 — Security, DPIA & Licences** | [docs/security/](../security/README.md) · [dpia-walnutiq.md](../security/dpia-walnutiq.md) · [licence-ip-register.md](../security/licence-ip-register.md) · [walnutiq-threat-dragon.json](../security/walnutiq-threat-dragon.json) | OWASP 2025/2026 code hardening, Threat Dragon `v2.2.0` (`11` threats), client JPEG EXIF strip, `TR_KVKK`/`UK_GDPR` geo consent, `AGPL-3.0` & Open-Meteo holds |
| **Stage 9 — Deployment & ML Export** | [docs/deployment/](../deployment/rollback-drill-log.md) · [stage-09-deploy.example.yml](../deployment/stage-09-deploy.example.yml) · [v0.9.0-rc1.md](../deployment/release-summaries/v0.9.0-rc1.md) · [infra/ml-export/](../../infra/ml-export/README.md) · [infra/reference-coolify/](../../infra/reference-coolify/README.md) | Manual SHA-pinned deploy blueprint, rollback drills (a)/(b)/(c), real `weights/manifest.json` SHA-256, `PENDING_EXPORT` weights, reference-only Coolify/Render configs |
| **Stage 10 — Transition & Operational Readiness** | [docs/transition/](../transition/README.md) · [cutover-plan.md](../transition/cutover-plan.md) · [orr-checklist.md](../transition/orr-checklist.md) · [adoption-and-handoff.md](../transition/adoption-and-handoff.md) · [onboarding/README.md](../transition/onboarding/README.md) · [runbooks/01–05](../transition/runbooks/01-health-and-smoke-checks.md) | TNA (`P-01`–`P-05`), Diátaxis/KCS v6 onboarding, 10-domain Stage 10 ORR, pilot cutover steps, dead-infra audit, ADKAR/Kotter/Bridges, and 5 general runbooks |

---

## 3. Service-Specific Incident Runbooks (`docs/operations/runbooks/`)

| Runbook | Operational Scope | Repo Truth Status |
| :--- | :--- | :--- |
| [play-console-halt-rollback.md](./runbooks/play-console-halt-rollback.md) | Google Play Internal / Closed Testing halt & hotfix `android.versionCode` bump | Active Playbook (`CLOSED_TESTING_ONLY`) |
| [offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) | SQLite WAL FIFO outbox inspection, 5-day warning, & `FEATURE_CLOUD_SYNC_ENABLED=false` kill switch | Active Playbook (Local Unit Verified) |
| [stripe-webhook-mismatch.md](./runbooks/stripe-webhook-mismatch.md) | Signature verification, secret rotation (names only) & idempotency replay | Pre-Wired (`N/A — Phase 1 Gated`; no `convex/http.ts` webhook yet) |
| [clerk-auth-outage.md](./runbooks/clerk-auth-outage.md) | Read-only JWKS/issuer check, offline fallback continuity & `passwordResetRequests` triage | Active Playbook (Live Escalation Pending) |
| [yolo11n-export-fallback.md](./runbooks/yolo11n-export-fallback.md) | `sha256sum -c` / `Get-FileHash` check, `CALIBRATION` preview fallback & `AGPL-3.0` hold | Active Playbook (Weights `PENDING_EXPORT`) |

---

## 4. Governed AI-Assisted Triage Boundary (Mandatory)

AI agents operating in Stage 11 are restricted strictly to **read-only diagnosis and draft preparation**. Zero autonomous production mutation is permitted.

| Allowed (Read-Only / Assisted) | Prohibited (Requires Human HITL Approval) |
| :--- | :--- |
| Read-only synthetic probes (`GET` health/JWKS checks with non-secret URLs) | Mutating production environment variables, secrets, or Convex/Clerk/EAS settings |
| Inspecting redacted, zero-PII log prefixes and aggregate queue counts | Promoting, rolling back, halting, or deleting live deployments or Play Store releases autonomously |
| Running local verification (`npm run test:all`, `npm run arch:check`, `Get-FileHash`) | Disabling auth guards, TLS, CSP, EXIF stripping, `EXPO_PUBLIC_LAUNCH_RING`, or rate-limit gates |
| Drafting incident timelines, runbook updates, and reviewable PR fixes | Reading, printing, or pasting `.env`, `.env.local`, `*.keystore`, `*.jks`, or `*.pem` secret values |

---

## 5. Explicitly `N/A` & Pre-Commercial Scope Boundaries

- **Live Stripe Webhook Handler (`convex/http.ts`):** `N/A — Not Yet Deployed`. `app/shop.tsx` is gated by `EXPO_PUBLIC_LAUNCH_RING=phase1` (`ADR-004`) and uses inquiry/off-platform checkout (`convex/shop.ts`). `.env.example` lists commented placeholders only (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).
- **Companion Web Admin / Wholesaler Portal (`walnutIQ-Web-app` / Vercel):** Hosted outside this mobile repository. Vercel Pro ToS, AI-training opt-out, and portal Core Web Vitals (`SLO-06`) apply to that sibling repo and are `Not Measured Locally` here.
- **Self-Hosted VPS / Coolify Live Instance:** `N/A — Reference Pattern Only`. `infra/reference-coolify/` carries no live VPS connection.
- **External Paging / Uptime Monitoring Webhooks:** `Pending Pre-Commercial Setup` (no Slack, PagerDuty, or Sentry DSN wired in this repository).
- **HITL Gate 5 (Autonomy, Cost & Decommissioning):** Reserved explicitly for **Chapter 15**.
