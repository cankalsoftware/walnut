# Onboarding, TNA & Documentation Architecture (`WalnutIQ`)

Maintained as **Docs-as-Code** (plain Markdown in Git, PR-reviewed), structured with **Diátaxis**, and continuously updated via **KCS v6** from recurring support tickets and incident notes. Public-facing digital guides target **WCAG 2.2 Level AA**.

---

## 1. Training Needs Analysis (TNA)

Grounded strictly in verified personas from [docs/personas/README.md](../../personas/README.md):

| Persona | Daily Tasks | Digital Comfort / Connectivity / Anxiety | Minimum Effective Format | WCAG 2.2 AA Check |
| :--- | :--- | :--- | :--- | :---: |
| **`P-01`** Commercial & Homestead Walnut Grower | Map plots (`EP-01`), log care/frost (`EP-02`), capture offline harvest batches (`EP-03`), sync on Wi-Fi/4G/5G (`EP-04`), export cloud-only CSV (`EP-05`) | Low-to-moderate mobile comfort; intermittent rural signal; fears losing unuploaded harvest logs | 1-page printable quick-start card + short in-app `?` `HelpButton` tips covering offline queue, immediate post-ACK clearing, and 5-day warning pop-up | `Pending` |
| **`P-02`** Dual-Role Producer-Wholesaler | Manage orchards (`enableOrchardTools: true`) + browse/list wholesale lots (`EP-05`); test preview camera calibration (`CALIBRATION`) | Moderate-to-high comfort; wants honest AI confidence limits (`< 75%` amber override) and accurate cloud-only lot exports | Role-switch cheat sheet + camera honesty note + `upload-all-before-CSV` checklist | `Pending` |
| **`P-03`** Wholesale Walnut Buyer | Filter buyer directory, verify `~4 km` approx locations, initiate direct inquiries (`enableOrchardTools: false`) | Moderate comfort; anxious about fake listings or blocked contacts before completing buyer profile | Buyer onboarding card explaining `"How We Work"` profile completion and Phase 1 read-only scope (`EXPO_PUBLIC_LAUNCH_RING=phase1`) | `Pending` |
| **`P-04`** Gloved Dead-Zone Rural Orchardist | One-handed gloved field capture in zero reception with high-contrast sunlight mode (`>= 48 dp` / `56 dp` targets) | High sunlight glare, gloves, zero cell bars; high anxiety over accidental loss or failed syncs | Visual 3-step offline field card (`Capture -> Check Pending -> Sync on Wi-Fi/4G/5G`) + 5-day warning explanation | `Pending` |
| **`P-05`** Platform & ML Studio Admin / Solo Tech Lead | Run `npm run test:all`, manage Convex env vars & Clerk issuer, enforce `AGPL-3.0` hold, rehearse rollback drills | High technical comfort; key risk is config drift, secret leakage, or accidental GA rollout before licence clearance | Stage 9/10 operator runbooks (`docs/transition/runbooks/`) + ORR/PRR checklist | `N/A — internal Git docs` |
| **`P-06`** Ecosystem / Store Reviewers & Crawlers | Automated review/auth/tile/discovery interactions | `N/A — non-human / automated ecosystem actors` | Store review credentials & legal URLs (`app/legal.tsx`) | `N/A` |
| **`P-07`** Adversarial Anti-Persona | Cross-tenant writes, UGC spam, Phase 1 fence probes | `N/A — misuse / anti-persona (mitigated via controls, not training)` | Guardrails (`OWNERSHIP_REJECTED`, `NEEDS_REVIEW`, server pricing) | `N/A` |

---

## 2. Diátaxis Documentation Map

| Quadrant | Purpose | Audience | Artefact / Location | Status |
| :--- | :--- | :--- | :--- | :---: |
| **Tutorials** | Guided first-run learning walkthrough | `P-01`–`P-04`, new devs | `OnboardingTourModal.tsx` (auto-shows on first login + replayable from Setup), [docs/ux/user-journeys.md](../../ux/user-journeys.md) | `Present` |
| **How-To Guides** | Goal-oriented operational & end-user task recipes | `P-01`–`P-05`, support | `app/help.tsx` (Help & FAQ), `app/contact.tsx` (Support & Complaints), [runbooks/01–05](../runbooks/01-health-and-smoke-checks.md) | `Present` |
| **Reference** | Accurate specs: routes, scripts, env var **names only**, owners | `P-05`, `P-06` | [AGENTS.md](../../../AGENTS.md), [.env.example](../../../.env.example), [docs/architecture/contracts/README.md](../../architecture/contracts/README.md) | `Present` |
| **Explanation** | Architectural rationale & trade-offs | `P-05`, reviewers | [docs/adrs/README.md](../../adrs/README.md) (`ADR-001`–`ADR-005`) | `Present` |

---

## 3. KCS v6 Maintenance Loop
- Every recurring pilot grower question, support email, or incident follow-up **MUST** produce a small PR updating the matching Diátaxis doc or runbook under `docs/transition/` (rather than living only in private messages).
- Check `docs/project-log.md` for chronological context before editing guides.

---

## 4. Quick-Start Verification (`P-05` Operators)
- **Install dependencies**: `npm ci`
- **Local backend / mobile dev**: `npx convex dev` and `npx expo start --clear`
- **Full local verification suite**: `npm run test:all` (covers `typecheck`, Convex `tsc`, `5×` determinism across `10` Node suites, Python `4/4`, and `arch:check` `0` violations)
- **Where to ask for help / escalation**: `Pending Human Assignment` (see [adoption-and-handoff.md](../adoption-and-handoff.md))
