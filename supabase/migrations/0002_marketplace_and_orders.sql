-- 0002 (Keane, BE-2): merch catalog, orders, payment logs and the order RPCs.
-- Depends on Sean's 0001 for events, ticket_tiers and registrations (used only inside function bodies,
-- so this file applies on its own; the event RPCs work once 0001 is in).
-- Every function here is for the service role only: the Next.js server calls them after it has
-- validated the input and priced the order from src/lib/constants.ts.

create extension if not exists pgcrypto with schema extensions;

-- Catalog ------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('MERCH', 'FNB', 'BUNDLE')),
  price_idr integer not null check (price_idr > 0),
  stock_available integer not null default 0 check (stock_available >= 0),
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  label text not null,
  sort_order integer not null default 0,
  unique (product_id, label)
);

-- Orders -------------------------------------------------------------------

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  order_type text not null check (order_type in ('EVENT_TICKET', 'MARKETPLACE', 'DONATION')),
  buyer_name text not null,
  buyer_email text not null,
  buyer_whatsapp text not null,
  amount_subtotal_idr integer not null check (amount_subtotal_idr >= 0),
  amount_discount_idr integer not null default 0 check (amount_discount_idr >= 0),
  amount_total_idr integer not null check (amount_total_idr > 0),
  payment_method text not null check (payment_method in ('QRIS', 'BCAVA', 'BRIVA', 'BNIVA', 'MANDIRIVA')),
  payment_reference text unique,
  payment_qr_or_va text,
  payment_status text not null default 'PENDING' check (payment_status in ('PENDING', 'PAID', 'EXPIRED', 'FAILED')),
  expires_at timestamptz not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check (amount_total_idr = amount_subtotal_idr - amount_discount_idr)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id), -- null for ticket and donation lines
  variant_label text,
  description text not null,
  quantity integer not null check (quantity > 0),
  unit_price_idr integer not null check (unit_price_idr >= 0)
);

create index order_items_order_id_idx on public.order_items (order_id);

create table public.payment_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders (id), -- null when the callback names an unknown order
  raw_payload jsonb not null,
  signature_header text,
  is_valid_signature boolean not null,
  received_at timestamptz not null default now()
);

create index payment_logs_order_id_idx on public.payment_logs (order_id);

-- 0003 adds this link only when orders already exists, so add it here for databases where 0003 ran first.
do $$
begin
  if to_regclass('public.registrations') is not null
     and not exists (select 1 from pg_constraint where conname = 'registrations_order_id_fkey') then
    alter table public.registrations
      add constraint registrations_order_id_fkey foreign key (order_id) references public.orders (id);
  end if;
end $$;

-- RLS: the catalog is public; orders and logs have no policies, so only the service role reaches them.
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_logs enable row level security;

create policy "Active products are public" on public.products
  for select using (is_active);

create policy "Variants of active products are public" on public.product_variants
  for select using (exists (select 1 from public.products p where p.id = product_id and p.is_active));

-- Supabase no longer grants access to new tables by default, so say it here.
grant select on public.products, public.product_variants to anon, authenticated;
grant select, insert, update, delete on
  public.products, public.product_variants, public.orders, public.order_items, public.payment_logs
to service_role;

-- Order RPCs ---------------------------------------------------------------

-- p_order keys: order_code, order_type, buyer_name, buyer_email, buyer_whatsapp,
-- amount_subtotal_idr, amount_discount_idr, amount_total_idr, payment_method, expires_at.
create function public.insert_pending_order(p_order jsonb)
returns uuid
language sql
set search_path = ''
as $$
  insert into public.orders (
    order_code, order_type, buyer_name, buyer_email, buyer_whatsapp,
    amount_subtotal_idr, amount_discount_idr, amount_total_idr, payment_method, expires_at
  ) values (
    p_order->>'order_code', p_order->>'order_type', p_order->>'buyer_name', p_order->>'buyer_email',
    p_order->>'buyer_whatsapp', (p_order->>'amount_subtotal_idr')::integer,
    (p_order->>'amount_discount_idr')::integer, (p_order->>'amount_total_idr')::integer,
    p_order->>'payment_method', (p_order->>'expires_at')::timestamptz
  )
  returning id;
$$;

-- Webinar and YCR (one member or a group): locks the tier, checks quota, reserves the seats and
-- creates the PENDING order with one registration per member. Ticket codes come on PAID.
create function public.register_ycr_group(
  p_event_slug text,
  p_tier_name text,
  p_order jsonb,
  p_members jsonb
)
returns uuid
language plpgsql
security definer -- writes Sean's tables without depending on their grants; only service_role may call it
set search_path = ''
as $$
declare
  v_count integer := jsonb_array_length(p_members);
  v_tier_id uuid;
  v_event_id uuid;
  v_seats_left integer;
  v_order_id uuid;
begin
  if v_count < 1 then
    raise exception 'NO_MEMBERS';
  end if;

  select t.id, t.event_id, t.quota_total - t.quota_sold
    into v_tier_id, v_event_id, v_seats_left
    from public.ticket_tiers t
    join public.events e on e.id = t.event_id
   where e.slug = p_event_slug and t.name = p_tier_name
     for update of t;

  if not found then
    raise exception 'TIER_NOT_FOUND';
  end if;
  if v_seats_left < v_count then
    raise exception 'SOLD_OUT';
  end if;

  update public.ticket_tiers set quota_sold = quota_sold + v_count where id = v_tier_id;

  v_order_id := public.insert_pending_order(p_order);

  insert into public.order_items (order_id, description, quantity, unit_price_idr)
  values (
    v_order_id,
    format('%s registration (%s pax)', p_tier_name, v_count),
    v_count,
    (p_order->>'amount_total_idr')::integer / v_count
  );

  insert into public.registrations (
    event_id, ticket_tier_id, order_id, full_name, email, whatsapp,
    nim_or_institution, registration_type, checkin_status
  )
  select v_event_id, v_tier_id, v_order_id, m->>'fullName', m->>'email', m->>'whatsapp',
         nullif(m->>'nimOrInstitution', ''),
         case when v_count > 1 then 'GROUP' else 'INDIVIDUAL' end,
         'UNCHECKED'
    from jsonb_array_elements(p_members) m;

  return v_order_id;
end;
$$;

-- Merch: prices come from the products table, never from the client. Stock is reserved now and
-- given back if the payment expires or fails. Returns the order id, total and the priced lines.
-- p_items: [{ productId, variantLabel?, quantity }]
create function public.create_marketplace_order(p_order jsonb, p_items jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_item record;
  v_product record;
  v_total integer := 0;
  v_lines jsonb := '[]'::jsonb;
  v_order_id uuid;
begin
  -- Lock in a fixed order so two carts with the same products cannot deadlock.
  for v_item in
    select (x->>'productId')::uuid as product_id, nullif(x->>'variantLabel', '') as variant_label,
           (x->>'quantity')::integer as quantity
      from jsonb_array_elements(p_items) x
     order by 1
  loop
    select id, name, price_idr, stock_available into v_product
      from public.products
     where id = v_item.product_id and is_active
       for update;

    if not found or v_product.stock_available < v_item.quantity or v_item.quantity < 1 then
      raise exception 'SOLD_OUT';
    end if;
    if v_item.variant_label is not null and not exists (
      select 1 from public.product_variants
       where product_id = v_item.product_id and label = v_item.variant_label
    ) then
      raise exception 'UNKNOWN_VARIANT';
    end if;

    update public.products set stock_available = stock_available - v_item.quantity
     where id = v_item.product_id;

    v_total := v_total + v_product.price_idr * v_item.quantity;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_item.product_id,
      'variant_label', v_item.variant_label,
      'name', v_product.name || coalesce(' (' || v_item.variant_label || ')', ''),
      'price', v_product.price_idr,
      'quantity', v_item.quantity
    );
  end loop;

  if v_total = 0 then
    raise exception 'EMPTY_CART';
  end if;

  v_order_id := public.insert_pending_order(p_order || jsonb_build_object(
    'order_type', 'MARKETPLACE',
    'amount_subtotal_idr', v_total,
    'amount_discount_idr', 0,
    'amount_total_idr', v_total
  ));

  insert into public.order_items (order_id, product_id, variant_label, description, quantity, unit_price_idr)
  select v_order_id, (l->>'product_id')::uuid, l->>'variant_label', l->>'name',
         (l->>'quantity')::integer, (l->>'price')::integer
    from jsonb_array_elements(v_lines) l;

  return jsonb_build_object('order_id', v_order_id, 'total', v_total, 'items', v_lines);
end;
$$;

-- Called by the payment webhook after the signature checks out. Idempotent: an order that is no
-- longer PENDING is left alone, so repeated callbacks never issue a second set of tickets.
create function public.apply_payment_status(p_order_code text, p_reference text, p_status text)
returns text
language plpgsql
security definer -- same reason as register_ycr_group
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  if p_status not in ('PAID', 'EXPIRED', 'FAILED') then
    return 'IGNORED';
  end if;

  select * into v_order from public.orders where order_code = p_order_code for update;

  if not found then
    return 'NOT_FOUND';
  end if;
  if v_order.payment_reference is distinct from p_reference then
    return 'REFERENCE_MISMATCH';
  end if;
  if v_order.payment_status <> 'PENDING' then
    return 'ALREADY_' || v_order.payment_status;
  end if;

  if p_status = 'PAID' then
    update public.orders set payment_status = 'PAID', paid_at = now() where id = v_order.id;

    if v_order.order_type = 'EVENT_TICKET' then
      update public.registrations
         set ticket_code = 'TKT-' || upper(encode(extensions.gen_random_bytes(8), 'hex'))
       where order_id = v_order.id and ticket_code is null;
    end if;
  else
    update public.orders set payment_status = p_status where id = v_order.id;

    -- Give back what the order was holding.
    if v_order.order_type = 'EVENT_TICKET' then
      update public.ticket_tiers t
         set quota_sold = t.quota_sold - r.seats
        from (
          select ticket_tier_id, count(*)::integer as seats
            from public.registrations where order_id = v_order.id
           group by ticket_tier_id
        ) r
       where t.id = r.ticket_tier_id;
    elsif v_order.order_type = 'MARKETPLACE' then
      update public.products p
         set stock_available = p.stock_available + i.quantity
        from (
          select product_id, sum(quantity)::integer as quantity
            from public.order_items where order_id = v_order.id and product_id is not null
           group by product_id
        ) i
       where p.id = i.product_id;
    end if;
  end if;

  return p_status;
end;
$$;

-- Logs every callback, valid or not, linked to the order when the code matches one.
create function public.log_payment_callback(
  p_order_code text,
  p_payload jsonb,
  p_signature text,
  p_is_valid boolean
)
returns void
language sql
set search_path = ''
as $$
  insert into public.payment_logs (order_id, raw_payload, signature_header, is_valid_signature)
  values ((select id from public.orders where order_code = p_order_code), p_payload, p_signature, p_is_valid);
$$;

revoke execute on function
  public.insert_pending_order(jsonb),
  public.register_ycr_group(text, text, jsonb, jsonb),
  public.create_marketplace_order(jsonb, jsonb),
  public.apply_payment_status(text, text, text),
  public.log_payment_callback(text, jsonb, text, boolean)
from public, anon, authenticated;

grant execute on function
  public.insert_pending_order(jsonb),
  public.register_ycr_group(text, text, jsonb, jsonb),
  public.create_marketplace_order(jsonb, jsonb),
  public.apply_payment_status(text, text, text),
  public.log_payment_callback(text, jsonb, text, boolean)
to service_role;
