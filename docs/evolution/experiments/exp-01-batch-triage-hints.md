# Experiment Charter: `EXP-01` — Batch Triage Hints (`WalnutIQ`, Stage 12)

- **Status:** **`Not Run`** *(Charter only — feature flag not yet wired in source code)*
- **Observed Results:** **`Not Measured Locally`**
- **Owner:** `Pending Human Assignment` *(Product Owner / Engineering Maintainer)*
- **Surface Scope:** Wholesaler batch inspection UX — desktop companion portal `BatchTriageGrid` (separate `walnutIQ-Web-app` repo, per [../../ux/wireframes/03-wholesaler-batch-portal.drawio.svg](../../ux/wireframes/03-wholesaler-batch-portal.drawio.svg)) and optional read-only hints inside mobile wholesaler views (`app/(tabs)/marketplace.tsx`, `app/(tabs)/analytics.tsx`).
- **Feature Flag (Planned Name Only):** `EXPO_PUBLIC_EXP_BATCH_TRIAGE_HINTS` *(default: `'false'` — fail-closed)*
- **`expires_at` Sunset Date:** **`2027-03-31`** `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` *(must be graduated via PR + ADR update OR removed cleanly after `expires_at` per [../../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md](../../adrs/ADR-008-model-prototype-sunset-and-agpl-hold-boundary.md))*

---

## 1. Hypothesis
Showing concise, non-intrusive inline triage hints (e.g., moisture band check, keyboard shortcut cue `Tab / Arrow / Enter / Esc`, and calibration-preview badge when `isCalibrationPreview === true`) on wholesaler batch listings will reduce keyboard-only 5-batch triage time and mis-clicked enquiries **without** increasing accessibility errors, adding latency, or violating zero-PII telemetry rules.

---

## 2. Privacy-Safe Metrics (Zero PII — Consent Gated)

> Collection requires explicit `analyticsTelemetry === true` opt-in under `TR_KVKK` / `UK_GDPR` consent ([../../operations/telemetry-schema.md](../../operations/telemetry-schema.md)). **Zero** grower names, phones, emails, exact GPS coordinates, or message bodies may be recorded.

| Metric Type | Metric Name | Target / Guardrail | Baseline | Observed |
| :--- | :--- | :---: | :---: | :---: |
| **Primary** | Median time to filter, inspect, and shortlist 5 batches (keyboard-only / mobile) | `< 60 s` *(aligned with [../../ux/usability-test-plan.md](../../ux/usability-test-plan.md))* `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `Not Measured Locally` | **`Not Run`** |
| **Primary** | Task completion rate across 5 triage items | `>= 90%` `[ESTIMATE / ASSUMPTION — NOT SIMULATED]` | `Not Measured Locally` | **`Not Run`** |
| **Guardrail** | `@axe-core` critical / serious accessibility violations (`BatchTriageGrid`) | `0` | `Not Measured Locally` | **`Not Run`** |
| **Guardrail** | Focus-trap incidents during `Tab`/`Shift+Tab`/`Arrow`/`Esc` navigation | `0` | `Not Measured Locally` | **`Not Run`** |
| **Guardrail** | Small-cell suppression check (`n >= 5` participants/accounts before summarizing) | `Enforced` | `N/A` | **`Not Run`** |

---

## 3. Rollback & Kill-Switch Rule
1. **Instant Disable:** Set `EXPO_PUBLIC_EXP_BATCH_TRIAGE_HINTS=false` (default) to hide hints immediately with zero schema migration and zero impact on core B2B enquiries or offline sync (`ADR-005`).
2. **Stop Triggers:** Halt immediately if (a) any focus trap or critical a11y issue appears, (b) any PII field leaks into telemetry events, or (c) task completion drops below baseline during moderated testing.
3. **Post-Expiry Action (`2027-03-31`):**
   - **Graduate:** Remove flag wrapper, keep hints enabled, update `docs/ux/`, and record decision in `docs/project-log.md`.
   - **Retire:** Remove flag and dead hint components cleanly after **HITL** approval and green `npm run test:all`.
   - **Note:** Never treat synthetic AI dry-run results as human experiment evidence.
