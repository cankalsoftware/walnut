# Lessons Learned (WalnutIQ)

Record verified bugs, subtle runtime gotchas, and environment pitfalls here using the template below so future agents do not repeat them.

---

## Entry Template

```markdown
### YYYY-MM-DD — <Short Title>
- **Issue**: <What broke or misled debugging?>
- **Fix / Rule**: <Exact root cause fix and guardrail to enforce going forward>
- **Applies To**: `<relative/path/or/area>`
```

---

### 2026-12-11 — Never Swallow Failures in `export_weights.py`
- **Issue**: Catching mobile export exceptions and still setting `"ready": True, "fallbackSimulation": False` in `weights/manifest.json` falsely flags unexported `.pt`-only weights as production `.tflite` weights.
- **Fix / Rule**: Fail hard (`sys.exit(1)`) if the requested `.tflite` / `.onnx` output file is missing, empty, or wrong extension, leaving `weights/manifest.json` untouched.
- **Applies To**: `backend/yolo/scripts/export_weights.py`, `weights/manifest.json`

### 2026-12-11 — Gate Convex React Hooks Behind `isCloudConfigured` on Mobile Screens
- **Issue**: Calling `useQuery` or `useMutation` directly in a root screen component crashes when running offline/fallback without `EXPO_PUBLIC_CONVEX_URL` (`ConvexProvider` not mounted).
- **Fix / Rule**: Mount Convex hook bridges inside child helper components rendered only when `isCloudConfigured` is `true` (see `ConvexShopProductLoader` in `app/shop.tsx`).
- **Applies To**: `app/shop.tsx`, `app/`, `src/providers/ConvexClerkProvider.tsx`

### 2026-12-11 — Keep `careDefaults` Free of API Keys
- **Issue**: Storing an optional Google Maps API key on `careDefaults` and returning the whole document via `getCareDefaults` exposes secrets to unauthenticated clients.
- **Fix / Rule**: Standardize on 100% free tile providers (`esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap`), strip `googleMapsApiKey` from public queries, and never expose private keys in Convex public tables.
- **Applies To**: `convex/careBroadcasts.ts`, `src/utils/mapTileProviders.ts`, `web-app/src/components/MobileCareBroadcasts.tsx`

### 2026-12-11 — Guard Node Type-Stripped Imports in `tests/`
- **Issue**: Running `node --experimental-strip-types --test` fails on TypeScript value vs. type re-exports unless types use explicit `import type` / `export type`, and client test targets must avoid importing `react-native` or `expo-sqlite` directly in Node tests.
- **Fix / Rule**: Keep pure domain logic (sync runner, tile coordinate math) free of `react-native` imports and use `import type` / `export type` across tested services.
- **Applies To**: `src/services/offlineSyncService.ts`, `src/services/networkQualityService.ts`, `src/utils/mapTileProviders.ts`, `tests/`

### 2026-12-11 — Ordered SQLite `PRAGMA user_version` Migrations
- **Issue**: Overwriting `PRAGMA user_version` blindly without checking `currentVersion` skips/repeats schema steps and prevents safe future table migrations.
- **Fix / Rule**: Read `PRAGMA user_version` at DB initialization and gate migrations incrementally (`if (currentVersion < N)`), updating to the target version only after schema changes succeed.
- **Applies To**: `src/services/sqliteCache.ts`
