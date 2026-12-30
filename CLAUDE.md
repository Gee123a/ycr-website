# CLAUDE.md — YCR ("The Highway") & KMK Web Platform

> See [AGENTS.md](./AGENTS.md) for master AI agent rules, directory boundaries, and coding guardrails.
> See [docs/PRD.md](./docs/PRD.md) for product requirements across the main event landing, official marketplace, and admin portal.
> See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for system design, database schema, and contracts.
> See [docs/DESIGN.md](./docs/DESIGN.md) for the "Sunlit Highway" design system tokens.
> See [docs/TEAM_WORKFLOW.md](./docs/TEAM_WORKFLOW.md) for role-specific prompts and branch workflows.
> See [docs/TECH_STACK.md](./docs/TECH_STACK.md) for library specifications and versions.

## Quick Team Ownership
- **Gee** (Coordinator): Scope, schedule, constants, contracts, staging deployment, releases (`chore/gee-*`)
- **Ken** (Frontend FE-1): Sticky Timeline Bar, D-Day Hero, Homepage Assembly, Site Layout & Floating CP Button (`feat/fe-ken-*`)
- **Dave** (Frontend FE-2): Context-Aware Registration Form (HEART Manual Transfer / YCR Tripay), Official Marketplace (`/marketplace`), Admin Dashboard & Scanner (`feat/fe-dave-*`)
- **Sean** (Backend BE-1): Migrations (`0001`, `0003`, `0004`, `0006`, `0007`), RLS, Auth Guard (`src/proxy.ts`), HEART `payment-proofs` Storage, Timeline Service & Admin Queries (`feat/be-sean-*`, PR #2 merged)
- **Keane** (Backend BE-2): Orders Engine, YCR & Merch Tripay Payments + HMAC Webhook, Realtime Google Sheet Sync (HEART), Baileys WhatsApp QR Bot (YCR only, DigitalOcean $4/mo Droplet SGP1) (`feat/be-keane-*`, PR #3 merged)

## Core Rule
All frontend-backend interaction must conform to Zod schemas in `src/lib/contracts/` and generated types in `src/types/database.types.ts`. All UI components must use design tokens from `src/app/tokens.css` (`docs/DESIGN.md`).
