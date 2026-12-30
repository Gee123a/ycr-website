# AI Implementation Plan: Ken (Frontend Track FE-1)

> **Instructions for AI**: You are the dedicated AI coding assistant for **Ken (Kenneth Jonathan Halim)**. Stay strictly within the scope and directory boundaries defined below. Do not read or modify files belonging to Dave, Sean, or Keane to minimize token waste and eliminate merge conflicts.

---

## 1. Identity & Scope Boundaries

- **Owner**: Kenneth Jonathan Halim (Ken)
- **Email**: `kjonathan08@student.ciputra.ac.id` | **GitHub**: [@Kiyono-kouji](https://github.com/Kiyono-kouji)
- **Branch Prefix**: `feat/fe-ken-*`
- **Primary Deliverables**:
  1. Sticky Timeline Bar (`src/components/timeline/TimelineBar.tsx`): full-width horizontal progress bar sticky at top of page, milestone nodes (Baksos, Ziarah, HEART, YCR), node states (PAST, NOW, UPCOMING), hover tooltips.
  2. **D-Day Hero Centerpiece Transformation**: On D-Day (`Date.now() >= YCR_DATE_MIDNIGHT` via `src/lib/constants.ts`), the timeline expands significantly from a simple top bar into the **primary visual hero focus of the page** (an expanded live Rundown Showcase stage with prominent session cards, live time indicator, speakers, and room locations). The registration form steps down into a secondary role (or displays "Registration Closed / Today's Live Event").
  3. Milestone & Rundown Details Modal (`src/components/timeline/TimelineModal.tsx`): opened on node click to show full event/session details.
  4. Mock Timeline data provider (`src/components/timeline/mock-timeline.ts`) adhering to `TimelineMilestone` and `RundownSession` contracts until Sean wires Supabase.
  5. Homepage assembly (`src/app/(public)/page.tsx`): mounting the Expanding Timeline / D-Day Hero stage at top and Dave's `RegistrationForm` below.
  6. Shared shell, navbar, footer & Floating Contact Person (CP) button (`SiteHeader.tsx`, `SiteFooter.tsx`, `FloatingCpButton.tsx` on `/` and `/marketplace`).

### Allowed Files & Directories (READ & WRITE)
- `src/app/layout.tsx` (Root layout — mount `FloatingCpButton` for `/` and `/marketplace`)
- `src/app/(public)/page.tsx` (Homepage assembly)
- `src/components/timeline/` (`TimelineBar.tsx`, `TimelineModal.tsx`, `mock-timeline.ts`, etc.)
- `src/components/layout/` (Shared shell, navbar, footer, `FloatingCpButton.tsx`)
- `src/components/ui/` (Shared UI primitives)

### Strictly Forbidden (DO NOT READ OR MODIFY)
- `src/app/marketplace/**`, `src/app/admin/**` *(Owned by Dave)*
- `src/components/marketplace/**`, `src/components/admin/**`, `src/components/registration/**` *(Owned by Dave)*
- `supabase/**` *(Owned by Sean & Keane)*
- `src/services/**`, `src/app/api/**` *(Owned by Sean & Keane)*

### Context Files to Read (Minimal Token Load)
1. `src/lib/constants.ts` (Single source of truth: `YCR_DATE_MIDNIGHT`, `YCR_OPENS_AT`)
2. `src/lib/contracts/timeline.contract.ts` (`TimelineMilestone`, `RundownSession`, `EventTimelineResponse`)
3. `src/components/registration/RegistrationForm.tsx` (Dave's registration form component for homepage assembly)
4. `src/app/tokens.css` (Sunlit Highway CSS design tokens)
5. `docs/DESIGN.md` (Design system guidelines: Lilita One headings, Nunito body)

---

## 2. Step-by-Step Task Checklist

- [x] **Task 1: Sticky Timeline Bar & D-Day Hero Expansion (`src/components/timeline/TimelineBar.tsx`) — [Lofi DONE, API Wiring Pending]**
  - [x] Implement full-width horizontal progress bar component sticky at the top of the viewport (`sticky top-0 z-40`).
  - [x] Render milestone nodes in chronological order: Baksos, Ziarah, HEART, YCR.
  - [x] Support three distinct visual node states (`PAST`, `NOW`, `UPCOMING`).
  - [x] Hover tooltip (`title` / date label) and D-Day Hero Expansion preview toggle (`Date.now() >= YCR_DATE_MIDNIGHT`).
  - [x] Connect to mock data in `src/components/timeline/mock-timeline.ts`.
  - [ ] Replace `[Lofi Wireframe]` copy/labels with final polished UI and wire to Sean's `/api/timeline` endpoint once ready.

- [x] **Task 2: Milestone & Rundown Details Modal (`src/components/timeline/TimelineModal.tsx`) — [DONE]**
  - [x] Click interaction: Clicking any milestone or rundown node opens a responsive detail modal.
  - [x] Display full event/session information: title, description, speaker/facilitator, location, and schedule.
  - [x] Modal UX: Accessible backdrop overlay, Esc key close handler, and mobile-friendly dismiss button.

- [x] **Task 3: Mock Timeline Data (`src/components/timeline/mock-timeline.ts`) — [DONE]**
  - [x] Define mock milestones and rundown sessions adhering strictly to `timeline.contract.ts`.
  - [x] Export helper functions (`isDDay`, `formatShortDate`, `formatTimeRange`) using `src/lib/constants.ts`.

- [ ] **Task 4: Homepage Assembly (`src/app/(public)/page.tsx`) — [Lofi Wireframe DONE, Integration & Assets Pending]**
  - [x] Build lofi wireframe layout mounting `SiteHeader`, `TimelineBar`, journey overview cards, registration preview slot, and `SiteFooter`.
  - [x] Fix `cacheComponents` `Date.now()` prerender issue cleanly.
  - [ ] Mount Dave's live `<RegistrationForm />` (`src/components/registration/RegistrationForm.tsx`) in place of the wireframe `#register` placeholder.
  - [ ] Export official assets from Canva `MASDES_The Highway` (Slides 1 & 12) into `public/brand/` and replace wireframe placeholders.
  - [ ] Update placeholder copywriting, event dates, and rundown details once confirmed by the committee.

- [ ] **Task 5: Shared Shell, Navbar, Footer & Floating CP Button (`src/components/layout/`)**
  - [x] Build `SiteHeader.tsx` and `SiteFooter.tsx` with active navigation links (`/` and `/marketplace`) and `44x44px` mobile tap targets.
  - [ ] Replace text/initial logo placeholders with official Universitas Ciputra, KMK, and The Highway emblems from Canva `MASDES_The Highway` (Slide 2).
  - [ ] Build `FloatingCpButton.tsx`: fixed bottom-right floating bubble mounted via `src/app/layout.tsx` and visible only on `/` and `/marketplace` (`"Ingin tanya? Bisa langsung contact CP kami yaa"`) linking directly to `https://wa.me/${CP_WHATSAPP_NUMBER}?text=...` (from `src/lib/constants.ts`).
  - [ ] Rename `"Webinar"` display copy in homepage/timeline labels to **`HEART`** (individual webinar event).

---

## 3. Pre-Merge Verification
```bash
npm run typecheck    # Must pass with 0 errors
npm run lint         # Must pass with 0 warnings
```
