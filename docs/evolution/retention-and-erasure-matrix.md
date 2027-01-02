# Retention, EXIF/GPS Stripping & Erasure Matrix (`WalnutIQ`, Stage 12)

> **Engineering Inventory Only — Not Legal Advice:** Grounded strictly in `convex/schema.ts`, `convex/users.ts`, `src/services/sqliteCache.ts`, `src/domain/privacy/exifStripper.ts`, and [../security/dpia-walnutiq.md](../security/dpia-walnutiq.md).  
> **Mandatory Legal Verification Flag:** **All** statutory retention periods, lawful bases, cross-border transfer safeguards, backup-purge obligations, and complaint/erasure response deadlines under **TR KVKK**, **UK GDPR**, **DUAA**, and **DPA 2018 s. 171** **must be verified by qualified human legal counsel / DPO / ICO guidance** prior to commercial launch. Zero statutory fine ceilings or commencement dates are asserted from memory here.

---

## 1. System-by-System Retention & Erasure Matrix

| Data Store / Table | Data Categories | Operational Retention Rule | Account / Grower Erasure Behavior (`convex/users.ts`) | Legal / DPO Verification Flag |
| :--- | :--- | :--- | :--- | :--- |
| **`users`** (`convex/schema.ts`) | `clerkId`, display name, email, E.164 phone/WhatsApp, role, prefs, status | Active account lifetime | Hard-deleted by `deleteMyAccountData` + Clerk user deleted by `deleteClerkAndConvexAccount` | Verify statutory retention exceptions w/ counsel (`UK GDPR` / `TR KVKK`) |
| **`orchardFields` + `_storage` blobs** | Field name, variety, GPS `latitude`/`longitude`, `boundaryPins`, photos | Active account lifetime | Records hard-deleted & linked `_storage` photo blobs purged | Verify EXIF/GPS strip on stored photos (see Section 2) |
| **`harvestBatches`, `yoloScans`, `careLogs`, `tuyaSensorSnapshots`** | Lot weights, moisture %, nut counts, care notes, sensor snapshots | Active account lifetime *(cloud)* | Hard-deleted on `deleteMyAccountData` | Confirm agricultural/tax record guidance w/ counsel |
| **`marketplaceListings` + `_storage` blobs** | Listing details, **`~4 km` snapped `approxLat`/`approxLng`**, photos | Active listing / account lifetime | Records hard-deleted & photo blobs purged | Verify `~4 km` snap sufficiency against re-identification |
| **`wholesalerProfiles`, `wholesalerBuyRequests`** | Buyer profile & buy requests | Active account lifetime | Hard-deleted on `deleteMyAccountData` | Verify B2B dispute retention needs w/ counsel |
| **`marketplaceThreads` / `marketplaceMessages`** | Two-party trade messages, optional `exact_gps_pin` | Active thread / counterparty continuity | **Tombstoned** (`[deleted-user]`), attachments deleted, `exact_gps_pin` replaced with `'[Location removed with deleted account]'` & `structuredPayload: undefined` | Confirm counterparty notice & tombstoning basis w/ counsel |
| **`marketplaceTrustFeedback`** | Trust ratings; `policy_removed` dispute rows | Normal: active account. `policy_removed`: **`90`-day TTL** (`expiresAtMs`) | Normal rows hard-deleted; `policy_removed` scrubs PII & stores salted **`anonymizedPhoneHash`** | **Pseudonymized — NOT irreversibly anonymous** (see Section 2); verify 90-day basis w/ counsel |
| **`shopOrders`** | Order ref, SKU items, total USD, customer name/email, shipping address *(zero card data)* | Active account / inquiry lifetime | Hard-deleted on `deleteMyAccountData` | Verify commercial invoice/tax retention requirements w/ counsel (`UK GDPR` / `TR KVKK`) |
| **`passwordResetRequests`** | Mobile phone, optional note, admin queue status | Admin triage lifetime | Deleted by `by_phone_created` index on `deleteMyAccountData` | Confirm automated TTL cleanup need for unresolved spam rows |
| **Local SQLite (`offline_cache`, `walnutiq_meta`, `marketplace_drafts`, `offline_map_packs`)** | Queued offline records, map packs (`<= 18` tiles/field), drafts | `offline_cache`: **deleted immediately after server `SYNCED` ACK** (`ADR-005`); unsynced rows retained with **5-day warning** | Cleared locally on account deletion / device storage reset | Unsynced device-only data is lost if device fails/uninstalls |
| **Device `SecureStore`** | Clerk session tokens + `walnutiq_privacy_consent_v1` (2-letter ISO code, flags, timestamp) | Session / consent lifetime | Cleared on sign-out / storage reset | Verify consent proof retention w/ counsel |
| **Convex Backups / Snapshots (`npx convex export`)** | Point-in-time database snapshots | Pending formal backup retention schedule (`[ESTIMATE / ASSUMPTION — NOT SIMULATED]`) | Deleted data ages out as snapshots rotate; **manual restore must replay erasure requests** before returning to live service | Verify backup-erasure & replay policy under `UK GDPR` / `DUAA` / `TR KVKK` w/ counsel |

---

## 2. EXIF/GPS Stripping & Reversible-Linkage-Key Check (`DPA 2018 s. 171` Risk)

> **Critical Rule — Never Claim "Anonymised" Prematurely:** Under UK data-protection guidance (`DPA 2018 s. 171` re-identification risk — verify exact scope with qualified legal/ICO counsel), replacing a grower's name with `clerkId`, UUID, or a salted hash is **pseudonymization**, **NOT** irreversible anonymization, whenever EXIF/GPS metadata, unique orchard backgrounds, or a reversible linkage key remains accessible.

| Check Item | Implemented Today? | Verified Evidence | Required Before Calling Dataset "Anonymised" |
| :--- | :---: | :--- | :--- |
| **Client JPEG `APP1` (EXIF/GPS/XMP), `APP13` (IPTC), `COM` strip** | **Yes** *(JPEG uploads)* | [../../src/domain/privacy/exifStripper.ts](../../src/domain/privacy/exifStripper.ts), [../../src/services/photoUploadSanitizer.ts](../../src/services/photoUploadSanitizer.ts), `tests/exifStripper.test.ts` | Extend/verify server-side re-strip (handles non-JPEG formats & malformed uploads) |
| **Server-side EXIF/GPS re-verification on Convex / ML Studio ingest** | **`No — Open Pre-GA Gate`** | Flagged in [../security/dpia-walnutiq.md](../security/dpia-walnutiq.md) | Mandatory automated gate before external Colab / ML transfer |
| **Linkage-key deletion (no mapping table back to `clerkId` / `orchardFieldId`)** | **`No — Open Pre-GA Gate`** | Not yet enforced in ML export pipeline | Require verified separation & deletion of linkage keys prior to external dataset sharing |
| **`policy_removed` `anonymizedPhoneHash` salt destruction** | **`No — Pseudonymized`** | `convex/users.ts` retains salted hash for `90` days (`expiresAtMs`) | Treat as personal/pseudonymized data until TTL expiry & salt rotation/deletion verified |

---

## 3. End-to-End Account / Grower Erasure Workflow
1. **Self-Service In-App:** `app/auth.tsx` → **Delete Account** cross-platform confirmation modal → invokes `deleteClerkAndConvexAccount` / `deleteMyAccountData` (`convex/users.ts`).
2. **Assisted / Manual Request:** Grower contacts `EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL` via `app/legal.tsx` or `app/contact.tsx`. Verify identity without collecting excessive extra PII.
3. **Post-Deletion Verification Check:** Confirm `users`, `orchardFields` + `_storage` blobs, `harvestBatches`, `shopOrders`, `passwordResetRequests`, and Clerk user record are purged, `marketplaceMessages` (`exact_gps_pin`) are scrubbed/tombstoned, and record the completion ticket reference (zero PII) outside Git.
4. **Backup Rotation Note:** Document snapshot generation date so any future restore reapplies completed erasure tickets before going live.
5. **Legal Response Deadlines:** Verify applicable acknowledgement and completion deadlines under **UK GDPR / DUAA / ICO** and **TR KVKK** with qualified legal counsel before publishing hard timelines.
