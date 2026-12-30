# YCR ("The Highway") & KMK Events Platform (`ycr-website`)

Official repository for the **PDD Website Division** — **UKM Keluarga Mahasiswa Katolik (KMK) Universitas Ciputra**, powering **Youth Catholic Revival (YCR — "The Highway")**, **HEART (Webinar)**, **Ziarah**, and **Baksos**.

The web platform delivers a cohesive multi-page experience:
1. **Main Event Landing (`/`)**:
   - **Expanding Timeline Bar & D-Day Hero Centerpiece**: A pinned horizontal milestone bar (**Baksos**, **Ziarah**, **HEART**, **YCR**) that automatically expands on D-Day (`Date.now() >= YCR_DATE_MIDNIGHT`) into the **primary visual hero focus of the page** (an expanded live Rundown Showcase stage with prominent session cards, live time indicator, speakers, and room locations).
   - **Context-Aware Registration Form**: Dynamically switches between **HEART (Webinar)** first (before `YCR_OPENS_AT` — individual-only, optional referral field, manual bank transfer + `.jpg/.jpeg/.png/.pdf` proof upload max 5 MB to private Supabase Storage `payment-proofs`, post-submit WA Group link, realtime Google Sheet sync, no payment gateway/no Baileys bot) and **YCR** on/after `YCR_OPENS_AT` (Tripay checkout, individual/group toggles with volume discounts, Baileys WhatsApp QR claim on DigitalOcean $4/mo Droplet SGP1).
   - **Floating Contact Person (CP) Button**: Fixed bottom-right bubble on `/` and `/marketplace` linking directly to WhatsApp (`wa.me`) with the committee CP.
2. **Official Merchandise Store (`/marketplace`)**:
   - Dave's completed work is retained and active as a first-class page in this repository, featuring the official merchandise catalog, category filters, a persistent sliding Cart Drawer, and an integrated Payment Modal.
3. **Committee Operations (`/admin` & `/admin/scan`)**:
   - Role-protected **Admin Dashboard (`/admin`)** (view-only for HEART manual transfers + 1-click CSV export) and a mobile camera **QR Gate Scanner (`/admin/scan`)** for attendee check-in.

*Note on Donations*: Dedicated `/donate` route has been removed. Public donations will eventually merge into the marketplace checkout flow.

---

## 1. Team & Role Ownership

| Member | Role | Student Email | GitHub | Primary Track |
| :--- | :--- | :--- | :--- | :--- |
| **Gee** | **Coordinator** | `ssantoso04@student.ciputra.ac.id` | [@Gee123a](https://github.com/Gee123a) | Scope, schedule, shared constants (`src/lib/constants.ts`), contracts lock, staging deployment, releases |
| **Kenneth Jonathan Halim** (Ken) | **Frontend** (Next.js) | `kjonathan08@student.ciputra.ac.id` | [@Kiyono-kouji](https://github.com/Kiyono-kouji) | **Track FE-1**: Expanding Timeline Bar (`TimelineBar.tsx`, `TimelineModal.tsx`), D-Day Hero Rundown Showcase, Homepage Assembly (`/`), Site Layout & Floating CP Button |
| **Dave Tristian Nurcahyo** (Dave) | **Frontend** (Next.js) | `dtristian@student.ciputra.ac.id` | [@Dave03062006](https://github.com/Dave03062006) | **Track FE-2**: Context-Aware Registration Form (HEART Manual Transfer / YCR Tripay), Registration contract, Official Merch Store (`/marketplace`), Admin Dashboard & Gate Scanner |
| **Sean Lawton** (Sean) | **Backend** (Supabase) | `slawton01@student.ciputra.ac.id` | [@Sean-230](https://github.com/Sean-230) | **Track BE-1**: Schema & Migrations (`0001`, `0003`, `0004`, `0006`, `0007`), RLS Policies, Auth Guard (`src/proxy.ts`), HEART `payment-proofs` Storage, Timeline Service & API Route, Admin Queries *(PR #2 merged)* |
| **Keane Juan Suryanto** (Keane) | **Backend** (Supabase) | `ksuryanto@student.ciputra.ac.id` | [@Kenn-jpg](https://github.com/Kenn-jpg) | **Track BE-2**: Orders Engine, YCR & Merch Tripay Payments + HMAC Webhook, Backend Donations, Realtime Google Sheet Sync (HEART), Baileys WA QR Bot (`whatsapp-bot/`, YCR only) *(PR #3 merged)* |

---

## 2. Documentation Suite for Agent-Driven Development

Before writing code or prompting your AI coding assistant (Claude Code, Antigravity, Cursor, Windsurf), read these core documents:

1. **[AGENTS.md](./AGENTS.md) / [CLAUDE.md](./CLAUDE.md)** — Master AI rules, strict directory ownership boundaries (zero merge conflicts), and security guardrails.
2. **[docs/PLAYBOOK.md](./docs/PLAYBOOK.md)** — High-level architecture overview and parallel development playbook.
3. **[docs/PRD.md](./docs/PRD.md)** — Functional requirements for the Main Landing (Expanding Timeline, Paid Registration Form), Official Marketplace (`/marketplace`), and Admin Portal & Gate Scanner.
4. **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — System diagram, directory layout, PostgreSQL ERD, shared constants (`src/lib/constants.ts`), RLS rules, and shared Zod contracts (`src/lib/contracts/`).
5. **[docs/TECH_STACK.md](./docs/TECH_STACK.md)** — Next.js App Router + Supabase + Payment Gateway stack specifications.
6. **[docs/TEAM_WORKFLOW.md](./docs/TEAM_WORKFLOW.md)** — Tracks, integration order, branch prefixes, and ready-to-paste AI prompts per member.
7. **[docs/DESIGN.md](./docs/DESIGN.md)** — The "Sunlit Highway" design system (colours, fonts, motifs, components, accessibility) based on the official poster.

### Dedicated Member AI Plans (Zero-Token-Waste)
Each member has an isolated implementation plan:
- **Ken (FE-1)**: **[plan_ken.md](./plan_ken.md)** — Expanding Timeline Bar, nodes, modal, D-Day Hero Rundown Showcase, Homepage assembly, Floating CP Button.
- **Dave (FE-2)**: **[plan_dave.md](./plan_dave.md)** — HEART manual transfer (referral, rekening + proof upload, WA Group link) / YCR Tripay switching, group rows, Official Merch Store, Admin & Scanner.
- **Sean (BE-1)**: **[plan_sean.md](./plan_sean.md)** — Supabase Schema (`0001`, `0003`, `0004`, `0006`, `0007`), RLS, Auth Guard (`src/proxy.ts`), HEART `payment-proofs` bucket, Timeline API, Check-in RPC.
- **Keane (BE-2)**: **[plan_keane.md](./plan_keane.md)** — Orders Engine, YCR & Merch Tripay Payments + HMAC Webhook, Baileys WA QR Bot (YCR), Realtime Google Sheet Sync (HEART).

---

## 3. Quick Start & Development Commands

```bash
# 1. Clone repository
git clone https://github.com/Gee123a/ycr-website.git
cd ycr-website

# 2. Install dependencies
npm install

# 3. Environment configuration
cp .env.example .env.local

# 4. Start Next.js development server
npm run dev

# 5. Typecheck & linting before committing
npm run typecheck
npm run lint
```
