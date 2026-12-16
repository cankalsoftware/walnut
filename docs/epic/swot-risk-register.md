---
doc_id: RISK-WALNUTIQ-001
date: 2026-12-16
standard: ISO-31000-2018
adrs_enforced: [ADR-001, ADR-002, ADR-003]
status: active
---

# WalnutIQ Project SWOT & ISO 31000 Risk Register

## 1. Project-Level SWOT (Delivery & Solution Scope)

- **Strengths**:
  - Working 4-tier architecture (`Expo SDK 57` / `RN 0.86`, `Convex`, `Clerk`, `Vite` Web Admin `Tab 5`, `Ultralytics YOLO8/11/26`).
  - Verified `ADR-001` sequential 1-by-1 FIFO offline sync, SQLite WAL `user_version = 4`, single-grower ownership lock, and 14-day purge (`6/6` adversarial tests passing in `tests/offlineSync.adr001.test.ts`).
  - Free zero-key map providers with permissioned `<= 18`-tile local field caching (`ADR-002`) and explicit `55% Must / 25% Should / 20% Could / Won't Have` governance (`ADR-003`).
- **Weaknesses**:
  - Solo technical lead verification bandwidth across mobile, Convex, Web Admin, and Python ML workers.
  - `weights/manifest.json` still reports `ready: false` (`CALIBRATION` preview in `scanner.tsx`); native TFLite delegate linking and real trained `.tflite` binaries remain open (`EPIC-03` / `Next`).
  - Native mobile cellular detection in `networkQualityService.ts` needs `@react-native-community/netinfo`; `eas.json`, app icons, and `EP-05` Harvest Lot CSV Export are still missing; `ConvexClerkProvider.tsx` remains large (`3,081` lines on `anyApi`).
- **Opportunities**:
  - Deliver an offline-first walnut orchard care, harvest-batch ledger, and free offline mapping companion ahead of autumn harvest without paid map/inference SaaS lock-in, followed by zero-commission read-only wholesale discovery + CSV lot export (`EP-05`).
- **Threats**:
  - Google Play 14-day closed-testing review delays or Play rejection if unready AI simulation or un-gated test/shop flows ship in production binaries.
  - Harsh orchard canopy glare/shadows and mid-range Android thermal throttling during live scanning.
  - Uncontrolled scope creep across already-prototyped `Won't Have` / `Later` modules (`app/shop.tsx`, multi-currency B2B negotiation, Tuya sensors, external weather APIs).

---

## 2. Scored ISO 31000 Risk Register (Scale: Likelihood 1–5 × Impact 1–5 = Score 1–25)

| Risk ID | Risk Description (Linked Epic / ADR) | L | I | Score (RAG) | Early-Warning Trigger | Mitigation (Proactive) | Contingency (Fallback) | Owner |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- |
| **RSK-001** | Harsh canopy shadows or unexported `.tflite` weights degrade CV accuracy or ship `CALIBRATION` preview unready (`EPIC-03`, `ADR-002`, `ADR-003`) | 4 | 4 | **16 (Red)** | Validation `mAP@0.5 < 0.80` or `weights/manifest.json` `ready === false` at Play freeze | Curate backlit/shadow walnut frames in `Tab 5`; fail-hard `export_weights.py`; keep explicit `CALIBRATION` badge (`yoloService.ts`) until `ready: true` | Keep `scanner.tsx` gated to manual tree-quadrant counts (`EPIC-02`) and assisted photo logging (`Next` horizon) for Phase 1 | Tech Lead |
| **RSK-002** | Native cellular generation fallback (`'4g'`) in `networkQualityService.ts` or offline sync collisions stall rural uploads (`EPIC-04`, `ADR-001`) | 3 | 5 | **15 (Red)** | Mobile field trial on `2G`/`3G` triggers failed uploads or SQLite queue `NEEDS_REVIEW` spikes | Integrate `@react-native-community/netinfo`; keep SQLite WAL `user_version = 4`, collision-resistant IDs, 1-by-1 FIFO ACKs, and `tests/offlineSync.adr001.test.ts` | Trigger manual strong-Wi-Fi sync pass; review quarantined `NEEDS_REVIEW` rows locally without losing weights | Tech Lead |
| **RSK-003** | Google Play 14-day closed testing or missing `eas.json` / icons / API 35 config delays autumn harvest launch (`EPIC-07`) | 3 | 5 | **15 (Red)** | Closed-beta AAB not uploaded to Play Console `35` days before harvest | Create `eas.json` + missing app icons early; lock Phase 1 (`Now`) binary scope (`SL-04`/`SL-09`) ahead of closed testing | Distribute signed internal EAS pilot APK directly to vetted partner growers while Play closed beta finishes | Product Owner |
| **RSK-004** | High-velocity AI PRs or large monolithic files (`ConvexClerkProvider.tsx`) overload solo-lead verification (`Quality`) | 4 | 3 | **12 (Amber)** | Active review queue exceeds `WIP: 2` for `> 48h` or runtime schema mismatch slips past `anyApi` | Enforce `S`/`M` vertical slices, `WIP: 2`, typed `convex/_generated/api` on new/edited calls (`.agents/rules/`), and mandatory `npm run typecheck` + `npm test` | Freeze new `In Progress` pulls until stateless review and device smoke checks clear | Tech Lead |
| **RSK-005** | Scope creep activates `Won't Have — Phase 1` / `Later` prototypes (`app/shop.tsx`, multi-currency auctions, Tuya probes, external weather) (`ADR-003`) | 3 | 4 | **12 (Amber)** | Un-gated checkout/payment, multi-currency negotiation, or IoT probe code enters Phase 1 release build | Enforce `ADR-003` Negative Scope Fence; gate or disable `app/shop.tsx`, `community.tsx`, B2B `price_offer` threads, and Tuya slots via Phase 1 Launch-Ring config | Immediately toggle Launch-Ring flags off before EAS build and revert non-compliant PRs per `.agents/rules/governance-and-workflow.md` | Tech Lead |
| **RSK-006** | Third-party Convex bandwidth, root subscriptions (`11+` root `useQuery` hooks), or uncached external APIs breach `£2.85/orchard` COGS cap (`NFR-005`) | 2 | 4 | **8 (Amber)** | Monthly cloud bill projects `> 12%` of pilot ARPU or Convex `_storage` grows unchecked | Scope marketplace/chat subscriptions out of root provider; enforce `<= 18` tile pack cap & `_storage` blob caps; keep free zero-key map tiles (`ADR-002`) | Move heavy batch media/ML jobs to fixed-cost Docker VPS container (`backend/server.py`) | Tech Lead |
| **RSK-007** | Mid-range Android devices throttle CPU/RAM or hit thermal limits during multi-frame YOLO scanning (`EPIC-03`, `NFR-002`) | 3 | 3 | **9 (Amber)** | Capture/inference batch exceeds `35s` or triggers Android memory pressure warnings | Export quantised INT8 `.tflite` at `640` input size; capture compressed frames (`quality: 0.4`) and process strictly one frame at a time | Prompt grower to switch to manual quadrant sampling or defer photo analysis until Wi-Fi/charging | Tech Lead |
| **RSK-008** | Buyer/grower phone numbers or UGC messages exposed or unmoderated without consent (`EPIC-05`, `NFR-011`, Play UGC) | 2 | 5 | **10 (Amber)** | Audit detects un-masked contact fields, missing consent flag, or unactionable UGC report (`marketplaceReports`) | Keep explicit contact visibility toggles (`showPhone`/`showWhatsapp`/`showEmail`), verified `thread_message` moderation (`convex/marketplace.ts`), and account deletion/scrubbing | Disable public directory/community endpoints via Launch-Ring flag, preserving private offline grower tools only | Product Owner |
| **RSK-009** | Pilot grower onboarding friction in gloved or low-connectivity orchard conditions (`EPIC-01`, `EPIC-02`, `NFR-008`) | 3 | 3 | **9 (Amber)** | `> 20%` pilot drop-off during first orchard block creation or field map download | Provide permissioned 1-tap offline map download (`OrchardFieldsSection.tsx`), `48dp+` targets, and bilingual EN/TR onboarding guidance | Run 15-minute guided WhatsApp/phone onboarding for Year 1 pilot growers | Product Owner |
| **RSK-010** | Expo SDK 57 / React Native 0.86 / `expo-sqlite` native plugin drift breaks EAS production builds | 2 | 3 | **6 (Green)** | Lockfile drift, TypeScript mismatch, or EAS native prebuild error | Pin Expo SDK / RN / Vite dependencies cleanly; verify `npm run typecheck`, `npm test`, and `pnpm --prefix web-app run build` before builds | Pin known-good commit tag and defer non-security SDK upgrades until post-harvest | Tech Lead |
