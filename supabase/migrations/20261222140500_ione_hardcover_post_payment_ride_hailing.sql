alter table public.ione_hardcover_orders
  add column if not exists collection_requested_at timestamptz,
  add column if not exists sms_collection_status text;

create table if not exists public.ione_hardcover_delivery_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.ione_hardcover_orders(id) on delete restrict,
  customer_id uuid not null,
  driver_id uuid not null references public.ione_transport_drivers(id) on delete restrict,
  driver_user_id uuid not null,
  service_type text not null check (service_type in ('boda','bajaji')),
  customer_name text not null,
  customer_phone text not null,
  delivery_region text not null,
  delivery_city text not null,
  delivery_area text not null,
  house_number text not null,
  delivery_note text not null default '',
  status text not null default 'requested' check (status in ('requested','accepted','collected','delivered','cancelled')),
  sms_driver_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ione_hardcover_delivery_driver_idx
  on public.ione_hardcover_delivery_requests(driver_id,created_at desc);
alter table public.ione_hardcover_delivery_requests enable row level security;
revoke all on public.ione_hardcover_delivery_requests from anon,authenticated;
grant all on public.ione_hardcover_delivery_requests to service_role;
