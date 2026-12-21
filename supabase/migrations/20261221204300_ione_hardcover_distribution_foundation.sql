alter table public.heavens_books
  add column if not exists hardcover_enabled boolean not null default false,
  add column if not exists hardcover_price_tzs bigint,
  add column if not exists hardcover_updated_at timestamptz;

alter table public.ione_bookshops
  add column if not exists stock_quantity integer not null default 0,
  add column if not exists available_stock integer not null default 0,
  add column if not exists updated_by_author_at timestamptz;

create table if not exists public.ione_hardcover_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  book_id uuid not null references public.heavens_books(id) on delete restrict,
  bookshop_id uuid not null references public.ione_bookshops(id) on delete restrict,
  registry_id uuid references public.ione_bookshop_registry(id) on delete set null,
  author_id uuid not null,
  customer_id uuid not null,
  customer_name text not null,
  customer_phone text not null,
  delivery_method text not null check (delivery_method in ('collection','delivery')),
  delivery_fee_tzs bigint not null default 0 check (delivery_fee_tzs >= 0),
  delivery_region text not null default '',
  delivery_city text not null default '',
  delivery_area text not null default '',
  delivery_address text not null default '',
  delivery_note text not null default '',
  quantity integer not null default 1 check (quantity between 1 and 50),
  unit_price_tzs bigint not null check (unit_price_tzs > 0),
  books_total_tzs bigint not null check (books_total_tzs > 0),
  total_amount_tzs bigint not null check (total_amount_tzs > 0),
  collection_fee_tzs bigint not null default 0,
  distributable_tzs bigint not null default 0,
  author_share_tzs bigint not null default 0,
  bookshop_share_tzs bigint not null default 0,
  platform_share_tzs bigint not null default 0,
  payment_provider text not null default 'FastLipa',
  payment_reference text,
  payment_transaction_id text,
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','cancelled','failed','refunded')),
  fulfillment_status text not null default 'awaiting_payment' check (fulfillment_status in ('awaiting_payment','paid','accepted','preparing','ready','dispatched','completed','cancelled','refunded')),
  paid_at timestamptz,
  fulfilled_at timestamptz,
  sms_shop_status text,
  sms_author_status text,
  sms_customer_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ione_hardcover_orders_author_idx on public.ione_hardcover_orders(author_id, created_at desc);
create index if not exists ione_hardcover_orders_shop_idx on public.ione_hardcover_orders(bookshop_id, created_at desc);
create index if not exists ione_hardcover_orders_customer_idx on public.ione_hardcover_orders(customer_id, created_at desc);
create index if not exists ione_hardcover_orders_payment_ref_idx on public.ione_hardcover_orders(payment_reference);

create table if not exists public.ione_hardcover_earnings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.ione_hardcover_orders(id) on delete restrict,
  book_id uuid not null references public.heavens_books(id) on delete restrict,
  recipient_type text not null check (recipient_type in ('author','bookshop','platform')),
  recipient_id uuid,
  gross_share_tzs bigint not null check (gross_share_tzs >= 0),
  payout_fee_tzs bigint not null default 0,
  net_paid_tzs bigint not null default 0,
  status text not null default 'held' check (status in ('held','available','processing','paid','reversed')),
  payout_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(order_id, recipient_type)
);
create index if not exists ione_hardcover_earnings_recipient_idx on public.ione_hardcover_earnings(recipient_type, recipient_id, status, created_at desc);

create table if not exists public.ione_hardcover_payouts (
  id uuid primary key default gen_random_uuid(),
  recipient_type text not null check (recipient_type in ('author','bookshop')),
  recipient_id uuid not null,
  recipient_name text not null,
  recipient_phone text not null,
  recipient_network text not null,
  gross_amount_tzs bigint not null check (gross_amount_tzs > 0),
  payout_fee_tzs bigint not null default 2000,
  net_amount_tzs bigint not null check (net_amount_tzs >= 0),
  payout_reference text not null unique,
  provider_transaction_id text,
  status text not null default 'pending' check (status in ('pending','completed','failed','reversed')),
  provider_response jsonb not null default '{}'::jsonb,
  requested_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists ione_hardcover_payouts_recipient_idx on public.ione_hardcover_payouts(recipient_type, recipient_id, requested_at desc);

alter table public.ione_hardcover_orders enable row level security;
alter table public.ione_hardcover_earnings enable row level security;
alter table public.ione_hardcover_payouts enable row level security;
revoke all on public.ione_hardcover_orders from anon, authenticated;
revoke all on public.ione_hardcover_earnings from anon, authenticated;
revoke all on public.ione_hardcover_payouts from anon, authenticated;
grant all on public.ione_hardcover_orders to service_role;
grant all on public.ione_hardcover_earnings to service_role;
grant all on public.ione_hardcover_payouts to service_role;