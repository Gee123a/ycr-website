-- 0004 (Sean, BE-1): timeline milestones for the pre-D-Day bar (Baksos -> Ziarah -> Webinar -> YCR).
-- The PAST / NOW / UPCOMING state is not stored; the timeline service works it out from the dates.

create table public.event_milestones (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  check (ends_at is null or ends_at >= starts_at)
);

create index event_milestones_order_idx on public.event_milestones (sort_order, starts_at);

-- PLACEHOLDER copy and dates: they follow the events seeded in 0001.
insert into public.event_milestones (event_id, title, description, starts_at, sort_order)
select e.id, e.title, m.description, e.event_date, m.sort_order
  from (values
    ('baksos',  'Social service run by the committee.',                     1),
    ('ziarah',  'Pilgrimage before the main event.',                        2),
    ('webinar', 'Pre-event webinar.',                                       3),
    ('ycr',     'The Highway: the main event day.',                         4)
  ) as m (slug, description, sort_order)
  join public.events e on e.slug = m.slug
 where not exists (select 1 from public.event_milestones x where x.event_id = e.id);

alter table public.event_milestones enable row level security;

create policy event_milestones_public_read on public.event_milestones
  for select to anon, authenticated using (is_published);

-- is_committee() comes from 0003, which sorts before this file.
create policy event_milestones_committee_all on public.event_milestones
  for all to authenticated using (public.is_committee()) with check (public.is_committee());
