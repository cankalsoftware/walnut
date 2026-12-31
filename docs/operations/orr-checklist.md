# Stage 11 Operational Readiness Review (ORR / PRR) — `WalnutIQ`

> *Modelled on the Google SRE Production Readiness Review (PRR).*  
> **Companion Stage 10 ORR (10-Domain Baseline):** Cross-link [docs/transition/orr-checklist.md](../transition/orr-checklist.md) *(not duplicated verbatim)*.  
> **Scope:** `CLOSED_TESTING_ONLY` (`v1.0.0` / `app.json` `android.versionCode: 1`) | **Review Date:** `2026-12-31` | **Next Gate:** Chapter 15 (**HITL Gate 5 — Autonomy, Cost & Decommissioning**).

---

## 1. Stage 11 Live Operations PRR / ORR Checklist

| # | Readiness Domain | Verification Requirement & Grounded Repo Anchor | Current Evidence | Status | Owner |
| :-: | :--- | :--- | :--- | :---: | :--- |
| **1** | **Vercel Pro ToS & AI-Training Opt-Out** | Confirm companion web portal (`walnutIQ-Web-app` repo, separate from this mobile repo) runs on an eligible commercial Vercel Pro plan with AI-training / telemetry opt-out reviewed | Not hosted in this mobile repo; documented as external check in [v0.9.0-rc1.md](../deployment/release-summaries/v0.9.0-rc1.md) & [rollback-drill-log.md](../deployment/rollback-drill-log.md) | `Pending Execution` *(External Repo)* | Product Owner / Eng Lead |
| **2** | **Convex Backups & Restore** | Automated/manual snapshot export (`npx convex export`) & restore rehearsal verified prior to schema/deploy changes; cloud-only `EP-05` CSV export verified | Cloud-only CSV export unit verified (`tests/launchRingAndCsv.test.ts`); live snapshot restore drill `Pending` ([runbooks/05-backup-and-restore.md](../transition/runbooks/05-backup-and-restore.md)) | `Partial` | Engineering Maintainer |
| **3** | **Clerk Auth & MFA** | `CLERK_JWT_ISSUER_DOMAIN` fail-closed in [convex/auth.config.ts](../../convex/auth.config.ts); `ADMIN_EMAILS` requires `identity.emailVerified === true` (`convex/lib/auth.ts`); Clerk Dashboard MFA enforced on admin/operator accounts & password minimum aligned to `8` chars (`MIN_AUTH_PASSWORD_LENGTH`) | Code hardening & `tests/authValidation.test.ts` pass locally; Clerk Dashboard MFA & 8-char policy check `Pending Execution` | `Partial` | Engineering Maintainer |
| **4** | **Stripe Webhook Signature Verification** | Raw-body `Stripe-Signature` verification, server-only `STRIPE_WEBHOOK_SECRET` / `STRIPE_SECRET_KEY`, and `orderRef` idempotency before live card payments | `app/shop.tsx` gated behind `EXPO_PUBLIC_LAUNCH_RING=phase1`; `convex/shop.ts` uses inquiry orders; **zero `convex/http.ts` webhook endpoint exists yet** | `N/A — Phase 1 Gated` *(Required Before Enabling Paid Checkout)* | Engineering Maintainer |
| **5** | **`FEATURE_CLOUD_SYNC_ENABLED` Kill Switch** | Ability to pause outbound Convex uploads immediately while preserving local SQLite WAL queue (`EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED=false` / `FEATURE_CLOUD_SYNC_ENABLED=false`) | Unit verified in `tests/launchRingAndCsv.test.ts` ([src/domain/contracts/launchRing.ts](../../src/domain/contracts/launchRing.ts)); live staging rehearsal `Pending Live Staging Execution` ([rollback-drill-log.md](../deployment/rollback-drill-log.md)) | `Partial` | Engineering Maintainer |
| **6** | **EXIF/GPS Strip & DPIA Continuity** | Client-side JPEG `APP1`/`APP13`/`COM` strip ([exifStripper.ts](../../src/domain/privacy/exifStripper.ts), [photoUploadSanitizer.ts](../../src/services/photoUploadSanitizer.ts)); server-side re-verification & linkage-key deletion before external ML dataset transfer (`DPA 2018 s. 171` risk); `TR_KVKK` / `UK_GDPR` consent modal; DPO approval of [dpia-walnutiq.md](../security/dpia-walnutiq.md) | Client strip verified (`tests/exifStripper.test.ts`); server-side ML transfer gate & legal/DPO sign-off remain open | `Partial` | Legal / DPO & Eng |
| **7** | **`yolov11n-walnut-int8.onnx` SHA-256 Provenance** | Off-Colab `sha256sum -c` / `Get-FileHash` verification against [yolov11n-checksums.sha256](../../infra/ml-export/yolov11n-checksums.sha256) and human `AGPL-3.0` commercial decision before flipping `weights/manifest.json` `ready: true` | `weights/manifest.json` SHA-256 verified (`e288cbab551ad2a7247e4426aae5e57d98ce925551a24822322cdbf41ab8b9d8`); `yolov11n-walnut-int8.onnx` & `.tflite` are **`PENDING_EXPORT`**; `AGPL_3_0_HOLD=ACTIVE` | `Blocked (GA)` | Product Owner / Legal / Eng |

---

## 2. Config-Doc Hygiene Check (Names Only — Zero Secret Values)

Before pilot cutover, verify the following env var **names** are reconciled between `.env.example`, Convex Dashboard, and EAS Build secrets:
- **Required Cloud Auth & Sync:** `EXPO_PUBLIC_CONVEX_URL`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_JWT_ISSUER_DOMAIN`, `ADMIN_EMAILS`, `EXPO_PUBLIC_LAUNCH_RING`, `EXPO_PUBLIC_FEATURE_CLOUD_SYNC_ENABLED`, `FEATURE_CLOUD_SYNC_ENABLED`.
- **Optional Support & Privacy:** `EXPO_PUBLIC_PRIVACY_CONTACT_EMAIL`, `EXPO_PUBLIC_ADMIN_WHATSAPP_NUMBER`.
- **Known Drift Flagged in Stage 10 ([adoption-and-handoff.md](../transition/adoption-and-handoff.md)):** `CLERK_SECRET_KEY` (`convex/users.ts`) and `EXPO_PUBLIC_WEATHERAPI_KEY` (`src/services/weatherApiService.ts`) are read at runtime and should be listed as commented placeholders in `.env.example`.

---

## 3. Go / No-Go Decision Block

- **Public Google Play GA:** **`No-Go`** — Blocked by `AGPL-3.0` hold (`BLK-03`), Open-Meteo commercial license, Gate 5 (`BLK-02`, `BLK-05`, `BLK-06`), and DPO sign-off on [dpia-walnutiq.md](../security/dpia-walnutiq.md).
- **Internal / Closed Testing Pilot (`CLOSED_TESTING_ONLY`):** **`Pending Human Sign-Off`**
- **Approver (Product Owner / Engineering Lead):** `Pending Human Sign-Off`
- **Date:** `____-__-__`
