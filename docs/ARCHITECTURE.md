# ARCHITECTURE.md — Next.js + Supabase System Design & Contracts

> **Purpose**: Defines the directory structure, database schema (PostgreSQL/Supabase), Row Level Security (RLS) rules, shared constants, and TypeScript/Zod contracts shared between **Frontend (Ken & Dave)** and **Backend (Sean & Keane)** under the unified web platform architecture.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Client Browser (85%+ Mobile)"]
        FE_Public["Next.js Homepage (/)\n• Expanding Timeline Bar / D-Day Hero (Ken)\n• Context-Aware Reg Form: HEART Manual / YCR Tripay (Dave)\n• Floating CP Button (Ken)"]
        FE_Market["Next.js Marketplace (/marketplace)\n• Official Merch Catalog & Cart (Dave)\n• Floating CP Button (Ken)"]
        FE_Admin["Next.js Admin & Scanner (/admin, /admin/scan)\n(Dave — view-only for HEART proofs)"]
    end

    subgraph NextServer["Next.js App Router Server"]
        RSC["Server Components & Server Actions\n(Sean & Keane)"]
        TimelineAPI["GET /api/timeline\n(Sean)"]
        Webhook["POST /api/webhooks/payment\nHMAC Signature Verifier (Keane)"]
        Constants["src/lib/constants.ts\nDates, Pricing & Contact Source of Truth"]
    end

    subgraph Supabase["Supabase Backend (Sean & Keane)"]
        DB[("PostgreSQL + RLS\nAtomic RPCs")]
        Storage["Private Storage\npayment-proofs (HEART)"]
        Auth["Supabase Auth\n(Committee Admin)"]
        RT["Supabase Realtime\n(YCR & Merch Payment Stream)"]
    end

    subgraph PG["Payment Gateway (Tripay — YCR & Merch)"]
        QRIS["QRIS / Virtual Account"]
    end

    subgraph Sheets["Realtime Spreadsheet (HEART)"]
        GSheet["Google Sheets Webhook\nsheets.service.ts (Keane)"]
    end

    subgraph WABot["WhatsApp Ticket Bot (whatsapp-bot/)"]
        Baileys["Baileys Node Worker (Keane)\nDigitalOcean $4/mo Droplet SGP1 — YCR only"]
    end

    FE_Public --> RSC
    FE_Public -->|"HEART proof (.jpg/.jpeg/.png/.pdf <=5MB)"| Storage
    FE_Market --> RSC
    FE_Admin --> RSC
    RSC --> DB
    RSC -->|"HEART auto-append row"| GSheet
    FE_Public <--> RT
    FE_Market <--> RT
    FE_Public --> TimelineAPI
    RSC -->|"1. Create YCR / Merch Order"| QRIS
    QRIS -->|"2. Server Webhook (HMAC)"| Webhook
    Webhook -->|"3. Service Role Update + ticket_code"| DB
    DB -->|"4. Broadcast PAID"| RT
    FE_Public -->|"5. wa.me?text=CLAIM <ORDER_CODE> (YCR only)"| Baileys
    Baileys -->|"6. Verify PAID & phone, read ticket_code"| DB
    Baileys -->|"7. Reply QR PNG(s)"| FE_Public
```

---

## 2. Repository Directory Structure (Conflict-Free Ownership)

```text
├── AGENTS.md                          # [Gee] Master AI agent rules & directory boundaries
├── CLAUDE.md                          # [Gee] Claude Code entry pointer
├── README.md                          # [shared] Repository overview & quick start
├── docs/                              # [Gee]
│   ├── PLAYBOOK.md                    # Master AI-assisted development playbook
│   ├── PRD.md                         # Product Requirements Document
│   ├── ARCHITECTURE.md                # System Architecture & Contracts (this file)
│   ├── TECH_STACK.md                  # Libraries & versions
│   ├── TEAM_WORKFLOW.md               # Tracks, integration order, AI prompts
│   └── DESIGN.md                      # [Dave] Design system ("Sunlit Highway")
├── supabase/
│   ├── config.toml                    # [Sean]
│   ├── seed.sql                       # [shared]
│   └── migrations/                    # [shared folder — new file per change, never edit another's]
│       ├── 0001_events_and_tickets.sql       # [Sean]
│       ├── 0002_marketplace_and_orders.sql   # [Keane]
│       ├── 0003_rls_and_rpcs.sql             # [Sean]  events/registrations RLS + RPCs
│       ├── 0004_event_timeline.sql           # [Sean]  event_milestones
│       ├── 0005_donations.sql                # [Keane] donations + DONATION order type (backend)
│       ├── 0006_event_rundown.sql            # [Sean]  event_sessions (D-Day rundown)
│       └── 0007_heart_manual_and_wa.sql      # [Sean]  referral_source, payment_proof_path, whatsapp_sent_at + private payment-proofs bucket
├── whatsapp-bot/                      # [Keane] Standalone Node worker (@whiskeysockets/baileys + qrcode)
│   ├── index.ts                       # Inbound CLAIM <ORDER_CODE> handler -> reply QR PNG(s) (YCR only)
│   ├── package.json                   # Own deps; deploy on DigitalOcean $4/mo Droplet (SGP1)
│   └── .env.example                   # SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, auth dir
└── src/
    ├── proxy.ts                       # [Sean] Protects /admin with Supabase Auth (Next.js 16)
    ├── types/
    │   └── database.types.ts          # [shared, generated] `npm run db:types` only
    ├── lib/
    │   ├── constants.ts               # [SHARED] Dates, pricing, discount tiers (Single Source of Truth)
    │   ├── contracts/                 # [SHARED CONTRACT LAYER — Read before coding]
    │   │   ├── index.ts               # Re-exports active contracts
    │   │   ├── common.contract.ts     # Shared field schemas (WhatsApp, payment methods)
    │   │   ├── registration.contract.ts # Dave ↔ Sean/Keane (HEART manual transfer, YCR Indiv/Group Tripay)
    │   │   ├── timeline.contract.ts   # Ken ↔ Sean (Milestones & D-Day Rundown)
    │   │   ├── admin.contract.ts      # Dave ↔ Sean (Dashboard KPIs & reporting)
    │   │   ├── marketplace.contract.ts# Dave ↔ Keane (Merch products, variants, orders)
    │   │   ├── donations.contract.ts  # Keane (Retained for backend use; unused on standalone FE)
    │   │   └── payments.contract.ts   # All (CheckoutSessionResponse)
    │   └── supabase/                  # [Sean]
    │       ├── client.ts              # Browser client (@supabase/ssr)
    │       ├── server.ts              # RSC / Server Action client
    │       └── admin.ts               # Service-role client (WEBHOOKS ONLY)
    ├── services/                      # Backend logic (Server Actions / server-only)
    │   ├── events.service.ts          # [Sean]  Events query
    │   ├── registrations.service.ts   # [Sean]  Registration & check-in RPC wrappers
    │   ├── timeline.service.ts        # [Sean]  Milestones & D-Day rundown data
    │   ├── admin.service.ts           # [Sean]  Dashboard KPIs & CSV export queries
    │   ├── orders.service.ts          # [Keane] Orders creation & pricing verification
    │   ├── donations.service.ts       # [Keane] Backend donation service (external use)
    │   ├── payments.service.ts        # [Keane] Tripay/Midtrans invoice & HMAC verify (YCR & Merch)
    │   └── sheets.service.ts          # [Keane] Realtime Google Sheets sync (HEART transfers)
    ├── components/
    │   ├── ui/                        # [Ken]  Shared shadcn/ui primitives
    │   ├── layout/                    # [Ken]  Root layout, SiteHeader, SiteFooter, FloatingCpButton
    │   ├── timeline/                  # [Ken]  TimelineBar.tsx, TimelineModal.tsx, D-Day Rundown Hero, mock-timeline.ts
    │   ├── registration/              # [Dave] Context-aware form (RegistrationForm, WebinarForm, YcrForm, PriceSummary)
    │   ├── marketplace/               # [Dave] Active merch components (CartDrawer, ProductGrid, PaymentModal) — Complete
    │   └── admin/                     # [Dave] Dashboard (KpiCards, AdminTables, GateScanner) — Complete
    └── app/
        ├── layout.tsx                 # [Ken]  Root layout
        ├── globals.css                # [shared] imports tokens.css
        ├── tokens.css                 # [Ken]  Design tokens from docs/DESIGN.md
        ├── (public)/page.tsx          # [Ken & Dave] Main landing (Expanding Timeline / D-Day Hero + Reg Form)
        ├── mock-registration.ts       # [Dave] Mock registration submit handler
        ├── marketplace/               # [Dave] Official merchandise store (Retained first-class route)
        │   └── page.tsx               # Active merch catalog with persistent cart drawer & payment modal
        ├── admin/                     # [Dave] Committee dashboard & /admin/scan (Complete)
        └── api/
            ├── timeline/
            │   └── route.ts           # [Sean] GET /api/timeline → EventTimelineResponse
            └── webhooks/
                └── payment/
                    └── route.ts       # [Keane] Payment gateway callback endpoint
```

> **Website Structure Clarification**: The platform contains `/` (Main Event Landing), `/marketplace` (Official Merch Catalog, persistent cart drawer, payment modal — Dave's work is active and preserved), and `/admin` & `/admin/scan` (Committee portal). Only `/donate` is removed; donations will eventually merge into the marketplace flow.

---

## 3. Shared Constants (`src/lib/constants.ts`)

To avoid drift and magical hardcoded numbers between frontend forms and backend RPCs, `src/lib/constants.ts` serves as the **single source of truth** for all dates, base prices, and group discount tiers:

```typescript
// src/lib/constants.ts

/**
 * Event Date Boundaries
 */
export const YCR_OPENS_AT = Date.parse('2027-02-01T00:00:00+07:00'); // future placeholder so HEART shows first
export const YCR_DATE_MIDNIGHT = Date.parse('2027-03-15T00:00:00+07:00');

/**
 * Base Event Pricing (in IDR)
 */
export const PRICE_WEBINAR_IDR = 50_000;          // HEART (manual transfer)
export const PRICE_YCR_INDIVIDUAL_IDR = 150_000;  // YCR (Tripay)

/**
 * YCR Group Volume Discount Tiers
 */
export const DISCOUNT_TIER_5 = 0.10;   // 10% discount for 5–9 participants
export const DISCOUNT_TIER_10 = 0.20;  // 20% discount for 10+ participants

/**
 * HEART Manual Transfer, WA Group & Contact Person Placeholders
 */
export const HEART_BANK_NAME = "BCA";
export const HEART_BANK_ACCOUNT = "0000000000";
export const HEART_BANK_HOLDER = "Panitia YCR KMK UC";
export const HEART_WHATSAPP_GROUP_URL = "https://chat.whatsapp.com/REPLACE_ME";
export const CP_WHATSAPP_NUMBER = "6280000000000";        // Floating CP button
export const COMMITTEE_WHATSAPP_NUMBER = "6280000000000"; // Baileys YCR QR bot (628..., no +)
```

---

## 4. Supabase Database Schema (ERD)

```mermaid
erDiagram
    EVENTS ||--o{ TICKET_TIERS : has
    EVENTS ||--o{ REGISTRATIONS : receives
    EVENTS ||--o{ EVENT_MILESTONES : schedules
    EVENTS ||--o{ EVENT_SESSIONS : "runs (D-Day rundown)"
    TICKET_TIERS ||--o{ REGISTRATIONS : prices
    ORDERS ||--o{ REGISTRATIONS : pays_for
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--o{ PAYMENT_LOGS : audits
    PRODUCTS ||--o{ ORDER_ITEMS : includes

    EVENTS {
        uuid id PK
        text slug UK "baksos | ziarah | webinar | ycr"
        text title
        timestamptz event_date
        text venue
        boolean is_active
    }

    TICKET_TIERS {
        uuid id PK
        uuid event_id FK
        text name "HEART | YCR Standard | YCR Group"
        integer price_idr "50000 | 150000"
        integer quota_total
        integer quota_sold
    }

    REGISTRATIONS {
        uuid id PK
        uuid event_id FK
        uuid ticket_tier_id FK
        uuid order_id FK
        text full_name
        text email
        text whatsapp
        text nim_or_institution "nullable / optional"
        text referral_source "nullable — HEART committee name & division / source"
        text payment_proof_path "nullable — private Supabase Storage path (payment-proofs)"
        text registration_type "INDIVIDUAL | GROUP"
        text ticket_code UK "TKT-<16-HEX> QR check-in token"
        text checkin_status "UNCHECKED | CHECKED_IN"
        timestamptz checked_in_at
        timestamptz whatsapp_sent_at "nullable"
        timestamptz created_at
    }

    EVENT_MILESTONES {
        uuid id PK
        uuid event_id FK
        text title "e.g. Baksos, Ziarah, HEART, YCR"
        text description
        timestamptz starts_at
        timestamptz ends_at "nullable"
        integer sort_order
        boolean is_published
    }

    EVENT_SESSIONS {
        uuid id PK
        uuid event_id FK
        text title "Rundown session title"
        text speaker
        text location
        timestamptz starts_at
        timestamptz ends_at
        integer sort_order
        boolean is_published
    }

    ORDERS {
        uuid id PK
        text order_code UK "YCR-2026-XXXX"
        text order_type "EVENT_TICKET | MARKETPLACE | DONATION"
        text buyer_name
        text buyer_email
        text buyer_whatsapp
        integer amount_subtotal_idr
        integer amount_discount_idr
        integer amount_total_idr
        text payment_method "QRIS | BCAVA | BRIVA | BNIVA | MANDIRIVA | MANUAL_TRANSFER (HEART)"
        text payment_reference UK "Gateway reference ID"
        text payment_qr_or_va "QR URL or VA number"
        text payment_status "PENDING | PAID | EXPIRED | FAILED"
        timestamptz expires_at
        timestamptz paid_at
        timestamptz created_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK "nullable for ticket orders"
        text description "e.g. YCR Group Registration (5 pax)"
        integer quantity
        integer unit_price_idr
    }

    PAYMENT_LOGS {
        uuid id PK
        uuid order_id FK
        jsonb raw_payload
        text signature_header
        boolean is_valid_signature
        timestamptz received_at
    }
```

---

## 5. Shared Frontend–Backend Contracts (`src/lib/contracts/`)

All schemas utilize standard Zod 4 syntax (`z.email()`, `z.uuid()`).

### 5.1 Common & Shared Types (`src/lib/contracts/common.contract.ts`)
```typescript
import { z } from 'zod';

export const WhatsappSchema = z
  .string()
  .regex(/^(\+62|62|0)8[1-9][0-9]{6,11}$/, 'Invalid Indonesian WhatsApp number');

export const PaidMethodSchema = z.enum(['QRIS', 'BCAVA', 'BRIVA', 'BNIVA', 'MANDIRIVA']);
export type PaidMethod = z.infer<typeof PaidMethodSchema>;
```

### 5.2 Context-Aware Registration (`src/lib/contracts/registration.contract.ts`)
```typescript
import { z } from 'zod';
import { WhatsappSchema, PaidMethodSchema } from './common.contract';

// Reusable member schema (nimOrInstitution is optional)
export const MemberSchema = z.object({
  fullName: z.string().min(3).max(100),
  email: z.email(),
  whatsapp: WhatsappSchema,
  nimOrInstitution: z.string().max(100).optional(),
});
export type Member = z.infer<typeof MemberSchema>;

// HEART (Webinar) Registration (Manual Bank Transfer — Individual only, no payment gateway)
export const CreateHeartRegistrationSchema = z.object({
  member: MemberSchema,
  referralSource: z.string().max(120).optional(), // "Nama & Divisi panitia / sumber lain"
  paymentProofPath: z.string().min(1),            // path in private `payment-proofs` bucket (.jpg/.jpeg/.png/.pdf, <=5MB)
});
export type CreateHeartRegistrationInput = z.infer<typeof CreateHeartRegistrationSchema>;

// YCR Individual Registration (PAID - Rp 150.000 placeholder)
export const CreateYcrRegistrationSchema = z.object({
  member: MemberSchema,
  paymentMethod: PaidMethodSchema,
});
export type CreateYcrRegistrationInput = z.infer<typeof CreateYcrRegistrationSchema>;

// YCR Group Registration (Leader is members[0] + dynamically appended members)
export const CreateYcrGroupSchema = z.object({
  members: z.array(MemberSchema).min(1),
  paymentMethod: PaidMethodSchema,
});
export type CreateYcrGroupInput = z.infer<typeof CreateYcrGroupSchema>;
```

### 5.3 Expanding Timeline Bar & D-Day Rundown Hero (`src/lib/contracts/timeline.contract.ts`)
> **Contract Reuse**: The existing `TimelineMilestone` and `RundownSession` interfaces power both the pre-D-Day Sticky Timeline Bar and the expanded D-Day Hero Rundown Showcase stage.

```typescript
export interface TimelineMilestone {
  id: string;
  title: string;             // e.g. "Baksos", "Ziarah", "HEART", "YCR"
  description: string | null; // Venue, short context
  startsAt: string;          // ISO8601
  endsAt: string | null;     // ISO8601
  state: 'PAST' | 'NOW' | 'UPCOMING';
}

export interface RundownSession {
  id: string;
  title: string;             // Session title
  speaker: string | null;    // Guest speaker / worship leader
  location: string | null;   // Room / Stage
  startsAt: string;          // ISO8601
  endsAt: string;            // ISO8601
}

export interface EventTimelineResponse {
  eventSlug: 'baksos' | 'ziarah' | 'webinar' | 'ycr';
  milestones: TimelineMilestone[];
  rundown: RundownSession[];  // Populated for D-Day mode
}
```

- **Pre-D-Day Mode**: The bar displays the 4 milestone nodes (`milestones`) with states:
  - `PAST` = filled green
  - `NOW` = pulsing gold
  - `UPCOMING` = hollow circle
  - Hover triggers 1-line tooltip; click opens `TimelineModal`.
- **D-Day Hero Transformation Mode**: Triggered automatically when `Date.now() >= YCR_DATE_MIDNIGHT`.
  - The timeline expands significantly from a simple top bar into the **primary visual hero focus of the page**.
  - It becomes an expanded live **Rundown Showcase stage** with prominent session cards, live time indicator ("HAPPENING NOW"), speaker badges, and stage/room locations.
  - The registration form steps down into a secondary role below the rundown (or displays "Registration Closed / Today's Live Event").

### 5.4 Checkout & Payment Response (`src/lib/contracts/payments.contract.ts`)
YCR registrations and marketplace orders trigger a Tripay checkout session *(HEART uses manual bank transfer, not Tripay)*:

```typescript
export interface CheckoutSessionResponse {
  orderCode: string;
  orderType: 'EVENT_TICKET' | 'MARKETPLACE' | 'DONATION';
  paymentStatus: 'PENDING' | 'PAID';
  amountTotalIdr: number;
  paymentMethod: string;
  qrImageUrl?: string;      // Populated when QRIS is selected
  vaNumber?: string;        // Populated when Virtual Account is selected
  snapToken?: string;       // Populated if using Midtrans Snap modal
  expiresAt: string;        // ISO8601 timestamp (15 mins from creation)
  ticketCode?: string;      // Populated once order status transitions to PAID
}
```

### 5.5 Backend Donations Contract (`src/lib/contracts/donations.contract.ts`)
*(Retained in codebase for Keane's backend use; not exposed as a standalone `/donate` page).*
```typescript
import { z } from 'zod';
import { WhatsappSchema, PaidMethodSchema } from './common.contract';

export const CreateDonationSchema = z.object({
  campaign: z.enum(['ycr', 'baksos']),
  amountIdr: z.number().int().positive(),
  donorName: z.string().min(3).max(100),
  donorEmail: z.email(),
  donorWhatsapp: WhatsappSchema,
  isAnonymous: z.boolean().default(false),
  message: z.string().max(280).optional(),
  paymentMethod: PaidMethodSchema,
});
export type CreateDonationInput = z.infer<typeof CreateDonationSchema>;
```

### 5.6 WhatsApp Ticket Claim Flow (`whatsapp-bot/` — Baileys, YCR Only)
- **Trigger**: After `orders.payment_status === 'PAID'` for **YCR** tickets, `PaymentModal` shows a **"Claim QR Ticket on WhatsApp"** link:
  `https://wa.me/${COMMITTEE_WHATSAPP_NUMBER}?text=CLAIM%20${orderCode}` *(HEART does not use Baileys — see 5.7).*
- **Why inbound-only**: User initiates the chat first, lowering ban risk vs cold blasting. Still use a **dedicated committee SIM** (unofficial API violates WhatsApp ToS).
- **Deployment**: Persistent Node.js worker in `whatsapp-bot/` hosted on **DigitalOcean $4/mo Basic Droplet (Singapore SGP1)** with PM2/Docker. **Cannot run on Vercel serverless.**
- **Verification & Reply**:
  1. Parse `CLAIM <ORDER_CODE>` from incoming message.
  2. Query Supabase (`service_role`): confirm `orders.payment_status === 'PAID'` **and** sender JID phone matches `orders.buyer_whatsapp` (normalized to `628...`) or a participant's `registrations.whatsapp`.
  3. For each matching row in `registrations` (handles both individual and multi-person YCR groups), generate a PNG QR buffer encoding the **exact** `ticket_code` (`TKT-<16-HEX>`).
  4. Reply with the labeled QR image(s) (`full_name`, event, tier) and set `whatsapp_sent_at = now()`.
- **Scanner compatibility**: Zero changes needed — `/admin/scan` calls `verify_and_checkin_ticket(p_ticket_code)` directly.
- **Fallback**: `PaymentModal` always shows/links the QR in-app on `PAID` so attendees are never stranded if the bot disconnects.

### 5.7 HEART Manual Transfer, Realtime Google Sheet Sync & Floating CP Button
- **Manual Transfer & Proof Upload**: HEART skips Tripay. The form displays `HEART_BANK_NAME`, `HEART_BANK_ACCOUNT` (+ 1-click Copy), and `HEART_BANK_HOLDER`. Visitors upload proof (`.jpg`, `.jpeg`, `.png`, `.pdf` only, max 5 MB) to private Supabase Storage bucket `payment-proofs` (RLS: upload allowed, read restricted to `is_committee()`).
- **Post-Submit**: Shows `"Menunggu verifikasi panitia"` + **"Join WhatsApp Group HEART"** (`HEART_WHATSAPP_GROUP_URL`). `/admin` remains view-only; committee verifies proofs in Supabase / Google Sheet.
- **Realtime Google Sheet Sync (`src/services/sheets.service.ts`)**: On every new HEART submission/transfer, the server action calls `appendHeartTransferToSheet` (`GOOGLE_SHEETS_WEBHOOK_URL`) appending `[timestamp, order_code, full_name, email, whatsapp, nim_or_institution, referral_source, payment_proof_path, status]` immediately (downloadable as CSV anytime).
- **Floating CP Button (`src/components/layout/FloatingCpButton.tsx`)**: Fixed bottom-right bubble mounted via `src/app/layout.tsx` on `/` and `/marketplace` (`"Ingin tanya? Bisa langsung contact CP kami yaa"`) linking to `https://wa.me/${CP_WHATSAPP_NUMBER}?text=...`.

---

## 6. Atomic Concurrency & RLS Rules (`Sean & Keane`)

1. **Atomic Group Registration & Quota Locking**:
   - For YCR registrations, frontend submits `members: Member[]` and `paymentMethod: PaidMethod`.
   - Backend RPC function (`register_ycr_group`) verifies quota availability using `SELECT quota_sold, quota_total FROM ticket_tiers WHERE ... FOR UPDATE`.
   - Atomically increments `quota_sold = quota_sold + array_length(members)` and inserts registration records linked to the newly generated `orders` record.
2. **Tiered Pricing Calculation (Server-Validated via Constants)**:
   - Price calculation on server enforces volume discounts matching `src/lib/constants.ts`:
     - 1–4 members: `PRICE_YCR_INDIVIDUAL_IDR` (Rp 150.000 / member)
     - 5–9 members: `DISCOUNT_TIER_5` (10% off $\rightarrow$ Rp 135.000 / member)
     - $\ge$ 10 members: `DISCOUNT_TIER_10` (20% off $\rightarrow$ Rp 120.000 / member)
   - Prevents client-side price tampering.
3. **HEART (Webinar) Manual Transfer**:
   - Fixed at `PRICE_WEBINAR_IDR` (Rp 50.000 / individual; no group buying).
   - Skips Tripay/payment gateway; uploads transfer proof (`.jpg`, `.jpeg`, `.png`, `.pdf` only, max 5 MB) to private Supabase Storage bucket `payment-proofs`, records `referral_source` & `payment_proof_path`, and appends a row to the live Google Sheet in realtime.
4. **Webhook Verification (`Keane`)**:
   - `POST /api/webhooks/payment/route.ts` verifies HMAC-SHA256 signature.
   - Transitions order status to `PAID`.
   - On payment confirmation, generates unique QR `ticket_code`s for all registered participants and updates `registrations.checkin_status = 'UNCHECKED'`.
5. **Row Level Security (RLS)**:
   - `events`, `event_milestones`, `event_sessions`: public `SELECT` where `is_published = true`.
   - `registrations`: `INSERT` via verified RPC; `SELECT` restricted to committee admin auth or verified `ticket_code`.
   - `payment_logs`: strictly restricted to `service_role`.
