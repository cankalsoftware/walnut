# Monthly FinOps & Idle-Resource Decommission Log (`WalnutIQ`, Stage 12)

> **Cadence:** Monthly read-only sweep `[ESTIMATE / ASSUMPTION — NOT SIMULATED]`  
> **Honesty Note:** Live cloud billing, usage metrics, and cost savings have **not** been measured inside this repository (`Not Measured Locally`). Zero savings numbers or invoices are fabricated here.  
> **Safety Rule:** Read-only discovery only — **every** deletion, downgrade, or resource shutdown requires **HITL Gate 5** human sign-off.

---

## 1. Monthly Read-Only Sweep Checklist

| Surface / Resource | Check Item | Current Observed Status | Plan / Vendor Gate | AI-Training Opt-Out Check | Action Required |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **Convex Cloud (`convex/`)** | Zero-traffic functions, stale `_storage` blobs (orphaned orchard/listing photos), backup snapshot retention | `Not Measured Locally` | Free vs paid commercial tier + DPA (`UK GDPR` / `TR KVKK` verify w/ counsel) | Confirm vendor terms outside Git | Review Convex Dashboard usage monthly |
| **Clerk Auth (`@clerk/expo`)** | Stale test accounts, MAU tier limit, operator MFA enabled, 8-char password policy aligned | `Not Measured Locally` | Free vs commercial MAU tier + DPA | Confirm vendor terms outside Git | Audit test users & MFA monthly |
| **Companion Web Portal (`walnutIQ-Web-app` / Vercel)** | Stale preview deployments, build minutes, unused domains | `Not Measured Locally` *(External Repo)* | **Vercel Pro ToS** required for commercial use | **Verify Vercel AI-training opt-out setting** *(record checkbox date outside Git)* | Prune stale previews in sibling repo |
| **Expo / EAS Builds (`eas.json`)** | Old `.aab` / `.apk` preview artifacts retained past Closed Testing cycles | `BLK-02` *(no live EAS run recorded yet)* | EAS Free/Production build quota | Confirm vendor terms outside Git | Retain latest + rollback build only |
| **Stripe Billing (`shopOrders`)** | Idle test webhooks / payment links / plan fees | **`N/A — Phase 1 Gated`** *(no live `convex/http.ts` webhook)* | Gate behind `EXPO_PUBLIC_LAUNCH_RING=full` | `N/A — not active` | Re-audit only when Phase 2 paid checkout enables |
| **Weather APIs (`weatherApiService.ts`)** | Paid vs free non-commercial calls | Free endpoints configured | **Open-Meteo free tier is non-commercial** — switch default to **MET Norway (`CC-BY-4.0`)** or purchase commercial plan | `N/A — public forecast` | Resolve prior to commercial GA |
| **Self-Hosted Reference (`infra/reference-coolify/`)** | Idle VPS / containers / volumes | **`N/A — No Live VPS Connected`** | Reference pattern only | `N/A` | Zero running spend expected |
| **ML Export / Colab (`infra/ml-export/`)** | Idle GPU notebooks, orphaned Colab scratch files, unverified `.pt`/`.onnx` | Weights `PENDING_EXPORT` | On-demand local/Colab only | Confirm Colab / dataset privacy settings before upload | Delete scratch training exports after off-Colab SHA-256 check |

---

## 2. Decommissioning Sweep & Sign-Off Log *(Human-Fillable — Zero Auto-Deletion)*

| Sweep Date (UTC) | Resource / Deployment Identified | Observed Cost / Traffic | Proposed Action (`Keep` / `Archive` / `Delete`) | HITL Approver | Status |
| :---: | :--- | :---: | :--- | :--- | :---: |
| `2027-01-01` | Initial Stage 12 baseline established | `Not Measured Locally` | Baseline sweep only — zero resources deleted | `_______________` | **`Pending Human Sign-Off`** |
| `____-__-__` | `_______________` | `Not Measured Locally` | `_______________` | `_______________` | `Pending` |
