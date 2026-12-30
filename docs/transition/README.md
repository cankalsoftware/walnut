# Stage 10: Transition, Operational Readiness & Runbooks (`WalnutIQ`)

> **Baseline Commit**: `e0a426530584af994feae7f09563349b338621fe` (`v0.9.0-rc1`)  
> **Release Posture**: **`CLOSED_TESTING_ONLY`** — Gate 5 is **`HOLD`** and public Google Play GA is **blocked** pending `AGPL-3.0` commercial-license clearance (`infra/ml-export/README.md`), live staging drills, physical-device runs, Gate 3 human usability sessions, and DPO legal sign-off.  
> **Planning Note**: Any duration, freeze window, or target not empirically timed in live staging is marked `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`.

## Artefact Index

| Document | Pillar | Purpose |
| :--- | :--- | :--- |
| [onboarding/README.md](./onboarding/README.md) | TNA, Diátaxis & KCS v6 | Persona-mapped training needs (`P-01`–`P-05`), 4-quadrant Docs-as-Code map, and quick-start verification |
| [orr-checklist.md](./orr-checklist.md) | ORR / PRR (Google SRE model) | 10-domain pre-cutover Go / No-Go checklist with `Pending Human Sign-Off` decision block |
| [cutover-plan.md](./cutover-plan.md) | Cutover & ELS / Hypercare | Phased pilot cohort strategy, freeze window, back-out triggers, legacy retirement, and ELS exit criteria |
| [runbooks/01-health-and-smoke-checks.md](./runbooks/01-health-and-smoke-checks.md) | Executable Runbook | Local automated gates and pilot mobile read-only smoke checks |
| [runbooks/02-rollback-and-recovery.md](./runbooks/02-rollback-and-recovery.md) | Executable Runbook | Cloud sync kill switch, companion web staged rollback, expand-only schema, and Play Console halt rule |
| [runbooks/03-dependency-outage-triage.md](./runbooks/03-dependency-outage-triage.md) | Executable Runbook | Clerk JWT, Convex outage / 5-day warning, free map tile, IP-geo, and weather timeout triage |
| [runbooks/04-secret-and-token-rotation.md](./runbooks/04-secret-and-token-rotation.md) | Executable Runbook | Secret/token rotation procedure (env var **names only** — zero values) |
| [runbooks/05-backup-and-restore.md](./runbooks/05-backup-and-restore.md) | Executable Runbook | Convex snapshot export/import, cloud-only `EP-05` CSV export, and handset device-loss protection |
| [adoption-and-handoff.md](./adoption-and-handoff.md) | Dead-Infra, RACI & Change Mgmt | Read-only dead-infra ledger, ELS/RACI matrix, complaints intake check, ADKAR / Kotter / Bridges |
