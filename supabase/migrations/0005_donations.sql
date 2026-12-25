-- 0005 (Keane, BE-2): donations. Backend only for now; public donations will go through the
-- marketplace checkout later. A donation is a DONATION order plus this row, paid like any order.

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  campaign text not null check (campaign in ('ycr', 'baksos')),
  donor_name text not null,
  is_anonymous boolean not null default false,
  message text check (char_length(message) <= 280),
  created_at timestamptz not null default now()
);

-- No policies: service role only, like orders.
alter table public.donations enable row level security;
grant select, insert, update, delete on public.donations to service_role;

-- p_order: same keys as insert_pending_order (order_type is forced to DONATION).
-- p_donation keys: campaign, donor_name, is_anonymous, message.
create function public.create_donation(p_order jsonb, p_donation jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_order_id uuid;
begin
  v_order_id := public.insert_pending_order(p_order || '{"order_type": "DONATION"}'::jsonb);

  insert into public.order_items (order_id, description, quantity, unit_price_idr)
  values (v_order_id, format('Donation (%s)', p_donation->>'campaign'), 1, (p_order->>'amount_total_idr')::integer);

  insert into public.donations (order_id, campaign, donor_name, is_anonymous, message)
  values (
    v_order_id,
    p_donation->>'campaign',
    p_donation->>'donor_name',
    coalesce((p_donation->>'is_anonymous')::boolean, false),
    nullif(p_donation->>'message', '')
  );

  return v_order_id;
end;
$$;

revoke execute on function public.create_donation(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_donation(jsonb, jsonb) to service_role;
