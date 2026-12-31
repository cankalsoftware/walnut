# Runbook: Stripe Webhook Signature Mismatch & Replay (`WalnutIQ`)

> **Current Repo Status:** **`Pre-Wired Playbook — Live Stripe Webhook Not Yet Deployed`**  
> Verified repo truth: `app/shop.tsx` is gated behind `EXPO_PUBLIC_LAUNCH_RING=phase1` (`ADR-004`), [convex/shop.ts](../../../convex/shop.ts) currently records server-priced inquiry `shopOrders` with **zero card storage**, and **no `convex/http.ts` Stripe webhook handler exists in this repository yet**. `.env.example` holds commented placeholder names only.  
> **Cross-Link:** [docs/transition/runbooks/04-secret-and-token-rotation.md](../../transition/runbooks/04-secret-and-token-rotation.md)

---

## 1. Env Var Names Involved (Names Only — Zero Values)
- **Server-Only (Convex Dashboard ONLY — never `EXPO_PUBLIC_`):**
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
- **Client-Safe (Public Only):**
  - `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`
  - `EXPO_PUBLIC_STRIPE_CHECKOUT_URL` *(optional hosted checkout link)*

---

## 2. Activation Prerequisite Check (Before First Live Payment)
Before switching `EXPO_PUBLIC_LAUNCH_RING=full` with paid card checkout, verify all three controls exist in `convex/http.ts`:
- [ ] Webhook reads the **raw unparsed request body** before verifying `Stripe-Signature`.
- [ ] Verifies timestamp tolerance + HMAC signature against `STRIPE_WEBHOOK_SECRET` (fail closed on missing/invalid signature -> HTTP `400`).
- [ ] Enforces **idempotency** keyed on Stripe `event.id` / `shopOrders.orderRef` so duplicate deliveries never double-fulfill an order.

---

## 3. Incident Procedure — Signature Mismatch (Once Live)
1. **Confirm Repo Env Separation (Read-Only):**
   ```powershell
   # Verify no STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET leaked into mobile EXPO_PUBLIC_ vars:
   Select-String -Path '.env.example','app.json','app.config.ts' -Pattern 'STRIPE_'
   # Check Convex deployment env var names (do NOT paste secret values):
   npx convex env list
   ```
2. **Diagnose Mismatch Cause:**
   - **Wrong endpoint secret:** Test-mode vs live-mode signing secret swapped in Convex Dashboard (`STRIPE_WEBHOOK_SECRET`).
   - **Body mutated:** Middleware parsed/re-serialized JSON before HMAC verification (must pass raw `await request.text()`).
   - **Clock skew / stale replay:** Timestamp outside Stripe tolerance window.
3. **Rotate `STRIPE_WEBHOOK_SECRET` *(Human HITL Action)*:**
   - Roll the signing secret in Stripe Dashboard (keep grace overlap if supported).
   - Update **only** `STRIPE_WEBHOOK_SECRET` in Convex Dashboard (never commit to Git or `.env.example`).
   - Follow [docs/transition/runbooks/04-secret-and-token-rotation.md](../../transition/runbooks/04-secret-and-token-rotation.md) for audit logging.
4. **Idempotent Replay:**
   - Re-send failed webhook events from **Stripe Dashboard → Developers → Webhooks → Resend** (or Stripe CLI `stripe events resend <event_id>` on staging).
   - Verify `shopOrders` count by `orderRef` stays `1` per order (zero duplicates) and zero card data is stored.

---

## 4. Fallback While Investigating
- Revert `app/shop.tsx` checkout path to **inquiry/invoice off-platform mode** (`EXPO_PUBLIC_LAUNCH_RING=phase1` or leave `EXPO_PUBLIC_STRIPE_CHECKOUT_URL` unset) so legitimate hardware inquiries continue safely without payment failures.
