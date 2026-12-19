# Information Architecture & Page Anatomy (`WalnutIQ: Tree Care & AI Count`)

> **Last Verified**: 2026-12-19  
> **Paired Code & Contracts**: [app/_layout.tsx](../../app/_layout.tsx), [app/(tabs)/_layout.tsx](../../app/(tabs)/_layout.tsx), [web-app/src/App.tsx](../../web-app/src/App.tsx), [openapi.yaml](../architecture/contracts/openapi.yaml), [asyncapi.yaml](../architecture/contracts/asyncapi.yaml)

---

## 1. Navigation & Route Topology Map

```mermaid
flowchart TD
    ROOT["Expo Root Stack (app/_layout.tsx)"] --> AUTH["/auth (Clerk Sign-In / Recovery)"]
    ROOT --> LEGAL["/legal (Privacy / Terms / Delete Account)"]
    ROOT --> SHOP["/shop (Sensor Shop - ADR-003 Gated)"]
    ROOT --> SENS["/sensor-settings (Tuya Config - Later/Gated)"]
    ROOT --> TABS["/(tabs) Role-Gated Tab Bar (Tabs.Protected)"]

    TABS --> T_ORCH["Orchard (index.tsx)"]
    TABS --> T_CARE["Care Plan (calendar.tsx)"]
    TABS --> T_CAM["Camera AI (scanner.tsx)"]
    TABS --> T_MKT["Marketplace / Lots (marketplace.tsx)"]
    TABS --> T_COM["Community / Buyers Hall (community.tsx - Launch-Ring Gated)"]
    TABS --> T_DESK["Buyer Desk / Setup & Data (analytics.tsx)"]

    T_ORCH --> M_FIELD["OrchardFieldsSection + Offline Map Pack (<= 18 tiles)"]
    T_ORCH --> M_NOTIF["OrchardNotificationCenterModal + OverdueCareAlertModal"]
    T_CARE --> M_GUIDE["CareVisualGuideModal"]
    T_CAM --> M_VERIFY["Harvest Verification Card (68% Amber Override Stepper)"]
    M_VERIFY --> WAL["SQLite WAL v4 (PENDING_UPLOAD -> 1-by-1 FIFO Sync)"]
    WAL --> CONVEX["Convex Cloud (convex/sync.ts + ADR-001 Ownership Lock)"]

    WEB["Web Admin & Wholesaler Portal (web-app/src/App.tsx)"] --> W_SETUP["setup (Mobile Care & Free Maps)"]
    WEB --> W_TRAIN["training (Tab 5 ML Studio)"]
    WEB --> W_AN["analytics (Users & Orchard Stats)"]
    WEB --> W_SHOP["shop (ShopAdminTab)"]
    WEB --> W_MKT["marketplace (Disputes & Batch Triage)"]
    WEB --> W_LEGAL["LegalPages (Privacy / Terms / Deletion)"]
    W_TRAIN --> FASTAPI["backend/server.py (ADMIN_WORKER_TOKEN + CORS Allowlist)"]
    W_SETUP --> CONVEX
    W_MKT --> CONVEX
```

*(Internal `web-app/` maintains `noindex, nofollow` and `robots.txt` `Disallow: /`. Public SEO lives exclusively on the companion `pinarlik.com/walnutIQ` site.)*

---

## 2. Web HTML5 Semantic Landmark Outline (`web-app/` & Stage 5 Desktop Portal)

### A. Shipped Internal Portal (`web-app/src/App.tsx`)
Currently renders `<header>`, horizontal `<nav>` (5 `AdminTab` buttons: `setup`, `training`, `analytics`, `shop`, `marketplace`), and conditional tab panels.

### B. Stage 5 Expanded Desktop Target (`1280px+` Wholesaler / Admin Portal)
```text
<html lang="en">
  <head>                                    <!-- <meta name="robots" content="noindex, nofollow"> -->
  <body>
    <a href="#main-content" class="skip">   <!-- Skip to main content (visible on :focus-visible) -->
    <header role="banner">                  <!-- Brand wordmark, role badge, Clerk UserButton, ? Help -->
    <div class="portal-shell">
      <aside aria-label="Portal Sidebar">
        <nav aria-label="Primary Portal Navigation">
          <!-- Batch Triage, Growers/Care, ML Studio, Disputes, Shop (gated), Settings -->
        </nav>
      </aside>
      <main id="main-content">
        <nav aria-label="Breadcrumb">       <!-- Portal > Harvest Batches > 2026 Season -->
        <section aria-labelledby="triage-heading">
          <!-- Search, variety/status filters, EP-05 Export CSV button -->
          <table role="grid" aria-label="Harvest Batch Triage Table">
            <!-- Roving tabindex: active cell tabindex="0", siblings tabindex="-1" -->
          </table>
        </section>
      </main>
      <aside role="complementary" aria-label="Batch Audit & Photo Drawer">
        <!-- 5-slot photo strip, payloadHash, syncAttemptId, opt-in contact, Escape to close -->
      </aside>
    </div>
    <footer role="contentinfo">             <!-- Legal links, ADR-003 zero-escrow notice, version -->
```

> **Stage 6 WCAG AA Token Requirement**: Define an explicit global `:focus-visible` outline token (`outline: 2px solid #294A1F; outline-offset: 2px;` on light surfaces, `#CCFF00` on dark surfaces) across all interactive controls and roving grid cells.

---

## 3. Mobile Four-Zone Screen Anatomy (`360–430 px`)

| Zone | Height / Position | Components & Purpose | Primary Personas |
| :--- | :--- | :--- | :--- |
| **Zone 1 — Top Utility & Offline Sync Pill** | Sticky safe-area top bar | Persistent **Offline Sync Pill** (`"3 queued locally"`, signal badge `Offline` / `2G Paused` / `Wi-Fi`), Daylight High-Contrast / Theme toggle (`ThemeProvider.tsx`), `?` Help button. | `P-01`, `P-04` |
| **Zone 2 — Context & Mode Switcher** | Compact horizontal strip | Active orchard field selector + cached tile count (`12/18 tiles`), or Scanner mode pills (`Canopy`, `Ground`, `Growth`) + honest `CALIBRATION` / `TFLITE LIVE` badge. | `P-01`, `P-02`, `P-04` |
| **Zone 3 — Single-Column Content & Modals** | Scrollable `1fr` stack (`16px` gutter) | Pruned **Harvest Verification Card** (low-confidence `68%` amber override stepper with **`56dp` gloved buttons**), `OrchardFieldsSection`, care tasks, `OverdueCareAlertModal`, `CareVisualGuideModal`. | `P-01`–`P-04` |
| **Zone 4 — Role-Gated Bottom Tab Bar** | Fixed safe-area bottom (`tabBarAllowFontScaling: false`) | **Phase 1 Launch-Ring Target (4-item grower bar)**: `Orchard · Care · Camera · Lots`. **Shipped Role Layouts**: Grower hides `analytics` (`Buyer Desk`); Pure Wholesaler hides `Orchard`/`Care`/`Camera` via `Tabs.Protected`; Dual-Role (`enableOrchardTools: true`) uses compact icon/label sizing. | `P-01`–`P-04` |

---

## 4. Desktop Keyboard `Tab`, `Arrow` & Roving-`tabindex` Map (`1280px+`)

| Sequence | UI Control | Keys | Focus / ARIA Contract |
| :-: | :--- | :--- | :--- |
| 1 | Skip Link (`#main-content`) | `Tab` -> `Enter` | Hidden until focused; jumps straight to `<main id="main-content">` |
| 2 | `<header>` Help (`?`) & Clerk `UserButton` | `Tab` -> `Enter` / `Space` | Native `<button>`; closes popover with `Escape` |
| 3 | `<nav>` Sidebar Items | `Tab` -> `Enter` | `aria-current="page"` marks active section |
| 4 | `<nav aria-label="Breadcrumb">` Links | `Tab` -> `Enter` | `aria-current="page"` on final breadcrumb leaf |
| 5 | Filter Bar (Search, Variety, Sync Status, `Export CSV`) | `Tab` -> type / `Enter` / `Space` | Explicit `<label htmlFor>` pairings; `Export CSV` triggers read-only `EP-05` download |
| 6 | **Batch Triage Table (`role="grid"`) Entry** | `Tab` enters grid **once** | Only the remembered active cell holds `tabindex="0"`; all other cells hold `tabindex="-1"` |
| 7 | **Roving-`tabindex` Inside Grid** | `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` / `Home` / `End` | Moves `tabindex="0"` smoothly across rows and audit columns; visible `:focus-visible` ring highlights active cell/row |
| 8 | Open Batch Audit & Photo Drawer | `Enter` or `Space` on active row | Opens `<aside>` drawer with 5 structured photo slots + audit metadata; focus moves to drawer heading/close button |
| 9 | Dismiss Drawer / Modal / Help Dialog | `Escape` or Close `<button>` | Closes overlay cleanly and **restores focus** to the originating grid row |
| 10 | `<footer>` Legal & Version Links | `Tab` -> `Enter` | Opens `LegalPages` (`Privacy`, `Terms`, `Account Deletion`) |
