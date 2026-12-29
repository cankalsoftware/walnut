# Security Architecture, DPIA, Threat Model & License Register (`WalnutIQ` Mobile)

> **Scope**: **WalnutIQ Mobile App** (`app/`, `src/`, `convex/`, `backend/domain/`, `weights/`).  
> **Last Verified**: `2026-12-29`  
> **Local Snapshot**: Dated OWASP audit output lives locally (gitignored) under `security-results/latest-results.md`.  
> **Book Alignment Note**: Uses the `owasp-security` skill convention [walnutiq-threat-dragon.json](./walnutiq-threat-dragon.json) (update the book if it referenced `threat-model.json`).

---

## 1. Document Index

| Artefact | Purpose | Standards / Skill Owner | Status |
| :--- | :--- | :--- | :--- |
| [dpia-walnutiq.md](./dpia-walnutiq.md) | Engineering **DPIA draft** covering UK GDPR / PECR, Turkey **KVKK (6698)** IP-geo consent, `LINDDUN-lite` 7-category privacy risks, retention, erasure & EXIF caveats | UK GDPR / KVKK, `LINDDUN-lite` (`owasp-security`) | Draft — Legal/DPO Review Pending |
| [licence-ip-register.md](./licence-ip-register.md) | Direct (`29`) & transitive (`1,018`) SPDX license inventory, `BSD-3-Clause` election on `node-forge`, external API & future YOLO weight terms | `owasp-security` `Section 2D` | Active — Commercial API Decisions Pending |
| [walnutiq-threat-dragon.json](./walnutiq-threat-dragon.json) | Machine-validatable **OWASP Threat Dragon `v2.2.0`** DFD + STRIDE threat model grounded in [12-dfd-level-0-and-1.mmd](../architecture/diagrams/12-dfd-level-0-and-1.mmd) | OWASP Threat Dragon `v2.2.0` (`owasp-security`) | Active Baseline |

---

## 2. CIA Triad & Secure-by-Design Scorecard

| Pillar | Status | Observed Architecture / Code Evidence | Next Action |
| :--- | :---: | :--- | :--- |
| **Confidentiality** | `Pass` *(w/ env gate)* | Env-driven `ADMIN_EMAILS` + strict `identity.emailVerified === true` (`convex/lib/auth.ts`); fail-closed Clerk issuer (`convex/auth.config.ts`); `~4 km` `snapApproxCoords`; `SecureStore` tokens; zero raw IP storage in IP-geo consent (`src/services/privacyConsentService.ts`); zero-PII error/log spy passing | Set `CLERK_JWT_ISSUER_DOMAIN` & `ADMIN_EMAILS` in Convex Dashboard before prod deploy |
| **Integrity** | `Pass` | Single-grower `OWNERSHIP_REJECTED` lock (`ADR-001`); server-computed `shopOrders` SKU pricing; DRY `src/domain/contracts/moisture.ts`; `crypto.randomUUID()` `orderRef`; `tests/contractsValidation.test.ts` + `scripts/.dependency-cruiser.mjs` (`0` violations) | Strip EXIF GPS metadata server-side on uploaded listing/quadrant photos |
| **Availability** | `Partial` | `7500 ms` `AbortController` timeouts (`offlineMapCacheService.ts`, `weatherApiService.ts`), `10000 ms` timeout (`convex/users.ts`), `4000 ms` IP-geo fallback (`privacyConsentService.ts`), `<= 18` tile cap, batch/length caps (`convex/sync.ts`, `convex/shop.ts`, `convex/orchardFields.ts`) | Replace native `'4g'` fallback with `@react-native-community/netinfo` (`BLK-01`) |
| **Pre-Code Gate (ADRs & Contracts)** | `Pass` | `ADR-001`–`003`, `openapi.yaml`, `asyncapi.yaml`, `walnut-ml-datasets.odcs.yaml` validated via `npm test` (`39/39`) | Refresh `12-dfd-level-0-and-1.mmd` for mobile-only split |

---

## 3. DFD Drift Note (`12-dfd-level-0-and-1.mmd`)

Our Stage 4 DFD [12-dfd-level-0-and-1.mmd](../architecture/diagrams/12-dfd-level-0-and-1.mmd) captures Trust Boundaries `0–3`. Two observed deltas exist between the diagram and the live mobile repo:
1. **`ML_GATE` (`B1_WORKER`, `P_REDACT`, `P_CHK`)**: The FastAPI ML worker and YOLO training scripts were separated out of this repo; only `weights/manifest.json` and `backend/domain/contracts.py` remain here.
2. **New Mobile Privacy & Persistence Nodes**: Added `walnutiq_cache.db` (SQLite WAL v4 with `walnutiq_meta`, renamed from reserved `sqlite_meta`), `SecureStore` (`walnutiq_privacy_consent_v1`), timeout-bounded weather/tile fetches, and the IP-origin KVKK/UK-GDPR consent service (`src/services/privacyConsentService.ts`).

---

## 4. Defence-in-Depth & OWASP ASVS v5.0.0 Summary

**Target Assurance Level**: **Level 2 (`L2` — `253` cumulative requirements)** — handles personal grower identities, approximate/exact orchard locations, B2B trade threads, and hardware order records.

| Verification Layer | Status | Evidence |
| :--- | :---: | :--- |
| **SAST** (Semgrep OSS) | `Not Run` | Not installed locally; TypeScript `strict` + `dependency-cruiser` + Python AST check pass |
| **DAST** (OWASP ZAP) | **Completed** *(local baseline)* | Local Expo Web Metro `dev=true` (`:8081`): **`PASS: 57`**, **`FAIL-NEW: 0`**, **`WARN-NEW: 11`** (all dev-server/header artifacts; intentionally left unchanged for learner analysis) |
| **SCA** (CVEs & Licenses) | **Completed** | Safe `npm audit fix` reduced prod `13` -> **`7`** (`0` critical, waived Expo SDK 57 upstream pins); license register in [licence-ip-register.md](./licence-ip-register.md) |
| **OWASP Top 10:2025** | **Hardened** | `OWASP-01`–`05`, `07`–`09` fixed `2026-12-29`; `OWASP-06` waived in Gate 5 |
| **OWASP `pytm`** | `Not Run` | Optional companion; Visual Threat Dragon JSON is committed at [walnutiq-threat-dragon.json](./walnutiq-threat-dragon.json) |

### ASVS v5.0.0 17-Chapter Applicability Overview *(Chapters Only — Exact `X.Y.Z` IDs Not Claimed)*

| Chapter | Topic | Status | Evidence / Gap |
| :---: | :--- | :---: | :--- |
| **V1** | Encoding and Sanitization | `Pass` | `Linking.openURL` `tel:` & GPS sanitization (`marketplace.tsx`); zero `eval`/`dangerouslySetInnerHTML` |
| **V2** | Validation and Business Logic | `Pass` | DRY `moisture.ts`, Convex validators, item/string/pin/quadrant bounds, server-priced `shopOrders` |
| **V3** | Web Frontend Security | `N/A` | Native Expo mobile app (web portal lives in a separate repo) |
| **V4** | API and Web Service | `Pass` | Convex typed queries/mutations, `MAX_LEGACY_BATCH_ITEMS = 20`, timeout-bounded outbound `fetch` |
| **V5** | File Handling | `Partial` | Upload URLs gated by `requireSignedIn` / onboarding; EXIF GPS stripping not yet enforced server-side |
| **V6** | Authentication | `Pass` | Clerk JWT required; strict `identity.emailVerified === true`; no client `args.email` elevation |
| **V7** | Session Management | `Pass` | Clerk tokens in hardware-backed `SecureStore`; `AUTH_EXPIRED` pauses offline sync cleanly |
| **V8** | Authorization | `Pass` | `by_local_field_id` single-grower lock (`ADR-001`), `requireSignedIn` banned checks, `requireAdmin` |
| **V9** | Self-Contained Tokens | `Pass` | Clerk JWT issuer strictly env-driven (`convex/auth.config.ts`) |
| **V10** | OAuth and OIDC | `Pass` | Delegated to `@clerk/expo` + `expo-web-browser` / `expo-auth-session` |
| **V11** | Cryptography | `Pass` | SHA-256 via Web Crypto (`convex/lib/auth.ts`); `crypto.randomUUID()` for `orderRef` |
| **V12** | Secure Communication | `Pass` | All API, weather, IP-geo, Clerk, and Convex traffic uses HTTPS / WSS |
| **V13** | Configuration | `Pass` | Fail-closed `CLERK_JWT_ISSUER_DOMAIN` & `ADMIN_EMAILS`; zero tracked `.env*` secrets |
| **V14** | Data Protection | `Partial` | IP-geo KVKK/UK-GDPR consent, zero raw IP persistence, 14-day purge, Art. 17 deletion; EXIF check pending |
| **V15** | Secure Coding and Architecture | `Pass` | `npm run arch:check` (`0` violations), `npm run test:all` (`39/39` `5/5`, `4/4` Python), CI workflow |
| **V16** | Security Logging and Error Handling | `Partial` | Zero-PII log spy passing; immutable `securityAuditLogs` table for admin actions not yet added |
| **V17** | WebRTC | `N/A` | No WebRTC peer-to-peer media or data channels in repository |
