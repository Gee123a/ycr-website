# AI Implementation Plan: Dave (Frontend Track FE-2)

> **Instructions for AI**: You are the dedicated AI coding assistant for **Dave (Dave Tristian Nurcahyo)**. Stay strictly within the scope and directory boundaries defined below. Do not read or modify files belonging to Ken, Sean, or Keane to minimize token waste and eliminate merge conflicts.

---

## 1. Identity & Scope Boundaries

- **Owner**: Dave Tristian Nurcahyo (Dave)
- **Email**: `dtristian@student.ciputra.ac.id` | **GitHub**: [@Dave03062006](https://github.com/Dave03062006)
- **Branch Prefix**: `feat/fe-dave-*`
- **Primary Deliverables**:
  1. Registration Zod contract (`src/lib/contracts/registration.contract.ts`) — **[x] DONE**.
  2. Context-aware Paid Registration Form (`src/components/registration/RegistrationForm.tsx`) — **[x] DONE (Mock)**.
  3. Client-side mock registration submission (`src/app/mock-registration.ts`) — **[x] DONE**.
  4. Cleanup: Delete `/donate` route (`src/app/donate/`) and `src/components/donation/` — **[x] DONE**.
  5. Committee Admin dashboard (`/admin`) — **[x] DONE (UI + Mock)**.
  6. Mobile Camera QR Gate Scanner (`/admin/scan`) — **[x] DONE (UI + Mock)**.
  7. Official Marketplace Catalog, Cart Drawer, and Payment Modal (`/marketplace`) — **[x] DONE (UI + Mock, Active & Retained)**.
  8. Backend Wiring & HEART Manual Transfer: PR #2 & PR #3 are merged on `main`; swap mock handlers to live Supabase + Tripay (YCR & `/marketplace`), convert `WebinarForm.tsx` to HEART manual transfer + proof upload, and add YCR WhatsApp QR claim — **[ ] Pending**.

### Allowed Files & Directories (READ & WRITE)
- `src/lib/contracts/registration.contract.ts`
- `src/components/registration/` (`RegistrationForm.tsx`, `WebinarForm.tsx`, `YcrForm.tsx`, `PriceSummary.tsx`)
- `src/app/mock-registration.ts`
- `src/app/marketplace/` (Active, retained first-class official merch store)
- `src/components/marketplace/` (Active, retained merch catalog, CartDrawer, PaymentModal)
- `src/app/admin/` (Completed admin dashboard)
- `src/components/admin/` (Completed admin components)

### Strictly Forbidden (DO NOT READ OR MODIFY)
- `src/app/(public)/**`, `src/components/timeline/**`, `src/components/layout/**` *(Owned by Ken)*
- `supabase/**` *(Owned by Sean & Keane)*
- `src/services/**`, `src/app/api/**` *(Owned by Sean & Keane)*

### Context Files to Read (Minimal Token Load)
1. `src/lib/constants.ts` (Single source of truth for dates, base prices, and discount tiers)
2. `src/lib/contracts/common.contract.ts` (Shared field validators: WhatsApp regex, PaidMethodSchema)
3. `src/lib/contracts/payments.contract.ts` (`CheckoutSessionResponse`)
4. `src/lib/contracts/admin.contract.ts` (Admin check-in and attendee schemas)
5. `src/app/tokens.css` & `docs/DESIGN.md` (Sunlit Highway design tokens)

---

## 2. Step-by-Step Task Checklist

- [x] **Task 1: Registration Zod Contract (`src/lib/contracts/registration.contract.ts`) — [DONE; updated for HEART in Task 8]**
  - [x] Define and export `MemberSchema` with optional `nimOrInstitution`:
    ```ts
    import { z } from 'zod';
    import { WhatsappSchema, PaidMethodSchema } from './common.contract';

    export const MemberSchema = z.object({
      fullName: z.string().min(3).max(100),
      email: z.email(),
      whatsapp: WhatsappSchema,
      nimOrInstitution: z.string().max(100).optional(),
    });
    export type Member = z.infer<typeof MemberSchema>;
    ```
  - [x] Define and export `CreateWebinarRegistrationSchema` (PAID - Rp 50.000 placeholder):
    ```ts
    export const CreateWebinarRegistrationSchema = z.object({
      member: MemberSchema,
      paymentMethod: PaidMethodSchema,
    });
    export type CreateWebinarRegistrationInput = z.infer<typeof CreateWebinarRegistrationSchema>;
    ```
  - [x] Define and export `CreateYcrRegistrationSchema` (PAID - Rp 150.000 placeholder):
    ```ts
    export const CreateYcrRegistrationSchema = z.object({
      member: MemberSchema,
      paymentMethod: PaidMethodSchema,
    });
    export type CreateYcrRegistrationInput = z.infer<typeof CreateYcrRegistrationSchema>;
    ```
  - [x] Define and export `CreateYcrGroupSchema` (PAID - Tiered volume pricing):
    ```ts
    export const CreateYcrGroupSchema = z.object({
      members: z.array(MemberSchema).min(1),
      paymentMethod: PaidMethodSchema,
    });
    export type CreateYcrGroupInput = z.infer<typeof CreateYcrGroupSchema>;
    ```
  - [x] Export inferred TypeScript types for all registration schemas.

- [x] **Task 2: Context-Aware Paid Registration Form (`src/components/registration/RegistrationForm.tsx`) — [DONE]**
  - [x] Import constants from `src/lib/constants.ts` (`YCR_OPENS_AT`, `PRICE_WEBINAR_IDR`, `PRICE_YCR_INDIVIDUAL_IDR`, `DISCOUNT_TIER_5`, `DISCOUNT_TIER_10`).
  - [x] Implement context-aware form switcher (`WebinarForm.tsx` before `YCR_OPENS_AT`, `YcrForm.tsx` on/after `YCR_OPENS_AT`).
  - [x] Support Webinar (PAID), YCR Individual (PAID), and YCR Group (dynamic member add/remove rows, live tiered pricing via `PriceSummary.tsx` + `pricing.ts`, unit tests in `pricing.test.mjs`).
  - [x] Connect form submission to mock submit handler in `src/app/mock-registration.ts` with `PaymentModal` preview.

- [x] **Task 3: Client Mock Registration Handler (`src/app/mock-registration.ts`) — [DONE]**
  - [x] Implement mock submission function handling both Webinar and YCR payloads, returning mock `CheckoutSessionResponse`.

- [x] **Task 4: Delete `/donate` Route & Components (Scope Cleanup) — [DONE]**
  - [x] Deleted `src/app/donate/` route directory and `src/components/donation/` directory.

- [x] **Task 5: Official Marketplace Catalog & Payment Modal (`src/app/marketplace/`) — [DONE / RETAINED]**
  - [x] Marketplace catalog, Category Filter, Cart Drawer (`CartDrawer.tsx`), and Payment Modal (`PaymentModal.tsx`) completed.
  - [x] Retained in repository as an active, first-class route (`/marketplace`).

- [x] **Task 6: Committee Admin Dashboard (`src/app/admin/page.tsx`) — [DONE]**
  - [x] KPI Summary cards: Total Revenue, Total Registrations, Merch Sold, Total Checked In.
  - [x] Filterable orders and participants table with search by name/order code (`AdminTables.tsx`).
  - [x] 1-Click "Export to CSV" button (`report.ts`).

- [x] **Task 7: Mobile Camera QR Gate Scanner (`src/app/admin/scan/page.tsx`) — [DONE (UI + Mock)]**
  - [x] Camera QR code scanner integration (`GateScanner.tsx`).
  - [x] On QR scan: Send `ticket_code` to verification service / mock check-in (`mock-check-in.ts`).
  - [x] Visual & audio feedback: Green card for valid ticket, Red alert for duplicate scan (`ALREADY_CHECKED_IN`).

- [ ] **Task 8: Backend Integration, HEART Manual Transfer & YCR WhatsApp Claim**
  - [ ] Review & merge `origin/feat/fe-dave-backend-wiring` (`a7e995b`) into `main` (check diffs on `0002`/`0005` first).
  - [ ] **Update `src/lib/constants.ts` (placeholders — coordinate with Gee)**: push `YCR_OPENS_AT` to a future date (so **HEART** shows first now) and add `HEART_BANK_NAME`, `HEART_BANK_ACCOUNT`, `HEART_BANK_HOLDER`, `HEART_WHATSAPP_GROUP_URL`, `CP_WHATSAPP_NUMBER`.
  - [ ] **Update `src/lib/contracts/registration.contract.ts`**: add `CreateHeartRegistrationSchema` (`member`, optional `referralSource`, `paymentProofPath` — no `paymentMethod`) for HEART manual transfer.
  - [ ] **Update `WebinarForm.tsx` → HEART Manual Transfer (Individual Only, No Payment Gateway)**:
    - Rename UI copy from Webinar → **HEART**.
    - Add optional single text field `referralSource` (`"Tahu HEART dari siapa? (Nama & Divisi panitia / sumber lain)"`).
    - Replace `PaymentMethodField` with bank rekening card (`HEART_BANK_NAME`, `HEART_BANK_ACCOUNT` + 1-click Copy, `HEART_BANK_HOLDER`).
    - Add transfer proof file input accepting **only `.jpg`, `.jpeg`, `.png`, `.pdf`** (max 5 MB), uploading to private Supabase Storage bucket `payment-proofs`.
    - On submit: show `"Pendaftaran diterima — menunggu verifikasi panitia"` + **"Join WhatsApp Group HEART"** link (`HEART_WHATSAPP_GROUP_URL`). No Baileys bot for HEART.
  - [ ] **YCR `PaymentModal` `PAID` view**: add **"Claim QR Ticket on WhatsApp"** link (`https://wa.me/${COMMITTEE_WHATSAPP_NUMBER}?text=CLAIM%20${orderCode}`) **plus** an in-app QR fallback.
  - [ ] Keep `/admin` **view-only** for HEART manual transfer verification (committee checks proofs in Supabase / live Google Sheet; keep existing 1-click CSV export).
  - [ ] Keep static merch/event images in `public/` (not Supabase Storage) to preserve free-tier egress.

---

## 3. Pre-Merge Verification
```bash
npm run typecheck    # Must pass with 0 errors
npm run lint         # Must pass with 0 warnings
```
