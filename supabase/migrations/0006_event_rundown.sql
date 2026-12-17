-- 0006 (Sean, BE-1): the D-Day rundown, shown as session cards in Ken's expanded hero.
-- The rundown shape is still tentative (see timeline.contract.ts), so the seed is PLACEHOLDER content.

create table public.event_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  title text not null,
  speaker text,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  check (ends_at > starts_at)
);

create index event_sessions_order_idx on public.event_sessions (event_id, sort_order, starts_at);

insert into public.event_sessions (event_id, title, speaker, location, starts_at, ends_at, sort_order)
select e.id, s.title, s.speaker, s.location,
       ((e.event_date at time zone 'Asia/Jakarta')::date + s.start_t) at time zone 'Asia/Jakarta',
       ((e.event_date at time zone 'Asia/Jakarta')::date + s.end_t) at time zone 'Asia/Jakarta',
       s.sort_order
  from public.events e
  cross join (values
    ('Registration & opening', null,       'Main hall',  time '07:00', time '08:00', 1),
    ('Opening ceremony',       'TBA',       'Main hall',  time '08:00', time '09:00', 2),
    ('Keynote',                'TBA',       'Main hall',  time '09:00', time '10:30', 3),
    ('Workshops',              'TBA',       'Rooms A-C',  time '10:45', time '12:00', 4),
    ('Lunch break',            null,        'Foyer',      time '12:00', time '13:00', 5),
    ('Panel discussion',       'TBA',       'Main hall',  time '13:00', time '14:30', 6),
    ('Closing',                'TBA',       'Main hall',  time '14:30', time '15:30', 7)
  ) as s (title, speaker, location, start_t, end_t, sort_order)
 where e.slug = 'ycr'
   and not exists (select 1 from public.event_sessions x where x.event_id = e.id);

alter table public.event_sessions enable row level security;

create policy event_sessions_public_read on public.event_sessions
  for select to anon, authenticated using (is_published);

-- is_committee() comes from 0003, which sorts before this file.
create policy event_sessions_committee_all on public.event_sessions
  for all to authenticated using (public.is_committee()) with check (public.is_committee());
