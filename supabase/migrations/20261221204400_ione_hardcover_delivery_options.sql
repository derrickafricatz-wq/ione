alter table public.ione_bookshops
  add column if not exists delivery_fee_tzs bigint not null default 0 check (delivery_fee_tzs >= 0),
  add column if not exists accepts_delivery boolean not null default false;
alter table public.ione_hardcover_orders
  add column if not exists delivery_net_tzs bigint not null default 0;