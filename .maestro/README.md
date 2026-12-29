# Maestro Mobile E2E Flows (`WalnutIQ`)

> **Status**: **Authored — Pending Device Run** (requires `eas.json` dev/preview build and an Android emulator or physical device with `com.walnutiq.analysis` installed).

## Suites

| Suite | Flow File | Purpose | Target Runtime |
| :--- | :--- | :--- | :--- |
| **Smoke** | `smoke-01-launch-and-tabs.yaml` | Verifies cold launch and core tab visibility (`Orchard`, `Care Plan`, `Market`) | `< 1 min` |
| **Smoke** | `smoke-02-scanner-calibration-honesty.yaml` | Verifies camera/scanner flow discloses honest `CALIBRATION` state when `weights/manifest.json` has `ready: false` (`ADR-002`) | `< 2 min` |
| **Regression** | `regression-01-offline-harvest-capture.yaml` | Verifies aeroplane-mode capture, queue persistence, and relaunch retention (`ADR-001`, `CH-01`) | `~3 min` |

## Run Commands (Once Maestro CLI & Emulator Are Ready)

```powershell
# Smoke suite (< 3 min)
maestro test .maestro/smoke-01-launch-and-tabs.yaml .maestro/smoke-02-scanner-calibration-honesty.yaml

# Regression suite
maestro test .maestro/regression-01-offline-harvest-capture.yaml

# JUnit XML output (for CI / Allure aggregation)
maestro test --format junit --output docs/test-results/maestro-junit.xml .maestro/
```
