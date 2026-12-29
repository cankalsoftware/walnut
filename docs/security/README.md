# Security Architecture, DPIA, Threat Model & License Register (`WalnutIQ` Mobile)

> **Scope**: **WalnutIQ Mobile App** (`app/`, `src/`, `convex/`, `backend/domain/`, `weights/`).  
> **Last Verified**: `2026-12-29`  
> **Local Snapshot**: Dated OWASP audit output lives locally (gitignored) under `docs/security-results/latest-results.md`.  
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
| **Integrity** | `Pass` | Single-grower `OWNERSHIP_REJECTED` lock (`ADR-001`); server-computed `shopOrders` SKU pricing; DRY `src/domain/contracts/moisture.ts`; `crypto.randomUUID()` `orderRef`; client JPEG EXIF/GPS stripping (`src/domain/privacy/exifStripper.ts`); `tests/contractsValidation.test.ts` + `scripts/.dependency-cruiser.mjs` (`0` violations) | Add server-side re-verification before any external ML dataset transfer |
| **Availability** | `Pass` *(w/ device run pending)* | Real `@react-native-community/netinfo` gate (`ADR-004`, fail-closed `'unknown'`), `7500 ms` `AbortController` timeouts (`offlineMapCacheService.ts`, `weatherApiService.ts`), `10000 ms` timeout (`convex/users.ts`), `4000 ms` IP-geo fallback (`privacyConsentService.ts`), `<= 18` tile cap, `syncOfflineBatch` removed | Verify live cellular handoff on physical Android device (`CH-02`) |
| **Pre-Code Gate (ADRs & Contracts)** | `Pass` | `ADR-001`–`004`, `openapi.yaml` (external ref), `asyncapi.yaml`, `walnut-ml-datasets.odcs.yaml` validated via `npm test` | Keep external ML Studio repo contract synced |

---

## 3. DFD Drift Status (`12-dfd-level-0-and-1.mmd`)

Synced on `2026-12-29` (`ADR-004`): removed relocated `E_WEB`, `B1_WORKER`, `P_REDACT`, and `P_CHK` nodes; modeled external ML Studio handing read-only `weights/manifest.json`; added `walnutiq_cache.db` (`walnutiq_meta`), `SecureStore` (`walnutiq_privacy_consent_v1`), `privacyConsentService.ts` (`TR_KVKK`/`UK_GDPR`), `exifStripper.ts`, `@react-native-community/netinfo` gate, and `launchRing.ts` (`EXPO_PUBLIC_LAUNCH_RING=phase1`).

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
| **V5** | File Handling | `Partial` | Upload URLs gated by `requireSignedIn` / onboarding; client JPEG EXIF/GPS/IPTC/COM stripped (`exifStripper.ts`) prior to upload; server-side re-check pending |
| **V6** | Authentication | `Pass` | Clerk JWT required; strict `identity.emailVerified === true`; no client `args.email` elevation |
| **V7** | Session Management | `Pass` | Clerk tokens in hardware-backed `SecureStore`; `AUTH_EXPIRED` pauses offline sync cleanly |
| **V8** | Authorization | `Pass` | `by_local_field_id` single-grower lock (`ADR-001`), `requireSignedIn` banned checks, `requireAdmin` |
| **V9** | Self-Contained Tokens | `Pass` | Clerk JWT issuer strictly env-driven (`convex/auth.config.ts`) |
| **V10** | OAuth and OIDC | `Pass` | Delegated to `@clerk/expo` + `expo-web-browser` / `expo-auth-session` |
| **V11** | Cryptography | `Pass` | SHA-256 via Web Crypto (`convex/lib/auth.ts`); `crypto.randomUUID()` for `orderRef` |
| **V12** | Secure Communication | `Pass` | All API, weather, IP-geo, Clerk, and Convex traffic uses HTTPS / WSS |
| **V13** | Configuration | `Pass` | Fail-closed `CLERK_JWT_ISSUER_DOMAIN` & `ADMIN_EMAILS`; zero tracked `.env*` secrets |
| **V14** | Data Protection | `Partial` | IP-geo KVKK/UK-GDPR consent, zero raw IP persistence, client JPEG EXIF/GPS stripping, 14-day purge, Art. 17 deletion; DPO legal review pending |
| **V15** | Secure Coding and Architecture | `Pass` | `npm run arch:check` (`0` violations), `npm run test:all` (`39/39` `5/5`, `4/4` Python), CI workflow |
| **V16** | Security Logging and Error Handling | `Partial` | Zero-PII log spy passing; immutable `securityAuditLogs` table for admin actions not yet added |
| **V17** | WebRTC | `N/A` | No WebRTC peer-to-peer media or data channels in repository |
