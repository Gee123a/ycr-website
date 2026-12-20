-- 0001 (Sean, BE-1): events, ticket tiers and registrations.
-- Keane's 0002 registers people through these tables (it reads ticket_tiers.name / quota_* and
-- inserts registrations), so column names here must stay in step with it.
-- RLS and policies live in 0003; this file is structure plus the reference rows the app needs.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('baksos', 'ziarah', 'webinar', 'ycr')),
  title text not null,
  description text,
  event_date timestamptz not null,
  venue text,
  banner_url text,
  is_active boolean not null default true
);

create table public.ticket_tiers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  price_idr integer not null check (price_idr >= 0),
  quota_total integer not null check (quota_total >= 0),
  quota_sold integer not null default 0,
  unique (event_id, name),
  check (quota_sold >= 0 and quota_sold <= quota_total)
);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id),
  ticket_tier_id uuid not null references public.ticket_tiers (id),
  -- orders is created in Keane's 0002; 0003 adds the foreign key once that table exists.
  order_id uuid,
  full_name text not null,
  email text not null,
  whatsapp text not null,
  nim_or_institution text, -- optional
  registration_type text not null default 'INDIVIDUAL' check (registration_type in ('INDIVIDUAL', 'GROUP')),
  -- Null until the order is PAID; the payment webhook (Keane) fills it in.
  ticket_code text unique,
  checkin_status text not null default 'UNCHECKED' check (checkin_status in ('UNCHECKED', 'CHECKED_IN')),
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  check ((checkin_status = 'CHECKED_IN') = (checked_in_at is not null))
);

-- events.slug and registrations.ticket_code are already indexed by their unique constraints.
create index registrations_email_idx on public.registrations (email);
create index registrations_event_idx on public.registrations (event_id);
create index registrations_order_idx on public.registrations (order_id);

-- Reference rows. Keane's RPC looks tiers up by (event slug, tier name), so these names are fixed.
-- PLACEHOLDER dates, venues and quotas: confirm with Gee before launch. Prices match src/lib/constants.ts.
insert into public.events (slug, title, event_date, venue) values
  ('baksos',  'Baksos',  '2026-11-14T08:00:00+07:00', 'TBA'),
  ('ziarah',  'Ziarah',  '2026-11-28T06:00:00+07:00', 'TBA'),
  ('webinar', 'Webinar', '2026-12-12T13:00:00+07:00', 'Online'),
  ('ycr',     'YCR',     '2027-01-24T07:00:00+07:00', 'TBA')
on conflict (slug) do nothing;

insert into public.ticket_tiers (event_id, name, price_idr, quota_total)
select e.id, t.name, t.price_idr, t.quota_total
  from (values
    ('webinar', 'Webinar',      50000,  300),
    ('ycr',     'YCR Standard', 150000, 500),
    ('ycr',     'YCR Group',    150000, 500)
  ) as t (slug, name, price_idr, quota_total)
  join public.events e on e.slug = t.slug
on conflict (event_id, name) do nothing;
