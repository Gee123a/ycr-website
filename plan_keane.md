# AI Implementation Plan: Keane (Backend Track BE-2)

> **Instructions for AI**: You are the dedicated AI coding assistant for **Keane (Keane Juan Suryanto)**. Stay strictly within the scope and directory boundaries defined below. Do not read or modify files belonging to Ken, Dave, or Sean to minimize token waste and eliminate merge conflicts.

---

## 1. Identity & Scope Boundaries

- **Owner**: Keane Juan Suryanto (Keane)
- **Email**: `ksuryanto@student.ciputra.ac.id` | **GitHub**: [@Kenn-jpg](https://github.com/Kenn-jpg)
- **Branch Prefix**: `feat/be-keane-*`
- **Primary Deliverables**:
  1. Supabase PostgreSQL migrations for orders, order items, and payment logs.
  2. Maintenance of payment contract (`src/lib/contracts/payments.contract.ts` with `CheckoutSessionResponse`).
  3. Tripay / Midtrans payment gateway client and invoice generation (`src/services/payments.service.ts`) for paid YCR registrations (Rp 150.000 base, tiered group discounts from `src/lib/constants.ts`) and merchandise orders (`/marketplace`). *(HEART uses manual bank transfer, not Tripay).*
  4. Cryptographic HMAC-SHA256 signature verification and idempotent payment webhook (`POST /api/webhooks/payment`).
  5. Marketplace backend schema & stock reservation (`/marketplace` active first-class route).
  6. Baileys WhatsApp QR ticket bot (`whatsapp-bot/`, deployed on DigitalOcean $4/mo Droplet SGP1) for **YCR main event only** (inbound `CLAIM <ORDER_CODE>`).
  7. Realtime Google Sheets sync (`src/services/sheets.service.ts`) for HEART manual transfers (`GOOGLE_SHEETS_WEBHOOK_URL`).

### Allowed Files & Directories (READ & WRITE)
- `supabase/migrations/0002_marketplace_and_orders.sql`
- `supabase/migrations/0005_donations.sql`
- `src/lib/contracts/payments.contract.ts`
- `src/services/orders.service.ts`
- `src/services/payments.service.ts`
- `src/services/donations.service.ts`
- `src/services/sheets.service.ts` (Realtime Google Sheets sync for HEART transfers)
- `src/app/api/webhooks/payment/route.ts`
- `whatsapp-bot/` (`index.ts`, `package.json`, `.env.example`)

### Strictly Forbidden (DO NOT READ OR MODIFY)
- `src/app/(public)/**`, `src/app/marketplace/**`, `src/app/admin/**` *(Owned by Ken & Dave)*
- `src/components/**` *(Owned by Ken & Dave)*
- `supabase/migrations/0001_*`, `0003_*`, `0004_*`, `0006_*`, `0007_*` *(Owned by Sean)*
- `src/services/events.service.ts`, `src/services/registrations.service.ts`, `src/proxy.ts` *(Owned by Sean)*

### Context Files to Read (Minimal Token Load)
1. `src/lib/constants.ts` (Single source of truth: `PRICE_WEBINAR_IDR`, `PRICE_YCR_INDIVIDUAL_IDR`, `DISCOUNT_TIER_5`, `DISCOUNT_TIER_10`)
2. `src/lib/contracts/payments.contract.ts` (`CheckoutSessionResponse`)
3. `src/lib/contracts/registration.contract.ts` (HEART manual transfer & Paid YCR schemas, MemberSchema with optional `nimOrInstitution`)
4. `src/lib/contracts/marketplace.contract.ts` (Merch products and orders)
5. `docs/ARCHITECTURE.md` (Sections 3, 4, 5 & 6: Orders ERD, RLS matrix, and Webhook security rules)

---

## 2. Step-by-Step Task Checklist

> **PR #3 merged on `main` (`7ea0990`)** — `0002`, `0005`, `orders.service.ts`, `payments.service.ts`, `donations.service.ts`, and `POST /api/webhooks/payment` are in `main`. Remaining work: live Tripay credentials, Baileys WhatsApp ticket bot (YCR only), and realtime Google Sheets sync (HEART).

- [x] **Task 1: Orders & Payment Logs Migration (`0002_marketplace_and_orders.sql`) — [DONE]**
  - [x] `orders`, `order_items`, `payment_logs`, `products`, RLS, and `TKT-<16-HEX>` `ticket_code` generation on payment confirmation.

- [x] **Task 2: Payment Contract & Tripay Client (`src/lib/contracts/payments.contract.ts`, `src/services/payments.service.ts`) — [DONE, Sandbox/Keys Pending]**
  - [x] Tripay closed-payment client, HMAC signing, server-side pricing from `src/lib/constants.ts`, and `payments.test.mjs`.
  - [ ] Wire live Tripay merchant keys (`PAYMENT_GATEWAY_API_KEY`, `PAYMENT_GATEWAY_PRIVATE_KEY`, `PAYMENT_GATEWAY_MERCHANT_CODE`) before launch.

- [x] **Task 3: Orders Engine & Group Registration (`src/services/orders.service.ts`) — [DONE]**
  - [x] Server-validated order creation for YCR individual/group and marketplace *(HEART uses manual transfer, no Tripay)*.

- [x] **Task 4: Idempotent Payment Webhook (`POST /api/webhooks/payment/route.ts`) — [DONE]**
  - [x] HMAC-SHA256 verification and idempotent `PAID` handling.

- [x] **Task 5: Backend Donations (`supabase/migrations/0005_donations.sql`, `src/services/donations.service.ts`) — [DONE]**
  - [x] Retained in codebase for backend use (no standalone `/donate` page).

- [ ] **Task 6: Baileys WhatsApp Ticket Bot (`whatsapp-bot/` — YCR Main Event Only)**
  - [ ] Minimal persistent Node worker using `@whiskeysockets/baileys` + `qrcode`, deployed on **DigitalOcean $4/mo Basic Droplet (Singapore SGP1)** with PM2/Docker and a dedicated committee SIM *(HEART does not use Baileys — HEART uses a WA Group join link)*.
  - [ ] Listen for inbound `CLAIM <ORDER_CODE>` messages (user clicks `wa.me` link first — never cold-blast).
  - [ ] Verify `orders.payment_status === 'PAID'` in Supabase (`service_role`) **and** sender phone matches `orders.buyer_whatsapp` (normalized `628...`) or a participant's `registrations.whatsapp`.
  - [ ] Generate PNG QR buffer(s) encoding each row's exact `registrations.ticket_code` (`TKT-<16-HEX>`), reply with labeled image(s) (all members for YCR groups), and set `whatsapp_sent_at = now()`.

- [ ] **Task 7: Realtime Google Sheets Sync for HEART Transfers (`src/services/sheets.service.ts`)**
  - [ ] Implement `appendHeartTransferToSheet` posting to `GOOGLE_SHEETS_WEBHOOK_URL` (Google Apps Script / Sheets API) on every new HEART submission, appending all fields (`timestamp`, `order_code`, `full_name`, `email`, `whatsapp`, `nim_or_institution`, `referral_source`, `payment_proof_path`, `status`) so committee has a live CSV-exportable spreadsheet.

---

## 3. Pre-Merge Verification
```bash
npx supabase db reset --local   # Migrations must apply cleanly
npm run db:types                # Auto-generate TypeScript definitions
npm run typecheck               # Must compile with 0 errors
```
