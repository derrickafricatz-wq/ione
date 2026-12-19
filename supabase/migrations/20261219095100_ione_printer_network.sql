-- Authority-verified printing company directory for I|ONE authors.
create table if not exists public.ione_printer_registry (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  company_name text not null check (char_length(company_name) between 2 and 160),
  contact_name text not null check (char_length(contact_name) between 2 and 160),
  phone_number text not null check (char_length(phone_number) between 8 and 24),
  whatsapp_number text not null default '' check (char_length(whatsapp_number) <= 24),
  email text not null default '' check (char_length(email) <= 254),
  region text not null check (char_length(region) between 2 and 100),
  city text not null check (char_length(city) between 2 and 100),
  address text not null default '' check (char_length(address) <= 240),
  services text not null check (char_length(services) between 2 and 1200),
  minimum_quantity text not null default '' check (char_length(minimum_quantity) <= 120),
  delivery_available boolean not null default false,
  description text not null default '' check (char_length(description) <= 1200),
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  authority_notes text not null default '' check (char_length(authority_notes) <= 2000),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ione_printer_registry_status_name_idx
  on public.ione_printer_registry(status, company_name);
create index if not exists ione_printer_registry_owner_idx
  on public.ione_printer_registry(owner_user_id, created_at desc);
alter table public.ione_printer_registry enable row level security;
revoke all on public.ione_printer_registry from anon, authenticated;

alter table public.ione_app_banners
  add column if not exists register_items text[] not null default
  array['expert','sokoni-vendor','sokoni-rider','mama-food','mini-market','transport']::text[];
