# Persona-to-Device Matrix & Progressive Disclosure Ledger (`WalnutIQ`)

> **Last Verified**: 2026-12-19  
> **Stage 4 Contract Sources**: [07-uml-class.mmd](../architecture/diagrams/07-uml-class.mmd), [asyncapi.yaml](../architecture/contracts/asyncapi.yaml), [openapi.yaml](../architecture/contracts/openapi.yaml), [walnut-ml-datasets.odcs.yaml](../architecture/contracts/walnut-ml-datasets.odcs.yaml)

---

## 1. Adaptive Breakpoint Matrix (`P-01`–`P-07`)

| Region / Component | Compact Mobile (`360–430 px`) | Medium Tablet (`768–1024 px`) | Expanded Desktop (`1280 px+`) | Personas |
| :--- | :--- | :--- | :--- | :--- |
| **Navigation Chrome** | Safe-area bottom tab bar (`tabBarAllowFontScaling: false`; 4-item Phase 1 grower target: `Orchard · Care · Camera · Lots`) | Bottom tabs with wider spacing or collapsible side rail | Persistent left `<nav>` sidebar + top `<header>` + `<nav aria-label="Breadcrumb">` | `P-01`–`P-05` |
| **Offline Sync Pill & Queue Inspector** | Compact top pill (`"3 queued locally"` + signal badge `Offline / 2G / Wi-Fi`); tap opens bottom sheet | Inline header pill + 2-column sync queue drawer | Dedicated sync audit panel & filterable `NEEDS_REVIEW` queue table | `P-01`, `P-04`, `P-05` |
| **Orchard Field Map & Offline Tiles** | Single-column map card + `12/18 tiles` offline pack button | Split field list + interactive map canvas | Multi-field overview alongside seasonal care/telemetry summaries | `P-01`, `P-04` |
| **Harvest & CV Verification Card** | **Pruned card**: count, kg, **low-confidence `68%` amber override stepper**, **`56dp` gloved buttons**, Daylight High-Contrast mode | Side-by-side frame preview + stepper + field/quadrant metadata | Full audit comparison (frame, model version, `CALIBRATION` vs `TFLITE LIVE`, calibration delta) | `P-01`, `P-02`, `P-04` |
| **Wholesaler Batch Triage Table** | Stacked lot cards (variety, `availableKg`, `lotStage`, `moisturePct`, opt-in contact CTA) | 2-column lot grid + expandable audit sheet | Full `role="grid"` **batch triage table** with all audit columns (`Lot`, `Variety`, `Field`, `Weight kg`, `Moisture`, `CV Conf`, `Sync`, `Hash`, `Owner`, `Action`) & `:focus-visible` roving-`tabindex` | `P-02`, `P-03`, `P-05` |
| **Web Admin & Tab 5 ML Studio** | Read-only emergency status view (mobile web not primary ML surface) | Collapsible tabs + scrolled cards | Full Tab 5 Local/Cloud Training Studio, `dataset-check`, `?` help modals, dispute queue | `P-05` |
| **Security & Scope Fence (`ADR-001`–`003`)** | Identical server/local guards (`OWNERSHIP_REJECTED`, `CALIBRATION` label, UGC report/block) | Identical | Identical (`ADMIN_WORKER_TOKEN`, CORS allowlist, `noindex, nofollow`, zero escrow/auctions) | `P-06`, `P-07` |

---

## 2. Stage 4 Attribute Pruning & Progressive Disclosure Ledger

Every field below maps verbatim to [07-uml-class.mmd](../architecture/diagrams/07-uml-class.mmd) and the Stage 4 YAML contracts, ensuring unbroken traceability to `EPIC-01`–`EPIC-05` and `ADR-001`–`ADR-003`.

### A. `HarvestBatch` & `LocalCachedRecord` (`EPIC-04` / `ADR-001`)

| Field | Compact Mobile Card (`360px`) | Mobile Sheet / Tablet (`768px`) | Desktop Audit Table (`1280px+`) | Rationale |
| :--- | :---: | :---: | :---: | :--- |
| `lotCode` | **Visible** (short ID) | **Visible** | **Visible column** | Core lot recognition (`H6`) |
| `variety` | **Visible** | **Visible** | **Visible column** | Primary sorting attribute |
| `weightKg` | **Visible (`56dp` stepper edit)** | **Visible** | **Visible column** | Must-Have harvest payload (`EP-03`) |
| `moisturePct` / `hullSplitPct` | Pruned on summary chip | **Visible** | **Visible columns** | Progressive disclosure prevents glare clutter |
| `orchardFieldId` | Short field name | Full name + ID | **Visible column** | Single-grower lock (`ADR-001`) |
| `syncStatus` | **Top Pill count / status badge** | **Visible badge** | **Visible column** | Immediate status visibility (`H1`) |
| `retryCount` / `lastError` | Hidden unless `NEEDS_REVIEW` | **Visible on warning** | **Visible column** | Error recovery only when actionable (`H9`) |
| `payloadHash` | Pruned | Drawer footer | **Visible audit column** | Integrity verification (`asyncapi.yaml`) |
| `syncAttemptId` / `attemptStartedAtMs` | Pruned | Pruned | **Audit drawer / tooltip** | `60s` `IN_FLIGHT` lease diagnostics |
| `capturedAtMs` / `syncedAtMs` | Relative age (`"2m ago"`) | Full timestamp | **Visible audit columns** | 14-day purge transparency |

### B. `OrchardField` & `OfflineMapPackRecord` (`EPIC-02` / `ADR-002`)

| Field | Compact Mobile (`360px`) | Tablet (`768px`) | Desktop (`1280px+`) | Rationale |
| :--- | :---: | :---: | :---: | :--- |
| `localFieldId` | Hidden (internal key) | Drawer detail | **Audit column** | Immutable single-grower ownership key |
| `name`, `variety`, `treeCount` | **Visible** | **Visible** | **Visible** | Core `EP-01` orchard context |
| `areaHectares`, `canopyDensity`, `quadrants` | Collapsed summary | **Visible in edit sheet** | **Visible** | Disclosed when sampling or configuring yield |
| `provider`, `tileCount` (`<= 18`) | Chip (`"Esri • 12/18"`) | Full selector + pack CTA | **Visible** | Free zero-key compliance (`ADR-002`) |

### C. `YoloScan` & CV Honesty Fields (`EPIC-03` / `ADR-002`)

| Field | Compact Mobile (`360px`) | Tablet (`768px`) | Desktop (`1280px+`) | Rationale |
| :--- | :---: | :---: | :---: | :--- |
| `mode` (`canopy` / `ground` / `growth`) | **Mode pill** | **Mode pill** | **Visible column** | Clear scanner context |
| `detectedCount` / `estimatedWeightKg` | **Visible (editable via `56dp` stepper)** | **Visible** | **Visible columns** | Gloved override target |
| `confidence` (`< 75%`, e.g., `68%`) | **Amber badge + override stepper** | **Amber badge + note** | **Visible column** | Prevents blind trust in low-confidence counts |
| `ready` / `fallbackSimulation` (`manifest.json`) | **`CALIBRATION` pill** | **Banner + explanation** | **Visible status badge** | Never misrepresents simulation as live `.tflite` |
| `hullSplitCount`, `estimatedTotalNuts`, `avgDiameterMm` | Pruned on capture card | **Visible in scan detail** | **Visible columns** | Keeps mobile capture card clean under sunlight |

### D. `MarketplaceListing` & `WholesalerProfile` (`EPIC-05` / `ADR-003`)

| Field | Compact Mobile (`360px`) | Tablet (`768px`) | Desktop (`1280px+`) | Rationale |
| :--- | :---: | :---: | :---: | :--- |
| `title`, `variety`, `lotStage`, `availableKg` | **Visible** | **Visible** | **Visible columns** | Core `EP-05` buyer comparison |
| `photoSlots[5]` (`pile`, `caliber`, `crack_test`, `kernel_color`, `storage`) | Primary thumbnail `[0]` | Scroll strip | **Audit Drawer 5-slot viewer** | Progressive visual QA |
| `companyName`, `region`, opt-in contact flags | **Visible when opted in** | **Visible when opted in** | **Visible when opted in** | Respects `showPhone`/`showWhatsapp`/`showEmail` |

### E. Explicitly Pruned Phase 1 Negative Scope Fence (`ADR-003`)
Pruned across **all three device classes** in Phase 1:
- In-app payment escrow, invoicing settlement, or funds custody (`Won't Have`).
- Automated multi-currency wholesale auction bidding engine (`Won't Have`).
- Live drone imagery, multispectral satellite telemetry, and two-way IoT soil-probe / valve actuation (`Won't Have`).
- Paid map API keys (`googleMapsApiKey`, `ADR-002`).
