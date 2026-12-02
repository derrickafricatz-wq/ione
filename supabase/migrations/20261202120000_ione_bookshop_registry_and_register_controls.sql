-- Central Authority-verified bookshop registry and configurable Registration Centre items.
alter table public.ione_app_banners
  add column if not exists register_items text[] not null
  default array['expert','sokoni-vendor','sokoni-rider','mama-food','mini-market','transport','bookshops']::text[];

create table if not exists public.ione_bookshop_registry (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  shop_name text not null check (char_length(shop_name) between 2 and 140),
  owner_name text not null check (char_length(owner_name) between 2 and 160),
  phone_number text not null check (char_length(phone_number) between 8 and 24),
  email text not null default '' check (char_length(email) <= 254),
  region text not null check (char_length(region) between 2 and 100),
  city text not null check (char_length(city) between 2 and 100),
  address text not null check (char_length(address) between 3 and 220),
  directions text not null default '' check (char_length(directions) <= 300),
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  authority_notes text not null default '' check (char_length(authority_notes) <= 2000),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ione_bookshop_registry_status_created_idx
  on public.ione_bookshop_registry(status, created_at desc);
create index if not exists ione_bookshop_registry_owner_idx
  on public.ione_bookshop_registry(owner_user_id, created_at desc);

alter table public.ione_bookshops
  add column if not exists registry_id uuid references public.ione_bookshop_registry(id) on delete set null;

alter table public.ione_bookshop_registry enable row level security;
revoke all on public.ione_bookshop_registry from anon, authenticated;
