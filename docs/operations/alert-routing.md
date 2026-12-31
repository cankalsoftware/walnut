# Alert Routing & Governed AI-Assisted Triage (`WalnutIQ`, Stage 11)

> **Alerting Tooling Status:** **`Pending Pre-Commercial Setup`** — No external uptime monitor, PagerDuty key, Slack incoming webhook, or crash-reporting DSN is currently wired in this repository. Zero webhook URLs or alerting secrets are fabricated here.

---

## 1. `SEV-1`–`SEV-3` Severity & Routing Matrix

| Severity | Trigger / Concrete Failure Mode | Grower / Business Impact | Primary Owner | Initial Response Target | Linked Runbook |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **`SEV-1`** | Confirmed local SQLite deletion **without** server `SYNCED` ACK (`ADR-005`), auth/security breach, unauthorized `ready: true` flip breaching `AGPL-3.0` hold, or crash boot loop on pilot builds | Potential harvest data loss, security/license exposure, or unusable app | Engineering Maintainer *(Escalate: Product Owner + Legal/DPO)* | `<= 30 min` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | [play-console-halt-rollback.md](./runbooks/play-console-halt-rollback.md) · [offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) · [yolo11n-export-fallback.md](./runbooks/yolo11n-export-fallback.md) |
| **`SEV-2`** | Convex sync failure spike (`SLO-02`/`SLO-03`), Clerk JWKS/login outage (`SLO-04`), broken `TR_KVKK`/`UK_GDPR` consent modal, `EP-05` CSV corruption, or *(Phase 2)* Stripe webhook signature mismatch (`SLO-05`) | Cloud sync/login/export blocked; offline local capture continues safely | Engineering Maintainer *(Owner: Operations / Support)* | `<= 4 hours` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | [offline-sync-backlog-check.md](./runbooks/offline-sync-backlog-check.md) · [clerk-auth-outage.md](./runbooks/clerk-auth-outage.md) · [stripe-webhook-mismatch.md](./runbooks/stripe-webhook-mismatch.md) |
| **`SEV-3`** | Elevated `>= 5`-day unsynced warnings from rural dead zones, weather/IP-geo timeout fallbacks (`Open-Meteo` -> `MET Norway` / `locale_fallback`), companion portal CWV regression (`SLO-06`), or `passwordResetRequests` queue buildup | Degraded convenience or manual admin follow-up; zero data loss | Operations / Support Lead | `<= 2 business days` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | [03-dependency-outage-triage.md](../transition/runbooks/03-dependency-outage-triage.md) · [01-health-and-smoke-checks.md](../transition/runbooks/01-health-and-smoke-checks.md) |

---

## 2. Pre-Commercial Alerting Setup Checklist *(Pending)*

Configure **outside Git** prior to scaling beyond the small Closed Testing cohort:
- [ ] Named primary & backup on-call recipients in [hypercare-raci.md](./hypercare-raci.md).
- [ ] Read-only synthetic availability monitor for Clerk JWKS (`CLERK_JWT_ISSUER_DOMAIN/.well-known/jwks.json`) and companion portal URL (`walnutIQ-Web-app`).
- [ ] Convex Dashboard error-rate notifications routed to human owner inbox.
- [ ] Privacy/zero-PII crash reporting review before adding any mobile SDK (must satisfy [telemetry-schema.md](./telemetry-schema.md) and consent rules).

---

## 3. Governed AI-Assisted Triage Rules (Stage 11 Mandatory Boundary)

AI assistants participate **strictly in read-only diagnosis and draft preparation**. **HITL Gate 5 (Autonomy, Cost & Decommissioning)** remains reserved for **Chapter 15**.

| Allowed (Read-Only / Assisted) | Prohibited (Requires Human HITL Approval) |
| :--- | :--- |
| Running read-only probes (`GET` JWKS/health checks using non-secret URLs) | Mutating production environment variables, Convex/Clerk/EAS secrets, or Stripe keys |
| Inspecting redacted, zero-PII error codes and aggregate queue counts | Promoting, halting, rolling back, or deleting Google Play tracks or live deployments |
| Running local verification (`npm run test:all`, `npm run arch:check`, `Get-FileHash`) | Disabling `convex/auth.config.ts` fail-closed checks, `EXPO_PUBLIC_LAUNCH_RING`, EXIF stripping, or TLS/CSP |
| Summarizing incident timelines, drafting runbook updates, and proposing reviewable PRs | Reading, printing, copying, or committing `.env`, `.env.local`, `*.keystore`, `*.jks`, or `*.pem` values |
| Suggesting support replies based on [hypercare-raci.md](./hypercare-raci.md) macros | Contacting growers externally or publishing legal/ICO/KVKK statements without human approval |
