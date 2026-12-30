# AI Implementation Plan: Sean (Backend Track BE-1)

> **Instructions for AI**: You are the dedicated AI coding assistant for **Sean (Sean Lawton)**. Stay strictly within the scope and directory boundaries defined below. Do not read or modify files belonging to Ken, Dave, or Keane to minimize token waste and eliminate merge conflicts.

---

## 1. Identity & Scope Boundaries

- **Owner**: Sean Lawton (Sean)
- **Email**: `slawton01@student.ciputra.ac.id` | **GitHub**: [@Sean-230](https://github.com/Sean-230)
- **Branch Prefix**: `feat/be-sean-*`
- **Primary Deliverables**:
  1. Supabase PostgreSQL migrations for events, ticket tiers, registrations (with optional `nim_or_institution`), timeline milestones, and rundown sessions.
  2. Row Level Security (RLS) policies and Committee Admin authentication guard (`src/proxy.ts`, Next.js 16).
  3. Committee helper & QR check-in verification RPCs (`is_committee`, `verify_and_checkin_ticket`).
  4. Timeline data API endpoint (`src/app/api/timeline/route.ts`) returning `EventTimelineResponse` (milestones for pre-D-Day, detailed session rundown for the expanded D-Day hero centerpiece).
  5. Server Actions / query services for events, registrations, timeline data, and admin metrics.
  6. HEART manual transfer migration (`0007_heart_manual_and_wa.sql`): `referral_source`, `payment_proof_path`, `whatsapp_sent_at` + private `payment-proofs` Storage bucket.

### Allowed Files & Directories (READ & WRITE)
- `supabase/migrations/0001_events_and_tickets.sql`
- `supabase/migrations/0003_rls_and_rpcs.sql`
- `supabase/migrations/0004_event_timeline.sql`
- `supabase/migrations/0006_event_rundown.sql`
- `supabase/migrations/0007_heart_manual_and_wa.sql`
- `supabase/seed.sql`
- `src/lib/supabase/` (`client.ts`, `server.ts`, `admin.ts`)
- `src/proxy.ts` (Admin auth guard — Next.js 16)
- `src/app/api/timeline/route.ts` (Timeline API endpoint)
- `src/services/events.service.ts`
- `src/services/registrations.service.ts`
- `src/services/timeline.service.ts`
- `src/services/admin.service.ts`

### Strictly Forbidden (DO NOT READ OR MODIFY)
- `src/app/(public)/**`, `src/app/marketplace/**`, `src/app/admin/**` *(Owned by Ken & Dave)*
- `src/components/**` *(Owned by Ken & Dave)*
- `supabase/migrations/0002_*`, `0005_*` *(Owned by Keane — Marketplace & Orders)*
- `src/services/orders.service.ts`, `src/services/payments.service.ts`, `src/app/api/webhooks/**` *(Owned by Keane)*

### Context Files to Read (Minimal Token Load)
1. `src/lib/constants.ts` (Single source of truth for dates and pricing)
2. `src/lib/contracts/timeline.contract.ts` (`TimelineMilestone`, `RundownSession`, `EventTimelineResponse`)
3. `src/lib/contracts/registration.contract.ts` (Registration data contracts: MemberSchema with optional `nimOrInstitution`, HEART manual transfer & Paid YCR schemas)
4. `src/lib/contracts/events.contract.ts`
5. `docs/ARCHITECTURE.md` (Sections 3, 4, 5 & 6: Database Schema ERD, RLS matrix, and RPC patterns)

---

## 2. Step-by-Step Task Checklist

> **PR #2 merged on `main` (`ec5c3ca`)** — core schema, RLS, check-in RPC, Supabase clients, admin guard (`src/proxy.ts`), `/admin/login`, `admin.service.ts`, and `registrations.service.ts` are done.

- [x] **Task 1: Supabase SSR Clients & Auth Guard (`src/lib/supabase/`, `src/proxy.ts`, `/admin/login`) — [DONE]**
  - [x] `client.ts`, `server.ts`, `admin.ts`, `src/proxy.ts` protecting `/admin/**`, and `/admin/login` page + action.

- [x] **Task 2: Events & Tickets Migration (`0001_events_and_tickets.sql`) — [DONE]**
  - [x] `events`, `ticket_tiers`, and `registrations` tables with optional `nim_or_institution` and `ticket_code` unique index.

- [x] **Task 3: Row Level Security & Check-In RPC (`0003_rls_and_rpcs.sql`) — [DONE]**
  - [x] RLS policies + atomic `verify_and_checkin_ticket(p_ticket_code)` RPC (`UNCHECKED` → `CHECKED_IN`, returns `ALREADY_CHECKED_IN` / `NOT_FOUND`).

- [x] **Task 4: Timeline & Rundown Migrations (`0004_event_timeline.sql`, `0006_event_rundown.sql`) — [DONE]**
  - [x] `event_milestones` and `event_sessions` tables created.

- [ ] **Task 5: Timeline Data API Route & Service (`src/app/api/timeline/route.ts`, `src/services/timeline.service.ts`)**
  - [ ] Implement `src/services/timeline.service.ts` to query chronological milestones and rundown sessions from Supabase.
  - [ ] Implement `src/app/api/timeline/route.ts` (`GET /api/timeline`) returning `EventTimelineResponse` (cache with `revalidate = 60`s).

- [x] **Task 6: Core Admin & Registration Services (`src/services/`) — [DONE]**
  - [x] `registrations.service.ts` (wraps `verify_and_checkin_ticket`) and `admin.service.ts` (dashboard KPIs/tables).

- [ ] **Task 7: HEART Manual Transfer Columns, Storage Bucket & WA Tracking (`0007_heart_manual_and_wa.sql`)**
  - [ ] Add nullable columns on `public.registrations`: `referral_source text`, `payment_proof_path text`, and `whatsapp_sent_at timestamptz`.
  - [ ] Create private Supabase Storage bucket `payment-proofs` (`file_size_limit = 5242880`, allowed MIME types: `image/jpeg`, `image/png`, `application/pdf`).
  - [ ] Add Storage RLS policies: allow HEART proof upload, restrict `SELECT` / signed URL access strictly to `public.is_committee()`.

---

## 3. Pre-Merge Verification
```bash
npx supabase db reset --local   # Migrations must apply cleanly
npm run db:types                # Auto-generate TypeScript definitions
npm run typecheck               # Must compile with 0 errors
```
