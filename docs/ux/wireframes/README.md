# Five-State Wireframe Blueprints (`docs/ux/wireframes/`)

> **Last Verified**: 2026-12-19  
> **Format**: Tool-agnostic, Git-tracked SVG wireframes (`*.drawio.svg`) styled with WalnutIQ's Light Walnut Green palette (`#1A2616`, `#3E6B30`, `#6B9E58`, `#E6F0E0`, `#F4F8F1`, amber `#E65100` / `#FFAB00`, harvest lime `#CCFF00`). Opens natively in GitHub, VS Code, any browser, **draw.io / diagrams.net**, or **Penpot** (for optional interactive click-throughs).

## 1. Wireframe Inventory & Annotation Notes

| Wireframe File | Scope & Traced Story | Five States Illustrated | Annotation Notes |
| :--- | :--- | :--- | :--- |
| [01-grower-capture-5states.drawio.svg](./01-grower-capture-5states.drawio.svg) | Offline Field Harvest Capture (`EPIC-01`–`04`, `P-01`, `P-04`, `ADR-001`, `ADR-002`) | `1.` Daylight High-Contrast Home + `"3 queued locally"` pill + `12/18` offline tiles · `2.` Live `expo-camera` `CALIBRATION` Scan · `3.` Pruned Harvest Verification Card + `68%` amber override stepper (`56dp`) · `4.` Durable SQLite WAL v4 Commit (`"4 queued locally"`) · `5.` Camera Denied Manual Weight Fallback | Keeps capture cards pruned to actionable gloved controls (`56dp` min touch target) and enforces explicit `CALIBRATION` honesty badge whenever `weights/manifest.json` reports `ready: false`. |
| [02-offline-sync-queue.drawio.svg](./02-offline-sync-queue.drawio.svg) | Sequential FIFO Outbox Sync & Conflict Resolution (`EPIC-04`, `US-007`, `US-008`, `ADR-001`) | `1.` `2G`/`3G`/Offline Signal Gate Paused · `2.` Wi-Fi Active 1-by-1 `IN_FLIGHT` (`1/3`, `60s` lease) · `3.` `AUTH_EXPIRED` Pause & Mid-ACK Idempotent Replay · `4.` `OWNERSHIP_REJECTED` Quarantine (`NEEDS_REVIEW`) · `5.` All `SYNCED` & 14-Day Auto-Purge Ledger | Visualizes strict sequential `syncSingleOfflineRecord` drain, compound `(userId, localRecordId)` deduplication, non-blocking poison-pill quarantine, and `SYNCED`-only >14d purge safety. |
| [03-wholesaler-batch-portal.drawio.svg](./03-wholesaler-batch-portal.drawio.svg) | Multi-Device Adaptive Comparison & Wholesaler/Admin Portal (`EPIC-01`–`05`, `P-01`–`P-07`, `ADR-003`) | `1.` **360px Mobile Grower** (`"3 queued locally"`, Daylight High-Contrast, `68%` amber stepper, `56dp` buttons, 4-item Bottom Tab Bar) · `2.` **1280px Desktop Portal** (`<nav>` sidebar, breadcrumbs, full audit columns, visible `:focus-visible` roving-`tabindex` highlight) · `3.` 5-Slot Photo Audit Drawer (`Escape`) · `4.` `EP-05` CSV Export & Opt-In Enquiry (`ADR-003` Zero-Escrow Fence) · `5.` UGC Report / Block & Empty Filter Recovery | Side-by-side book figure proof contrasting compact gloved mobile pruning against keyboard-first desktop audit ergonomics. |

## 2. How to Edit or Annotate
- **GitHub / Browser**: Click any `.drawio.svg` file to preview crisp vector layouts directly.
- **draw.io (Desktop or Web)**: Open the `.drawio.svg` file directly to rearrange annotations or export PNG/PDF figures for chapters or reviews.
- **Penpot**: Import the SVG onto a Penpot board to wire interactive click-through prototypes.

## 3. Book Multi-Device Adaptive Comparison Proof Checklist (`03-wholesaler-batch-portal.drawio.svg`)
- [x] **360 px Mobile Grower** displays top Offline Sync Pill (`"3 queued locally"`), pruned Harvest Verification Card with low-confidence `68%` amber override stepper, `56 dp` gloved buttons, Daylight High-Contrast badge, and 4-item Bottom Tab Bar (`Orchard | Care | Camera | Lots`).
- [x] **1280 px Desktop Wholesaler/Admin Portal** displays `<nav>` sidebar, breadcrumbs, full audit columns (`Lot`, `Variety`, `Field`, `Weight kg`, `Moisture`, `CV Conf`, `Sync`, `Hash`, `Owner`, `Action`), and a visible `:focus-visible` roving-`tabindex` highlight inside the batch triage table.
- [x] Enforces offline/CV honesty (`CALIBRATION` label) and `ADR-003` Negative Scope Fence (zero escrow, custody, or multi-currency auctions).
