# Data Protection Impact Assessment (DPIA) — `WalnutIQ` Mobile

> **Important Notice**: This document is an **engineering DPIA draft** grounded strictly in the observed `WalnutIQ` codebase (`2026-12-29`). It is **not formal legal advice** and **must be reviewed and approved by qualified legal counsel / a Data Protection Officer (DPO)** before commercial launch. Statutory citations are operational references only — verify applicable thresholds, dates, and registration requirements (e.g., UK ICO, Türkiye VERBİS under Law No. 6698) with counsel.

---

## 1. Processing Overview & Data Controller Context

- **Application**: `WalnutIQ: Tree Care & AI Count` (`com.walnutiq.analysis`, Android & iOS Expo Mobile App + Convex Cloud Backend)
- **Controller Contact**: Configured via `EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL` (fallback: `privacy@walnutiq.app`; personal emails intentionally omitted from repository)
- **Primary Purposes**: Offline-first orchard block mapping, seasonal tree-care scheduling, harvest batch recording/sync, B2B grower–wholesaler discovery/direct enquiries, hardware shop order recording, and assisted on-device yield calibration (`CALIBRATION` preview while `weights/manifest.json` has `ready: false`).
- **Automated Decision-Making**: None with legal or similarly significant effect. AI nut estimates are decision-support previews with human `< 75%` amber override controls (`ADR-002`).

---

## 2. Observed Personal & Operational Data Inventory

| Store / Table | Data Categories | Purpose & Lawful Basis *(Verify w/ Counsel)* | Retention / Deletion Control |
| :--- | :--- | :--- | :--- |
| **`users`** (`convex/schema.ts`) | `clerkId`, display name, email, E.164 phone/WhatsApp, `accountType`, experience level, notification prefs, `accountStatus` | Auth, account management, marketplace onboarding (`Contract Performance`) | Deleted on `deleteMyAccountData` / `deleteClerkAndConvexAccount` |
| **`orchardFields`** (`convex/schema.ts`) | Field name, variety, GPS `latitude`/`longitude`, `boundaryPins`, quadrants, optional evidence `_storage` photos | Field mapping & local weather calibration (`Contract` / `Consent`) | Single-grower lock (`ADR-001`); deleted + blobs purged on account deletion |
| **`harvestBatches`, `yoloScans`, `careLogs`, `tuyaSensorSnapshots`** | Lot weights, moisture %, nut counts, care notes, sensor readings | Offline-first orchard tracking & cloud backup (`Contract Performance`) | Hard-deleted on account deletion; local SQLite copies deleted **immediately after server `SYNCED` ACK** (`ADR-005`) |
| **`marketplaceListings` & `wholesalerProfiles`** | Public buyer/seller contact flags (opt-in), **`~4 km` snapped `approxLat`/`approxLng`**, 5-slot listing photos | B2B directory discovery (`Consent` / `Contract`) | Hard-deleted + photo blobs purged on account deletion |
| **`marketplaceThreads` & `marketplaceMessages`** | Two-party trade messages, optional `exact_gps_pin` (explicitly shared) | Direct producer–wholesaler enquiries (`Contract`) | Tombstoned (`[deleted-user]`), attachments deleted, `exact_gps_pin` scrubbed on deletion |
| **`marketplaceTrustFeedback`** | Trust ratings; `policy_removed` disputes store salted SHA-256 `anonymizedPhoneHash` + `expiresAtMs` (`90` days) | Fraud/ban-evasion prevention (`Legitimate Interest` — verify w/ counsel) | Normal rows hard-deleted; `policy_removed` scrubbed + 90-day TTL |
| **`shopOrders`** | Order ref, SKU items, total USD, customer name/email, shipping address | Hardware order inquiries (`Contract`; zero card storage) | Hard-deleted on account deletion |
| **Local SQLite (`walnutiq_cache.db`)** | Offline `offline_cache`, `walnutiq_meta`, `marketplace_drafts`, `offline_map_packs` (`<= 18` tiles/field) | Zero-signal rural operation (`ADR-001`, `ADR-002`, `ADR-005`) | Deleted **immediately after cloud `SYNCED` ACK**; unsynced rows retained with **5-day warning pop-up**; cleared on account deletion |
| **Device `SecureStore`** | Clerk session tokens + `walnutiq_privacy_consent_v1` (2-letter country code, flags, timestamp) | Session security & consent proof (`Strictly Necessary`) | Cleared on sign-out / storage reset |

---

## 3. IP-Origin Geo-Aware Consent (`TR` KVKK `6698` vs. `UK` GDPR / PECR)

Implemented in [consentPolicy.ts](../../src/domain/privacy/consentPolicy.ts), [privacyConsentService.ts](../../src/services/privacyConsentService.ts), [PrivacyConsentModal.tsx](../../src/components/PrivacyConsentModal.tsx), and [legal.tsx](../../app/legal.tsx):
- **Country Resolution**: Queries HTTPS zero-key country-code endpoints (`api.country.is`, fallback `get.geojs.io`, `4000 ms` timeout) and extracts **only** the 2-letter ISO country code (`^[A-Z]{2}$`). **Raw IP addresses are never stored.** Offline orchard launches fall back to device locale (`Intl.DateTimeFormat`).
- **Jurisdiction Mapping**:
  - `TR` → **`TR_KVKK`** (Türkiye **6698 sayılı KVKK** Aydınlatma Metni, Açık Rıza toggles, Madde 11 hakları, KVK Kurumu notice).
  - `GB` / default → **`UK_GDPR`** (**UK GDPR & PECR** controls, Art. 15–20 rights, ICO notice).
- **Privacy Defaults**: `strictlyNecessary` locked `true`; `analyticsTelemetry` and `orchardLocationCalibration` **default `false`** (explicit opt-in). Equal-prominence `48 dp` buttons (`Reject Optional`, `Save Choices`, `Accept All`) with 1-tap `TR`/`UK` override and withdrawal anytime via `/legal?tab=cookies`.

---

## 4. `LINDDUN-lite` Privacy Threat Assessment (7 Categories)

| Privacy Category | Observed Risk in `WalnutIQ` | Control Implemented (`file:line` / ADR) | Residual Risk & Caveat |
| :--- | :--- | :--- | :--- |
| **Linkability** | Cross-account linkage via shared orchard IDs or IP lookup | Single-grower `by_local_field_id` lock (`ADR-001`); IP-geo discards raw IP; no third-party ad/GA SDK | **Low** — Verify Clerk/Convex sub-processor telemetry settings |
| **Identifiability** | Exact orchard GPS exposure or EXIF GPS embedded in uploaded photos | `snapApproxCoords` snaps public listings to `~4 km` grid (`convex/lib/auth.ts`); `exact_gps_pin` scrubbed on deletion; client-side JPEG `APP1` (EXIF/GPS/XMP), `APP13` (IPTC), and `COM` stripping (`src/domain/privacy/exifStripper.ts` + `src/services/photoUploadSanitizer.ts`) runs before Convex Storage uploads | **Low–Medium** — *Client-side stripping implemented for JPEG uploads (`tests/exifStripper.test.ts`).* Server-side re-verification and linkage-key deletion remain required before any external ML dataset transfer (`DPA 2018 s. 171` legal check). |
| **Non-repudiation** *(Privacy)* | Retained dispute records or historical trade messages | Normal trust feedback hard-deleted; `policy_removed` disputes scrub PII & keep `anonymizedPhoneHash` for `90` days only | **Low** — *Caveat*: salted phone hash is **pseudonymized**, not irreversibly anonymous without key destruction; confirm 90-day lawful basis with counsel |
| **Detectability** | Account/phone enumeration via duplicate-phone registration error | Authenticated checks gate `completeMarketplaceOnboarding`; `orderRef` uses `crypto.randomUUID()` | **Low** — Review phone-uniqueness error wording with counsel if enumeration risk increases |
| **Disclosure of Information** | Third-party API leakage (`Open-Meteo`, `MET Norway`, `api.country.is`, `get.geojs.io`, Clerk, Convex) | Zero-PII log spy (`tests/sqliteWal.integration.test.ts`); `~4 km` snapping; contact redaction until wholesaler profile complete; weather/geo receive approx coords or no PII | **Medium** — Confirm DPAs & transfer safeguards (UK IDTA / SCCs / KVKK m.9 cross-border transfer rules) with Clerk, Convex, and weather API vendors |
| **Unawareness** | Users unsure what optional telemetry or location calibration runs | First-launch geo-aware `PrivacyConsentModal` (`TR_KVKK` / `UK_GDPR`), `/legal` screen, honest `CALIBRATION` CV badge | **Low** — Re-verify wording after counsel review |
| **Non-compliance** | Cross-border transfers, purpose-creep into ML training, non-commercial weather API, or missing filings | Lawful bases are mapped **per processing purpose** (`Contract`, `Consent`, `Legitimate Interests` — **not** blanket Consent across all features); 14-day local purge (`ADR-001`); Art. 17 / KVKK m.7 erasure (`convex/users.ts`) | **Medium** — Pending human legal/DPO review: verify UK GDPR purpose-compatibility rules for any secondary ML/analytics use (e.g., verify UK GDPR **Article 8A** / Article 6(1) further-processing rules & effective dates with counsel), KVKK m.9 cross-border transfers, and Open-Meteo commercial terms. |

---

## 5. Human Legal / DPO Sign-Off *(Do Not Pre-Check by AI)*

| Role | Name / Counsel | Decision | Date | Notes |
| :--- | :--- | :-: | :-: | :--- |
| DPO / Legal Counsel | `_______________` | `[ ] Approved` / `[ ] Revise` | `____-__-__` | Review UK IDTA, KVKK m.9 & 90-day dispute hash basis |
| Product Owner | `_______________` | `[ ] Approved` / `[ ] Revise` | `____-__-__` | Confirm commercial weather & ML weight licensing |
