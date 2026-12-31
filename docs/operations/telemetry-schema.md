# Zero-PII Telemetry, Redaction & Log Schema (`WalnutIQ`, Stage 11)

> **Privacy Anchor:** Aligned with [docs/security/dpia-walnutiq.md](../security/dpia-walnutiq.md), [src/domain/privacy/consentPolicy.ts](../../src/domain/privacy/consentPolicy.ts), [src/domain/privacy/exifStripper.ts](../../src/domain/privacy/exifStripper.ts), and `tests/sqliteWal.integration.test.ts` (zero-PII log spy).  
> **Legal Caveat:** Statutory retention, transfer, and de-identification checks (e.g., UK GDPR / `DPA 2018 s. 171`, Türkiye KVKK Law No. 6698) are engineering guardrails only — **verify with qualified legal counsel / DPO prior to public GA**.

---

## 1. Consent & Collection Modes

Implemented in [consentPolicy.ts](../../src/domain/privacy/consentPolicy.ts), [privacyConsentService.ts](../../src/services/privacyConsentService.ts), and [PrivacyConsentModal.tsx](../../src/components/PrivacyConsentModal.tsx):

| Mode | Jurisdiction / Trigger | `strictlyNecessary` | `analyticsTelemetry` | `orchardLocationCalibration` | Client Storage | Third-Party Ad / GA SDKs |
| :--- | :--- | :---: | :---: | :---: | :--- | :---: |
| **`default` (Pre-Consent / Reject Optional)** | `TR` (`TR_KVKK`) or `GB`/default (`UK_GDPR`) | `true` *(locked)* | **`false`** | **`false`** | `SecureStore` (`walnutiq_privacy_consent_v1`: 2-letter ISO country code, flags, timestamp) | **None** |
| **`opt-in` (Optional Accepted)** | Explicit equal-prominence toggle (`Accept All` / `Save Choices`) | `true` | `true` *(zero-PII aggregates only)* | `true` *(non-raw calibration only)* | Same `SecureStore` key | **None** *(no third-party ad/GA SDK in `package.json`)* |

- **IP-Geo Country Check:** Extracts **only** the 2-letter ISO country code (`^[A-Z]{2}$`) from `api.country.is` / `get.geojs.io` (`4000 ms` timeout) with offline `locale_fallback`. **Raw IP addresses are never persisted.**

---

## 2. Client Outbox & Non-PII Diagnostic Metrics Schema

Allowed diagnostic fields aligned with `src/services/offlineSyncService.ts` (`StaleUnsyncedWarningState`), `src/services/sqliteCache.ts` (`offline_cache`), and `app/contact.tsx` optional diagnostics:

| Field | Type / Enum | Description | PII? |
| :--- | :--- | :--- | :---: |
| `eventName` | Enum allowlist *(Section 3)* | Fixed operational event identifier | No |
| `appVersion` | String (e.g. `"1.0.0"`) | From `app.json` (`expo.version`) | No |
| `launchRing` | `"phase1" \| "full"` | Active `EXPO_PUBLIC_LAUNCH_RING` value | No |
| `recordType` | `"YOLO_SCAN" \| "CARE_LOG" \| "TUYA_SENSOR_SNAPSHOT" \| "HARVEST_BATCH"` | Queue entry category (`offline_cache`) | No |
| `syncStatus` | `"PENDING_UPLOAD" \| "IN_FLIGHT" \| "SYNCED" \| "NEEDS_REVIEW"` | Outbox state machine status (`ADR-001`/`ADR-005`) | No |
| `connectionQuality` | `"wifi" \| "5g" \| "4g" \| "3g" \| "2g" \| "offline" \| "unknown"` | From `mapNetInfoStateToConnectionQuality()` | No |
| `retryCount` | Non-negative integer | Sync retry count (bounded; no payload content) | No |
| `staleCount` | Non-negative integer | Count of unsynced rows `>= 5` days old (`UNSYNCED_WARNING_DAYS`) | No |
| `oldestAgeDays` | Non-negative integer | Age in whole days of oldest unsynced local row | No |
| `errorCode` | Fixed enum (`OWNERSHIP_REJECTED`, `AUTH_EXPIRED`, `NOT_AUTHENTICATED`, `SQLITE_FULL`, `KILL_SWITCH`) | Redacted machine-readable failure code | No |
| `isCalibrationPreview` | Boolean | `true` while `weights/manifest.json` has `ready: false` | No |
| `tsDayUtc` | `YYYY-MM-DD` | Coarse UTC day bucket (avoid unnecessary sub-second correlation) | No |

---

## 3. Allowed Operational Event Allowlist & Kill Switch

- **Allowed `eventName` values (zero-PII operational telemetry):**
  - `offline_record_queued`, `sync_attempt_started`, `sync_record_acked`, `sync_record_failed`, `sync_kill_switch_blocked`, `stale_5day_warning_shown`, `csv_export_blocked_unsynced`, `csv_export_completed`, `cv_manual_override_used`, `auth_fallback_offline`
- **External Analytics Sink Status:** `Not Wired` — zero external telemetry vendor SDK is installed in `package.json`; counts remain local/server-aggregate until commercial observability tooling is approved in Chapter 15.
- **Sync Kill-Switch Env Var Names Only *(never values)*:** `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED`, `FEATURE_CLOUD_SYNC_ENABLED`.

---

## 4. Server & Backend Log Hygiene (`convex/`)

- **Structured Non-PII Codes:** Convex mutations return explicit machine-readable states (`OWNERSHIP_REJECTED`, `SYNCED`, `NEEDS_REVIEW`, `AUTH_EXPIRED`, `NOT_AUTHENTICATED`) without echoing raw request bodies, phone numbers, or stack traces to end users.
- **Client Error Sanitization:** `normalizeAuthErrorMessage()` ([src/domain/auth/authValidation.ts](../../src/domain/auth/authValidation.ts)) strips `[CONVEX ...]`, `[Request ID: ...]`, `Server Error`, `Uncaught Error:`, stack traces, and raw `username` references before displaying messages in UI.
- **Automated Regression Lock:** `tests/sqliteWal.integration.test.ts` includes a **zero-PII log spy** verifying offline sync helpers emit zero grower identifiers, phones, or raw payloads.

---

## 5. EXIF/GPS & Grower Identity Redaction Rules (`DPA 2018 s. 171` Risk)

1. **Client-Side JPEG Stripping (Implemented):** `src/domain/privacy/exifStripper.ts` + `src/services/photoUploadSanitizer.ts` strip `APP1` (EXIF/GPS/XMP), `APP13` (IPTC), and `COM` comment markers before Convex Storage upload (`tests/exifStripper.test.ts`).
2. **Public Listing Coordinate Snapping (Implemented):** `snapApproxCoords` snaps public marketplace coordinates to a `~4 km` grid (`convex/lib/auth.ts`); `exact_gps_pin` in threads is scrubbed on account deletion (`convex/users.ts` `deleteMyAccountData`).
3. **Mandatory External ML Transfer Gate *(Open Pre-GA Requirement)*:** Replacing a grower's name with `clerkId` / UUID is **pseudonymization**, not anonymization (`DPA 2018 s. 171` re-identification risk). **Before transferring any field photo into Colab / external ML training storage**, require verified **server-side EXIF/GPS re-stripping + linkage-key deletion**.
4. **Dispute Hash Caveat:** `marketplaceTrustFeedback` rows marked `policy_removed` retain a salted SHA-256 `anonymizedPhoneHash` for `90` days (`expiresAtMs`); treat as pseudonymized data pending counsel confirmation.

---

## 6. Strictly Prohibited Fields (Logs, Diagnostics & Telemetry)

**Never** log, attach to diagnostics, or emit to any telemetry store:
- Raw IP addresses or full HTTP `User-Agent` strings
- Grower display names, email addresses, E.164 phone numbers, WhatsApp numbers, or `phone_<digits>` Clerk usernames
- Exact orchard GPS coordinates (`latitude`, `longitude`, `boundaryPins`, `exact_gps_pin`)
- Raw JPEG/image bytes or unstripped EXIF/XMP/IPTC metadata
- Marketplace message bodies, care-log free-text notes, shipping addresses, or password-reset notes
- Auth JWTs, session tokens, recovery codes, `CLERK_SECRET_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, or any `.env*` value
