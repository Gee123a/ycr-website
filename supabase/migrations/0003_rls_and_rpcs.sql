-- 0003 (Sean, BE-1): row level security and the gate check-in RPC.
-- Runs after Keane's 0002 (orders exist), but guards for it so it still applies on its own.
-- Registration and quota locking belong to Keane's register_ycr_group; there is no second writer here.

-- Committee = an authenticated user whose app_metadata.role is 'committee'.
-- Set it from the Supabase dashboard / service role only (app_metadata is not user-editable).
-- src/middleware.ts must check the same claim.
create function public.is_committee()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'committee'
$$;

-- RLS for event_milestones and event_sessions is in 0004 and 0006, next to their tables.

-- Registrations -> orders link (orders is Keane's table from 0002).
do $$
begin
  if to_regclass('public.orders') is not null
     and not exists (select 1 from pg_constraint where conname = 'registrations_order_id_fkey') then
    alter table public.registrations
      add constraint registrations_order_id_fkey foreign key (order_id) references public.orders (id);
  end if;
end $$;

alter table public.events enable row level security;
alter table public.ticket_tiers enable row level security;
alter table public.registrations enable row level security;

-- Public reads: only what is switched on.
create policy events_public_read on public.events
  for select to anon, authenticated using (is_active);

create policy ticket_tiers_public_read on public.ticket_tiers
  for select to anon, authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.is_active));

-- Registrations hold personal data: committee read only. Inserts and payment updates go through
-- Keane's service-role RPCs (which bypass RLS); there is deliberately no anon policy.
create policy registrations_committee_read on public.registrations
  for select to authenticated using (public.is_committee());

-- Committee also needs to see everything, including unpublished / inactive rows.
create policy events_committee_all on public.events
  for all to authenticated using (public.is_committee()) with check (public.is_committee());
create policy ticket_tiers_committee_all on public.ticket_tiers
  for all to authenticated using (public.is_committee()) with check (public.is_committee());

-- Gate scan. One UPDATE flips UNCHECKED -> CHECKED_IN, so two scanners hitting the same
-- ticket cannot both succeed. Result matches CheckInResult in admin.contract.ts.
create function public.verify_and_checkin_ticket(p_ticket_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reg public.registrations;
  v_event_slug text;
  v_tier_name text;
  v_already boolean := false;
begin
  if not public.is_committee() then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  update public.registrations
     set checkin_status = 'CHECKED_IN', checked_in_at = now()
   where ticket_code = trim(p_ticket_code) and checkin_status = 'UNCHECKED'
  returning * into v_reg;

  if not found then
    select * into v_reg from public.registrations where ticket_code = trim(p_ticket_code);
    if not found then
      return jsonb_build_object('status', 'NOT_FOUND');
    end if;
    v_already := true;
  end if;

  select e.slug, t.name into v_event_slug, v_tier_name
    from public.events e, public.ticket_tiers t
   where e.id = v_reg.event_id and t.id = v_reg.ticket_tier_id;

  return jsonb_build_object(
    'status', case when v_already then 'ALREADY_CHECKED_IN' else 'CHECKED_IN' end,
    'fullName', v_reg.full_name,
    'eventSlug', v_event_slug,
    'tierName', v_tier_name,
    'checkedInAt', v_reg.checked_in_at
  );
end;
$$;

revoke all on function public.verify_and_checkin_ticket(text) from public, anon;
grant execute on function public.verify_and_checkin_ticket(text) to authenticated;
