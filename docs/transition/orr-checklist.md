# Operational Readiness Review (ORR / PRR) — `WalnutIQ`

*Modelled on the Google SRE Production Readiness Review (PRR).*  
**Release / Milestone:** `v0.9.0-rc1` (`e0a426530584af994feae7f09563349b338621fe`) | **Target Environment:** Google Play **Closed Testing Only** (`CLOSED_TESTING_ONLY`) | **Review Date:** `2026-12-30`

| Domain | Check Item | Evidence / Reference | Status | Owner |
| :--- | :--- | :--- | :---: | :--- |
| **Backup & Restore** | Convex snapshot export/import and cloud-only `EP-05` CSV export drill verified | [runbooks/05-backup-and-restore.md](./runbooks/05-backup-and-restore.md) | `Pending Execution` | Engineering Lead |
| **Reliability** | Local automated suite passes (`51/51` `5×` determinism, `4/4` Python, `arch:check` `0` violations); live preview smoke checks executed | Local: `PASS` (`docs/test-results/latest-results.md`); Live preview: `Pending Execution` | `Partial` | Engineering Lead |
| **Rollback** | Reversions (a) kill switch, (b) companion web staged rollback, (c) expand-only schema compatibility rehearsed | Local: (a)/(c) unit verified; Live staging: `Pending Execution` ([rollback-drill-log.md](../deployment/rollback-drill-log.md)) | `Partial` | Engineering Lead |
| **Observability** | Zero-PII log hygiene verified locally; crash/alert routing and on-call owner active | Local spy test (`tests/sqliteWal.integration.test.ts`): `PASS`; Live alerting: `Pending Execution` | `Partial` | Operations / Support |
| **Runbook Freshness** | Operational runbooks match current `package.json`, `convex/sync.ts`, `ADR-005`, and env var names | [runbooks/01–05](./runbooks/01-health-and-smoke-checks.md) | `Present — Live Pending` | Engineering Lead |
| **Security & Privacy** | OWASP 2025/2026 remediated, client JPEG EXIF strip wired, CI SHAs pinned; DPO sign-off & server-side EXIF check complete | [docs/security/README.md](../security/README.md), [dpia-walnutiq.md](../security/dpia-walnutiq.md) (`Pending Human Sign-Off`) | `Partial` | Legal / DPO & Eng |
| **Complaints Intake** | Accessible data-protection complaints intake route confirmed *(verify UK DUAA / ICO / KVKK statutory acknowledgement & response deadlines with qualified legal counsel)* | `app/legal.tsx` displays `EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL`; formal ticket SLA workflow `Pending` | `Partial` | Legal / Compliance |
| **Config & Secrets** | Required env var **names** documented (values in Convex / EAS / secret vault only) | [.env.example](../../.env.example); 3 undocumented keys flagged in [adoption-and-handoff.md](./adoption-and-handoff.md) | `Partial` | Engineering Lead |
| **Licensing & ToS** | `AGPL-3.0` hold, Open-Meteo commercial tier, Clerk/Convex DPAs, and Vercel Pro ToS / AI-training opt-out cleared | [licence-ip-register.md](../security/licence-ip-register.md), `infra/ml-export/README.md` (`AGPL_3_0_HOLD=ACTIVE`) | `Blocked (GA)` | Legal / Product Owner |
| **Support & Escalation** | Escalation roster, triage macros, and ELS/hypercare exit criteria published | [adoption-and-handoff.md](./adoption-and-handoff.md) (`Pending Human Assignment`) | `Partial` | Operations / Support |

## Go / No-Go Decision
- **Public Google Play GA Decision:** **`No-Go`** — Blocked by `AGPL-3.0` hold (`BLK-03`), `BLK-02` (live EAS cloud build), `BLK-05` (physical-device Maestro/SBTM), `BLK-06` (Gate 3 human usability), and DPO legal sign-off.
- **Internal / Closed Testing Pilot Decision:** **`Pending Human Sign-Off`** *(Candidate for `Conditional Go` once live Convex deploy, EAS preview build, and Reversions (a)/(c) execute on staging.)*
- **Approver:** `_______________` *(Engineering Lead / Product Owner)*
- **Date:** `____-__-__`
