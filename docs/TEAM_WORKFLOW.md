# TEAM_WORKFLOW.md — AI-Assisted Development Playbook (Gee, Ken, Dave, Sean, Keane)

> **How to use this file**: Each member of the PDD Website division has an isolated track, branch prefix, and ready-to-copy AI prompt. Paste your prompt into Claude Code / Antigravity / Cursor. Your agent must first read `AGENTS.md`, `docs/PRD.md`, and `docs/ARCHITECTURE.md` (and `docs/DESIGN.md` for UI work) to ensure seamless integration on the first try.

---

## 1. Team Tracks & Parallel Workstreams

| Track | Member | Branch Prefix | Primary Deliverables |
| :--- | :--- | :--- | :--- |
| **Coordination** | **Gee** | `chore/gee-*` | 1. Agent rules, project scope, schedule, docs, and config<br>2. Next.js + Supabase scaffold, shared constants (`src/lib/constants.ts`), and shared contracts lock<br>3. Staging deployment, end-to-end testing, and release management |
| **Track FE-1 (Timeline Bar, D-Day Hero & Homepage)** | **Ken** (Kenneth Jonathan Halim) | `feat/fe-ken-*` | 1. **Sticky Timeline Bar** (`TimelineBar.tsx`): Pinned top bar connecting milestone nodes (Baksos $\rightarrow$ Ziarah $\rightarrow$ HEART $\rightarrow$ YCR) with `PAST`, `NOW`, `UPCOMING` states<br>2. **Timeline Modal** (`TimelineModal.tsx`): Detail popup on node click and hover tooltip<br>3. **D-Day Hero Transformation**: On D-Day (`Date.now() >= YCR_DATE_MIDNIGHT` via `src/lib/constants.ts`), timeline expands significantly into the **primary visual hero focus of the page** (live Rundown Showcase stage)<br>4. **Homepage Assembly** (`/`), Site Layout & **Floating CP Button** (`FloatingCpButton.tsx` on `/` and `/marketplace` linking to `wa.me`) |
| **Track FE-2 (Registration Form, Marketplace & Admin)** | **Dave** (Dave Tristian Nurcahyo) | `feat/fe-dave-*` | 1. **Registration Contract** (`src/lib/contracts/registration.contract.ts`): `MemberSchema` (optional `nimOrInstitution`), `CreateHeartRegistrationSchema` (manual transfer + optional `referralSource` + `paymentProofPath`), and paid YCR schemas (`PaidMethodSchema`)<br>2. **Context-Aware Registration Form** (`RegistrationForm.tsx`): Switches between **HEART** manual transfer (before `YCR_OPENS_AT` — individual-only, rekening + Copy, `.jpg/.jpeg/.png/.pdf` proof upload max 5 MB, WA Group link, no gateway) and **YCR** Tripay form (on/after `YCR_OPENS_AT`)<br>3. **YCR Group Registration & WA Claim**: Individual vs Group toggle, live tiered pricing via `src/lib/constants.ts` (1–4: Rp 150k, 5–9: 10% off, $\ge$10: 20% off), and `PaymentModal` `CLAIM <ORDER_CODE>` WA link + in-app QR fallback<br>4. **Official Marketplace Store** (`/marketplace`): *Retained and active first-class page*<br>5. **Committee Admin & Gate Scanner** (`/admin`, `/admin/scan`): *Complete* (view-only for HEART manual transfers + 1-click CSV export)<br>6. **Cleanup**: `/donate` route & components *deleted* |
| **Track BE-1 (Schema, Auth, Events & Timeline)** | **Sean** (Sean Lawton) | `feat/be-sean-*` | *(PR #2 merged on `main` `ec5c3ca`)*<br>1. PostgreSQL migrations (`0001`, `0003`, `0004`, `0006`) for `events`, `event_milestones`, `event_sessions`, and `registrations` — *done*<br>2. Supabase SSR clients (`client.ts`, `server.ts`, `admin.ts`) & `/admin` auth guard (`src/proxy.ts`) — *done*<br>3. Check-in RPC (`verify_and_checkin_ticket`) & `admin.service.ts` — *done*<br>4. Timeline service & API route: `GET /api/timeline` (`src/app/api/timeline/route.ts`) — *pending*<br>5. HEART migration (`0007_heart_manual_and_wa.sql`): `referral_source`, `payment_proof_path`, `whatsapp_sent_at` + private `payment-proofs` Storage bucket — *pending* |
| **Track BE-2 (Orders, Payments, WA Bot & Sheets)** | **Keane** (Keane Juan Suryanto) | `feat/be-keane-*` | *(PR #3 merged on `main` `7ea0990`)*<br>1. Migrations (`0002`, `0005`), `orders.service.ts`, `payments.service.ts` (Tripay for YCR & `/marketplace`), `donations.service.ts`, and idempotent HMAC webhook (`POST /api/webhooks/payment`) — *done* (live Tripay keys pending)<br>2. **Baileys WhatsApp Ticket Bot** (`whatsapp-bot/`, deployed on DigitalOcean $4/mo Droplet SGP1): YCR main event only, inbound `CLAIM <ORDER_CODE>` → QR PNG(s) — *pending*<br>3. **Realtime Google Sheets Sync**: Auto-append every new HEART transfer + all fields via `GOOGLE_SHEETS_WEBHOOK_URL` — *pending* |

---

## 2. Step-by-Step Integration Order (Zero Blockers)

```mermaid
flowchart TD
    S0["Phase 0 (Gee): Scaffold + shared constants (src/lib/constants.ts) + shared contracts lock (src/lib/contracts/)"]
    S0 --> FE1["Ken (FE-1): Expanding Timeline Bar, D-Day Hero, Homepage & Floating CP Button"]
    S0 --> FE2["Dave (FE-2): HEART Manual Transfer + YCR Tripay Reg Form (Marketplace & Admin complete)"]
    S0 --> BE1["Sean (BE-1): Schema (PR #2 merged), Timeline API & 0007 HEART payment-proofs bucket"]
    S0 --> BE2["Keane (BE-2): Orders & Tripay Webhook (PR #3 merged), Baileys YCR Bot & HEART Sheet Sync"]
    BE1 --> GEN["Run `npm run db:types` -> commit src/types/database.types.ts"]
    BE2 --> GEN
    FE1 --> INT["Phase 2: Wire up mock calls in FE to Sean & Keane's live backend services"]
    FE2 --> INT
    GEN --> INT
    INT --> QA["Phase 3: End-to-end validation, hardening, go-live (Gee)"]
```

1. **Contract Lock (Phase 0)**: Shared constants in `src/lib/constants.ts` and contracts in `src/lib/contracts/` define the single source of truth and API boundaries before implementation.
2. **Parallel Build (Phase 1)**:
   - **Ken** builds the Expanding Timeline Bar, D-Day Hero Showcase, Homepage assembly, and Floating CP Button.
   - **Dave** builds the Context-Aware Registration Form (HEART manual transfer + proof upload + referral field + WA Group link; YCR Tripay + group rows + WA QR claim) and preserves `/marketplace`, `/admin` (view-only for HEART proofs), and `/admin/scan`.
   - **Sean & Keane** ship database migrations (`0001`–`0006` merged via PR #2/#3), `0007` HEART Storage bucket, Timeline API, Baileys WA bot (YCR, DigitalOcean SGP1), and realtime Google Sheets sync (HEART).
3. **Wire-Up (Phase 2)**: Replace mock data with Supabase services. Because both frontend and backend adhere to `src/lib/contracts/` and `src/lib/constants.ts`, TypeScript guarantees type safety.
4. **Testing & Hardening (Phase 3)**: Verify gate scanning on mobile, payment webhooks in sandbox, and responsive layout across mobile and desktop.

---

## 3. Ready-to-Paste AI Prompts per Member

### For Ken — Frontend (Expanding Timeline Bar, D-Day Hero Showcase, Homepage & Floating CP Button)
```text
Read AGENTS.md, plan_ken.md, docs/PRD.md and docs/ARCHITECTURE.md first. Follow all ownership rules.
I am Ken (Frontend Track FE-1). Stay inside my assigned paths:
- src/components/timeline/ (TimelineBar.tsx, TimelineModal.tsx, mock-timeline.ts)
- src/components/layout/ (SiteHeader.tsx, SiteFooter.tsx, FloatingCpButton.tsx)
- src/app/layout.tsx (mount FloatingCpButton gated to / and /marketplace)
- src/app/(public)/page.tsx

My deliverables:
1. Sticky Timeline Bar (Pre-D-Day): Full-width horizontal bar pinned at top of the page (Baksos, Ziarah, HEART, YCR) with PAST/NOW/UPCOMING states, hover tooltip, and TimelineModal on click.
2. D-Day Hero Centerpiece: When Date.now() >= YCR_DATE_MIDNIGHT (from src/lib/constants.ts), expand into the primary live Rundown Showcase stage.
3. Homepage Assembly (/): Mount Dave's live <RegistrationForm /> in place of the wireframe placeholder and wire to Sean's GET /api/timeline.
4. Floating CP Button (src/components/layout/FloatingCpButton.tsx): Fixed bottom-right bubble on / and /marketplace ("Ingin tanya? Bisa langsung contact CP kami yaa") linking to https://wa.me/${CP_WHATSAPP_NUMBER}?text=...
Use design tokens from src/app/tokens.css (Sunlit Highway theme). Mobile-first, min 44x44px touch targets.
```

### For Dave — Frontend (HEART Manual Transfer, YCR Tripay Form, Marketplace & Admin)
```text
Read AGENTS.md, plan_dave.md, docs/PRD.md and docs/ARCHITECTURE.md first. Follow all ownership rules.
I am Dave (Frontend Track FE-2). Stay inside my assigned paths:
- src/components/registration/ (RegistrationForm.tsx, WebinarForm.tsx, YcrForm.tsx, PriceSummary.tsx)
- src/lib/contracts/registration.contract.ts
- src/app/marketplace/ and src/components/marketplace/ (ACTIVE first-class merch store)
- src/app/admin/ and src/components/admin/ (Complete — view-only for HEART manual transfers + 1-click CSV export)
- src/app/mock-registration.ts

Remaining deliverables (PR #2 & PR #3 are merged on main):
1. Update src/lib/constants.ts placeholders (coordinate with Gee): push YCR_OPENS_AT forward so HEART shows first, add HEART_BANK_NAME, HEART_BANK_ACCOUNT, HEART_BANK_HOLDER, HEART_WHATSAPP_GROUP_URL, CP_WHATSAPP_NUMBER.
2. Update src/lib/contracts/registration.contract.ts: add CreateHeartRegistrationSchema (member, optional referralSource, paymentProofPath — no paymentMethod).
3. Convert WebinarForm.tsx → HEART Manual Transfer (Individual only, NO Tripay):
   - Rename UI copy from Webinar → HEART.
   - Add optional single text field referralSource ("Tahu HEART dari siapa? (Nama & Divisi panitia / sumber lain)").
   - Show bank rekening card + 1-click Copy at bottom.
   - Add proof upload accepting ONLY .jpg, .jpeg, .png, .pdf (max 5 MB) → upload to private Supabase Storage bucket payment-proofs.
   - Post-submit: show "Menunggu verifikasi panitia" + "Join WhatsApp Group HEART" link (NO Baileys bot for HEART).
4. YCR Form & PaymentModal: keep Tripay + Individual/Group volume discounts; on PAID add "Claim QR Ticket on WhatsApp" (wa.me?text=CLAIM%20<ORDER_CODE>) + in-app QR fallback.
5. Wire frontend handlers to live Supabase + Tripay (YCR & /marketplace). Keep /admin view-only for HEART proofs.
```

### For Sean — Backend (Schema, Auth Guard, Timeline API & HEART Storage)
```text
Read AGENTS.md, plan_sean.md, docs/PRD.md and docs/ARCHITECTURE.md first. Follow all ownership rules.
I am Sean (Backend Track BE-1). Stay inside my assigned paths:
- supabase/migrations/ (0001, 0003, 0004, 0006, 0007)
- src/lib/supabase/ (client.ts, server.ts, admin.ts)
- src/proxy.ts (Next.js 16 auth guard)
- src/services/events.service.ts, src/services/registrations.service.ts, src/services/timeline.service.ts, src/services/admin.service.ts
- src/app/api/timeline/route.ts

PR #2 is already merged on main (0001, 0003, 0004, 0006, src/proxy.ts, /admin/login, registrations.service.ts, admin.service.ts).
Remaining deliverables:
1. Implement src/services/timeline.service.ts and GET /api/timeline (revalidate = 60s) returning EventTimelineResponse.
2. Add migration 0007_heart_manual_and_wa.sql:
   - Nullable columns on registrations: referral_source text, payment_proof_path text, whatsapp_sent_at timestamptz.
   - Private Supabase Storage bucket payment-proofs (max 5 MB, MIME: image/jpeg, image/png, application/pdf).
   - Storage RLS: allow HEART proof upload; restrict SELECT / signed URLs to public.is_committee().
```

### For Keane — Backend (Orders, YCR/Merch Tripay, Baileys WA Bot & Realtime Google Sheet)
```text
Read AGENTS.md, plan_keane.md, docs/PRD.md and docs/ARCHITECTURE.md first. Follow all ownership rules.
I am Keane (Backend Track BE-2). Stay inside my assigned paths:
- supabase/migrations/ (0002, 0005)
- src/services/orders.service.ts, src/services/donations.service.ts, src/services/payments.service.ts, src/services/sheets.service.ts
- src/app/api/webhooks/payment/route.ts
- whatsapp-bot/ (index.ts, package.json, .env.example)

PR #3 is already merged on main (0002, 0005, orders.service.ts, payments.service.ts, donations.service.ts, POST /api/webhooks/payment).
Remaining deliverables:
1. Wire live Tripay merchant credentials (YCR & /marketplace only — HEART uses manual bank transfer, not Tripay).
2. Build whatsapp-bot/ (YCR main event ONLY — not HEART) using @whiskeysockets/baileys + qrcode, deployed on DigitalOcean $4/mo Basic Droplet (Singapore SGP1):
   - Listen for inbound CLAIM <ORDER_CODE>, verify orders.payment_status === 'PAID' + sender phone in Supabase (service_role), reply with QR PNG(s) encoding registrations.ticket_code, and set whatsapp_sent_at = now().
3. Add realtime Google Sheets sync in src/services/sheets.service.ts (GOOGLE_SHEETS_WEBHOOK_URL) appending all fields + referral_source + payment_proof_path + status on every new HEART submission.
```

---

## 4. Git & Contribution Rules

1. **One branch per task**, named with member prefix (`feat/fe-ken-*`, `feat/fe-dave-*`, `feat/be-sean-*`, `feat/be-keane-*`). Never commit directly to `main`.
2. **Strict file boundary compliance**: Operate strictly within assigned directories.
3. **Pre-merge validation**:
   - Run `npm run typecheck`, `npm run lint`, and `npm run build` locally before merging.
   - If database migrations were created, run `npm run db:types` and include updated types in the branch.
4. **No AI attribution** in commit messages or pull request descriptions.
5. **Environment Secrets**: Keep service role keys and payment secrets strictly on the server; never expose them with `NEXT_PUBLIC_`.
