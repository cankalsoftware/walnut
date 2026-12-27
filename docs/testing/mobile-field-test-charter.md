# Mobile Field Exploratory Test Charters (`WalnutIQ` SBTM)

> **Purpose**: Session-Based Test Management (**SBTM**) exploratory test charters strictly for the **WalnutIQ Expo Mobile App (Android & iOS)**.  
> **Book Alignment Note**: Replaces the book's `web-test-charter.md` because `WalnutIQ` is the mobile app repository only (web admin/portal lives in a separate repo).  
> **Last Verified**: 2026-12-27  
> **Rule**: Exploratory sessions **complement** — and never replace — automated suites (`npm test`, `npm run arch:check`) or Gate 3 human usability evidence ([docs/ux/usability-test-plan.md](../ux/usability-test-plan.md)).

---

## 1. Charter Roster (`CH-01`–`CH-07`)

| Charter ID | Title & Mission | Target Surfaces / ADRs | Timebox | Priority | Status |
| :-: | :--- | :--- | :-: | :-: | :-: |
| **`CH-01`** | **Aeroplane-Mode Orchard Field & Harvest Capture**: Explore creating orchard blocks, seasonal care logs, and harvest batches with zero connectivity; force-close and reopen the app to verify crash-safe SQLite WAL persistence. | `app/(tabs)/index.tsx`, `app/(tabs)/calendar.tsx`, `src/services/sqliteCache.ts` (`ADR-001`) | `45 min` | `P0` | Pending Device Run |
| **`CH-02`** | **Rural Signal Flapping & Mid-ACK Recovery**: Toggle `offline -> 2G -> 3G -> 4G/Wi-Fi` while batches are queued; kill app mid-sync and restore connectivity to verify strict 1-by-1 FIFO order, `60 s` `IN_FLIGHT` lease recovery, and zero duplicates. | `src/services/offlineSyncService.ts`, `src/services/networkQualityService.ts`, `convex/sync.ts` (`ADR-001`) | `60 min` | `P0` | Pending Device Run *(needs `@react-native-community/netinfo`)* |
| **`CH-03`** | **Single-Grower Ownership Conflict & Quarantine**: Test syncing a record referencing another grower's `orchardFieldId` and an expired auth session; confirm `OWNERSHIP_REJECTED` moves **only** the bad row to `NEEDS_REVIEW` without blocking valid rows, and `AUTH_EXPIRED` pauses cleanly. | `convex/sync.ts`, `convex/orchardFields.ts`, `src/services/offlineSyncService.ts` (`ADR-001`, `P-07`) | `45 min` | `P0` | Pending Device Run |
| **`CH-04`** | **Live Camera HUD, `CALIBRATION` Honesty & Low-Confidence Override**: Explore canopy, ground, and growth modes with camera granted and denied; verify `CALIBRATION` badge honesty when `weights/manifest.json` has `ready: false`, `< 75%` amber override stepper ergonomics, and manual fallback entry. | `app/(tabs)/scanner.tsx`, `src/adapters/vision/YieldInferenceAdapter.ts`, `weights/manifest.json` (`ADR-002`) | `45 min` | `P0` | Pending Device Run |
| **`CH-05`** | **Free-Only Offline Map Tile Packs**: Download a field tile pack (`<= 18` tiles), switch to aeroplane mode, and reopen the field map; repeat with tile host blocked to verify graceful offline coordinate fallback and zero paid Google Maps key errors. | `src/services/offlineMapCacheService.ts`, `src/components/FieldGoogleMapPicker.tsx`, `app.config.ts` (`ADR-002`) | `45 min` | `P1` | Pending Device Run |
| **`CH-06`** | **Sunlight High-Contrast & Gloved Ergonomics**: Test outdoors in direct sun and canopy shade wearing light work gloves; toggle Light/Dark modes, check `48 dp` / `56 dp` touch targets, verify OS large-font mode does not clip tabs (`tabBarAllowFontScaling: false`). | `src/theme/colors.ts`, `app/(tabs)/_layout.tsx`, `docs/ux/design-tokens.json` | `45 min` | `P1` | Pending Device Run |
| **`CH-07`** | **Auth, Role Gating, Privacy & Phase 1 Scope Fence**: Explore sign-in/out, role-gated tabs, banned/incomplete onboarding paths, `~4 km` snapped buyer coordinates (confirm exact GPS is never leaked), invalid moisture inputs (`0`, `-5`, `105`), and flag any `ADR-003` Negative Scope Fence leakage. | `app/auth.tsx`, `app/(tabs)/marketplace.tsx`, `convex/lib/auth.ts`, `src/domain/contracts/moisture.ts` (`ADR-003`) | `60 min` | `P1` | Pending Device Run |

---

## 2. SBTM Session Log Template *(Copy Per Device Run)*

> Never commit real grower names, emails, phone numbers, or exact orchard GPS coordinates.

```markdown
### Session Log: <CH-XX> — <Short Label>
- **Date**: YYYY-MM-DD
- **Tester ID**: <e.g., QA-01>
- **Device / OS / Build**: <e.g., Android 14, 360x800, EAS build v1.0.0 (1)>
- **Network Profile**: <Aeroplane | 2G | 3G | 4G | Wi-Fi | Flapping>
- **Timebox**: <45 / 60 min>
- **SBTM Breakdown (must sum to 100%)**: Setup `___%` | Test Design & Execution `___%` | Bug Investigation `___%`
- **Oracles Checked**: `ADR-001` / `ADR-002` / `ADR-003` / `design-tokens.json` / `weights/manifest.json`
- **Findings**:
  - **Bugs (`S1`–`S4`)**: <None or ID + repro steps + screenshot ref>
  - **Issues / Risks**: <e.g., native netinfo fallback misreported 2G as 4G>
  - **Questions for Product / Eng**: <Open decision needed>
- **Charter Verdict**: `Pass` | `Pass with Risks` | `Fail (Blocked)`
```

---

## 3. Execution Notes for WalnutIQ

- **Pre-Test Safety Check**: Confirm `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` is unset when testing `CH-05` free-only compliance.
- **No Unattended External Charges**: Do not trigger real payment charges or production broadcasts during exploratory sessions; use dev/staging Convex deployments.
- **Escalation**: Any `S4` defect (offline data loss, `OWNERSHIP_REJECTED` queue stall, unlabelled simulated CV count, exact GPS leak) must be logged immediately in [gate-05-quality-readiness-signoff.md](./gate-05-quality-readiness-signoff.md).
