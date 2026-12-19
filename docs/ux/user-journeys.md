# End-to-End User Journeys (`WalnutIQ: Tree Care & AI Count`)

> **Last Verified**: 2026-12-19  
> **Paired Personas**: [docs/personas/README.md](../personas/README.md) (`P-01`–`P-07`)  
> **Heuristics Key**: Nielsen's 10 Usability Heuristics (`H1` Visibility of system status, `H2` Match between system & real world, `H3` User control & freedom, `H4` Consistency & standards, `H5` Error prevention, `H6` Recognition rather than recall, `H7` Flexibility & efficiency, `H8` Aesthetic & minimalist design, `H9` Help users recognize/recover from errors, `H10` Help & documentation).

---

## Journey 1 — Grower Offline Field Harvest Capture (`P-01`, `P-04`)
- **Goal**: Map orchard blocks offline, run a field scan or manual count, verify/override low-confidence results with gloved hands, and persist the harvest record durably in cellular dead zones.
- **Traced Scope**: `EPIC-01`, `EPIC-02`, `EPIC-03`, `EPIC-04` (`US-001`, `US-003`, `US-004`, `US-005`, `US-007`), `ADR-001`, `ADR-002`.

| Step | Touchpoint / Component | User Action | Emotional State & Friction Point | Nielsen Heuristic | Shipped Mitigation / Stage 5 Guardrail |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `app/(tabs)/index.tsx` -> `OrchardFieldsSection.tsx` | Selects active orchard block and views cached satellite/topo orientation map | Grounded; frustrated if maps fail with zero signal or require paid API keys | `H1` Status, `H5` Prevention | Zero-key free map providers (`esri_satellite`, `openfreemap`, `osm_standard`, `opentopomap`) + opt-in `<= 18` tile pack per field (`ADR-002`). |
| 2 | `app/(tabs)/calendar.tsx` | Checks seasonal phenology task or frost-event checklist before picking | Focused; glare/dust hurts readability on low-contrast screens | `H2` Real-world match, `H8` Minimalist | Light/Dark/System theme (`ThemeProvider.tsx`) + Stage 5 Daylight High-Contrast preset and `48–56dp` gloved touch targets (`NFR-008`). |
| 3 | `app/(tabs)/scanner.tsx` (`expo-camera`) | Captures canopy/ground frame across `North / East / South / West` quadrants (or switches to manual entry when camera is denied) | Curious yet cautious; loses trust if simulated counts look like live AI | `H1` Visibility, `H2` Honesty | Live `CameraView` + explicit `CALIBRATION` vs. `TFLITE LIVE` badge driven by `weights/manifest.json` (`ready: false` / `fallbackSimulation: true`). Camera-denied state offers direct manual entry. |
| 4 | Harvest Verification Card *(Stage 5 target)* | Reviews pruned scan card showing **68% amber low-confidence alert**; taps `56dp` `−` / `+` override stepper to adjust count/weight | Alerted and in control; annoyed by tiny inputs or uneditable AI guesses | `H3` Control & freedom, `H5` Error prevention, `H9` Recovery | Amber confidence threshold (`< 75%`) triggers prominent manual override stepper (`56dp` gloved targets) with zero buried audit metadata on `360px` screens. |
| 5 | `sqliteCache.ts` WAL v4 (`PENDING_UPLOAD`) | Taps **Save Offline**; top Offline Sync Pill updates to `"3 queued locally"` | Reassured; fears losing harvest weights if phone dies or OS kills app | `H1` Status, `H5` Prevention | `PRAGMA journal_mode = WAL`, collision-resistant `generateOfflineRecordId()`, `payloadHash` integrity check, and single-grower `orchardFieldId` binding (`ADR-001`). |

---

## Journey 2 — Wi-Fi / 4G / 5G Outbox Sync & Conflict Resolution (`P-01`, `P-04`, `P-07`)
- **Goal**: Drain queued offline harvest batches sequentially without data loss, double-counting, or poison-pill stalls when returning from orchard dead zones.
- **Traced Scope**: `EPIC-04` (`US-007`, `US-008`), `ADR-001`.

| Step | Touchpoint / Component | User Action | Emotional State & Friction Point | Nielsen Heuristic | Shipped Mitigation / Stage 5 Guardrail |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `networkQualityService.ts` + Offline Sync Pill | Walks across `2g`/`3g`/offline edge zones; sees `"3 queued locally • Waiting for Wi-Fi / 4G / 5G"` | Patient; hates spinning retries that drain battery or stall | `H1` Status, `H5` Prevention | Strong-signal gate (`wifi`, `4g`, `5g` only). **Open pre-Play gap (`RSK-002`)**: wire `@react-native-community/netinfo` on native so fallback never defaults to `'4g'`. |
| 2 | `offlineSyncService.ts` -> `convex/sync.ts` | Reconnects to farm Wi-Fi; watches sequential 1-by-1 FIFO sync (`Record 1/3 IN_FLIGHT`, `60s` lease) | Confident; worries bulk upload might corrupt whole batch | `H1` Visibility, `H4` Consistency | Strict 1-by-1 FIFO `syncSingleOfflineRecord`; record `N+1` never starts until record `N` commits SQLite `SYNCED`. |
| 3 | Replay & Auth Guard (`AUTH_EXPIRED` / mid-ACK drop) | Network drops mid-ACK or Clerk token expires; taps Re-authenticate or waits for reconnect | Mild concern; fears duplicate harvest kg or wiped queue | `H5` Prevention, `H9` Recovery | Compound `(userId, localRecordId)` deduplication prevents double-counting; `AUTH_EXPIRED` pauses cleanly leaving rows `PENDING_UPLOAD`. |
| 4 | Conflict Quarantine (`OWNERSHIP_REJECTED` / `PERMANENT_VALIDATION`) | Sees 1 bad/cross-tenant row flagged `NEEDS_REVIEW` while valid records `2` & `3` advance to `SYNCED` | Informed & unblocked; needs clear action to inspect/resolve | `H3` Freedom, `H9` Recovery | `by_local_field_id` rejects cross-grower writes (`P-07`); poison-pill rows isolate to `NEEDS_REVIEW` without halting valid queue items (`ADR-001`). |
| 5 | 14-Day Local Retention Cleaner | Launches app weeks later; sees old synced cache cleared while unsynced items remain untouched | Relieved; phone storage stays lean with zero data loss | `H1` Status, `H5` Prevention | Auto-purge deletes **only** `SYNCED` rows with `now - syncedAtMs > 14 days`; `PENDING_UPLOAD`, `IN_FLIGHT`, and `NEEDS_REVIEW` are never purged. |

---

## Journey 3 — Wholesaler Batch Comparison & Direct Enquiry (`P-02`, `P-03`, `P-07`)
- **Goal**: Compare verified walnut harvest lots across varieties/moisture/CV confidence using keyboard-first desktop ergonomics or streamlined buyer mobile tabs, then export CSV or initiate opt-in direct contact.
- **Traced Scope**: `EPIC-01`, `EPIC-05` (`US-001`, `US-009`, `US-010`), `ADR-003`.

| Step | Touchpoint / Component | User Action | Emotional State & Friction Point | Nielsen Heuristic | Shipped Mitigation / Stage 5 Guardrail |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `app/(tabs)/_layout.tsx` or Desktop Portal (`1280px+`) | Signs in as pure wholesaler (`enableOrchardTools: false`) or opens Desktop Wholesaler/Admin batch view | Focused; annoyed by irrelevant orchard/camera tabs | `H8` Minimalist, `H4` Consistency | `Tabs.Protected` hides orchard tabs for pure buyers; desktop uses `<nav>` sidebar + breadcrumbs. |
| 2 | Batch Triage Table *(Desktop Stage 5)* / `app/(tabs)/marketplace.tsx` | Filters by variety/grade; navigates audit columns (`Lot`, `Weight kg`, `Moisture`, `CV Conf`, `Sync`, `Hash`, `Owner`) with `Arrow` keys and `:focus-visible` roving-`tabindex` | Efficient; frustrated by mouse-only tables or missing provenance | `H6` Recognition, `H7` Efficiency | Desktop `role="grid"` roving `tabindex` (`tabindex="0"` active, `-1` siblings) + high-contrast `:focus-visible` outline; mobile cards prune audit hash/lease fields. |
| 3 | Batch Audit & 5-Slot Photo Drawer | Presses `Enter`/`Space` to open structured photo inspection (`pile`, `caliber`, `crack_test`, `kernel_color`, `storage`); closes with `Escape` | Trusting; wants objective quality evidence before farm-gate visit | `H3` Freedom, `H6` Recognition | `Escape` closes drawer and restores focus to triggering row. |
| 4 | `EP-05` Export & Direct Enquiry | Downloads read-only Harvest Lot CSV *(tracked `Next` gap in `FEAS-WALNUTIQ-001`)* or uses opt-in contact (`showPhone`, `showWhatsapp`, `showEmail`) | Pragmatic; respects clear off-platform settlement boundaries | `H2` Real-world match, `H5` Prevention | Zero in-app escrow, funds custody, or automated multi-currency auctions in Phase 1 (`ADR-003` Negative Scope Fence). |
| 5 | UGC Safety (`marketplaceReports`, `userBlocks`) | Reports suspicious listing/spam (`P-07`) or blocks abusive counterparty | Protected | `H9` Recovery, `H5` Prevention | Google Play UGC report/block flow + `thread_message` scrubbing and `reDisputeLocked` moderation. |

---

## Journey 4 — Platform & ML Studio Admin Curation & Care Broadcast (`P-05`, `P-06`)
- **Goal**: Operate internal care broadcasts, UGC dispute resolution, and isolated YOLO dataset training/export safely without exposing private admin tooling to crawlers or unauthenticated requests.
- **Traced Scope**: `EPIC-06`, `EPIC-07` (`US-006`, `US-011`, `US-012`, `US-013`, `US-014`), `ADR-002`, `ADR-003`.

| Step | Touchpoint / Component | User Action | Emotional State & Friction Point | Nielsen Heuristic | Shipped Mitigation / Stage 5 Guardrail |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `web-app/src/App.tsx` (Clerk Admin Gate) | Authenticates into internal `noindex, nofollow` portal | Secure; expects strict separation from public marketing site | `H5` Prevention | `web-app/index.html` and `robots.txt` enforce `noindex, nofollow` / `Disallow: /`; public SEO lives on `pinarlik.com/walnutIQ`. |
| 2 | `MobileCareBroadcasts.tsx` (`setup` tab) | Updates global `careDefaults` (free maps only) and pushes targeted `careNotifications` | Confident; wants clear live confirmation of published config | `H1` Visibility, `H5` Prevention | Reads back live Convex `careDefaults`; paid `googleMapsApiKey` stripped (`ADR-002`). |
| 3 | `LocalTrainingTab.tsx` (`training` tab) + `backend/server.py` | Runs `dataset-check`, trains `YOLOv8`/`YOLO11`/`YOLO26` on isolated `walnut_canopy` / `walnut_ground`, executes fail-hard `.tflite` export | Analytical; risks silent bad exports or dataset leakage | `H1` Status, `H5` Prevention, `H10` Help | `ADMIN_WORKER_TOKEN` + explicit `ALLOWED_CORS_ORIGINS`; `?` help modals; `export_weights.py` fails hard if `.tflite` is missing/empty (`ADR-002`). |
| 4 | `MarketplaceDisputesTab.tsx` (`marketplace` tab) | Reviews open reports and closes as `cleared_unfounded` or `policy_removed` | Decisive; avoids repeat dispute harassment | `H3` Freedom, `H9` Recovery | Server-validated admin mutation sets `reDisputeLocked` and hides offending content (`hidden_by_admin`). |
