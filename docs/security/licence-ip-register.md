# Commercial License & IP Compliance Register (`WalnutIQ` Mobile)

> **Disclaimer**: Engineering license risk screening only — **not formal legal advice**. Verify dual-licensed, attribution-bearing, commercial API, and ML model-weight terms with qualified legal counsel prior to commercial distribution.  
> **Last Verified**: `2026-12-29` (observed directly from `node_modules/*/package.json` & `package-lock.json` — zero licenses guessed from memory).

---

## 1. npm Dependency Inventory Summary

| Scope | Total Packages | Green — Permissive (`Pass`) | Amber — Conditional (`Warning`) | Red — Restricted (`High Warning`) | Unknown / Unlicensed |
| :--- | :-: | :-: | :-: | :-: | :-: |
| **Direct Runtime (`dependencies`)** | **`22`** | **`22`** (`MIT`, `Apache-2.0`) | `0` | `0` | `0` |
| **Direct Dev (`devDependencies`)** | **`7`** | **`7`** (`MIT`, `Apache-2.0`, `ISC`) | `0` | `0` | `0` |
| **Transitive Runtime (`package-lock.json`)** | **`828`** | **`813`** | **`15`** | `0` | `0` |
| **Transitive Dev (`package-lock.json`)** | **`190`** | **`190`** | `0` | `0` | `0` |

### Direct Dependencies (`100%` Permissive)
- **Runtime (`22`)**: `@clerk/expo` (`MIT`), `@expo/metro-runtime` (`MIT`), `@expo/vector-icons` (`MIT`), `convex` (`Apache-2.0`), `expo` (`MIT`), `expo-auth-session` (`MIT`), `expo-camera` (`MIT`), `expo-constants` (`MIT`), `expo-linking` (`MIT`), `expo-notifications` (`MIT`), `expo-router` (`MIT`), `expo-secure-store` (`MIT`), `expo-sqlite` (`MIT`), `expo-status-bar` (`MIT`), `expo-web-browser` (`MIT`), `react` (`MIT`), `react-dom` (`MIT`), `react-native` (`MIT`), `react-native-maps` (`MIT`), `react-native-safe-area-context` (`MIT`), `react-native-screens` (`MIT`), `react-native-web` (`MIT`).
- **Dev (`7`)**: `@babel/core` (`MIT`), `@stryker-mutator/core` (`Apache-2.0`), `@types/react` (`MIT`), `dependency-cruiser` (`MIT`), `fast-check` (`MIT`), `typescript` (`Apache-2.0`), `yaml` (`ISC`).

---

## 2. Transitive Conditional Packages (`Amber — Warning`)

| Package(s) | Scope | Verified SPDX License | Count | Risk & Required Action |
| :--- | :---: | :--- | :-: | :--- |
| **`lightningcss`** + `11` platform binaries (`lightningcss-*`) | Runtime / Build | `MPL-2.0` | `12` | File-level weak copyleft. Permissible unmodified in build/CSS pipelines; include `MPL-2.0` notice if redistributing binaries. |
| **`caniuse-lite`** | Runtime / Build | `CC-BY-4.0` | `1` | Attribution required if bundled data is redistributed. Include in `THIRD_PARTY_NOTICES`. |
| **`node-forge`** | Runtime / CLI | `(BSD-3-Clause OR GPL-2.0)` | `1` | Dual-licensed. **Formal Election: `BSD-3-Clause`** (avoid `GPL-2.0`); document choice in `THIRD_PARTY_NOTICES`. |
| **`@expo-google-fonts/material-symbols`** | Runtime | `MIT AND Apache-2.0` | `1` | Compound permissive license; preserve both copyright & `NOTICE` files if distributed. |

---

## 3. External APIs, Map Providers, ML Weights & Hosted SaaS Terms

| Platform / API / Asset | Code Reference | License / Commercial Terms | Risk Level | Concrete Compliance Decision / Action |
| :--- | :--- | :--- | :---: | :--- |
| **Open-Meteo API** (`api.open-meteo.com`, `geocoding-api.open-meteo.com`) | `src/services/weatherApiService.ts` | Free tier is **non-commercial only** | **High Warning** | Before commercializing WalnutIQ, either purchase an **Open-Meteo commercial plan** or switch default strictly to **MET Norway (`CC-BY-4.0`)** with attribution & `User-Agent`. |
| **Ultralytics YOLO Weights** *(not yet bundled)* | `weights/manifest.json` (`ready: false`) | Default Ultralytics license is **`AGPL-3.0`** (triggers source disclosure over network/SaaS) unless commercial license purchased | **High Warning — BLOCKER (before `ready: true`)** | **Mandatory human sign-off before flipping `ready: true`**: (1) Purchase **Ultralytics Enterprise License**, OR (2) Comply with **AGPL-3.0** open-source disclosure, OR (3) Swap to an **`Apache-2.0`/`MIT`** detector architecture. |
| **MET Norway Weather API** | `src/services/weatherApiService.ts` | `CC-BY-4.0` (commercial-friendly with attribution + identifying `User-Agent`) | **Warning** | Preserve visible MET Norway attribution in UI / legal notice and maintain valid contact `User-Agent`. |
| **Free Map Tile Providers** (`Esri`, `OpenFreeMap`, `OSM`, `OpenTopoMap`) | `src/utils/mapTileProviders.ts` | Provider ToS / ODbL / Attribution | **Warning** | Show provider attribution on map views; keep offline caching bounded (`<= 18` tiles/field per `ADR-002`); verify Esri/OSM commercial tile rules at scale. |
| **IP-Geo Country Lookup** (`api.country.is`, `get.geojs.io`) | `src/services/privacyConsentService.ts` | Free public country-code endpoints (verify rate limits & commercial SLA) | **Warning** | Graceful offline fallback already implemented (`locale_fallback`). Monitor availability or self-host GeoLite2/IP-to-country DB at commercial scale. |
| **Clerk & Convex Hosted SaaS** | `.env.example`, `convex/` | Proprietary Commercial SaaS | **Warning** | Free tiers have MAU/bandwidth limits; confirm commercial subscription & signed DPAs (UK GDPR / KVKK) before launch. |

---

## 4. Pre-Release Compliance Checklist & Sign-Off

- [ ] Generate & bundle `THIRD_PARTY_NOTICES.txt` covering `Apache-2.0` (`NOTICE`), `MPL-2.0` (`lightningcss`), `CC-BY-4.0` (`caniuse-lite`, `MET Norway`), and `node-forge` **`BSD-3-Clause`** election.
- [ ] Resolve **Open-Meteo** commercial licensing (paid plan **or** switch default to `MET Norway`).
- [ ] Confirm **Ultralytics YOLO** commercial license or permissive alternative **before** setting `weights/manifest.json` `ready: true`.
- [ ] Verify Clerk / Convex commercial DPAs & map-provider attributions.

| Role | Name | Status | Date |
| :--- | :--- | :-: | :-: |
| Legal / IP Reviewer | `_______________` | `[ ] Approved` / `[ ] Pending` | `____-__-__` |
| Engineering Lead | `_______________` | `[ ] Approved` / `[ ] Pending` | `____-__-__` |
