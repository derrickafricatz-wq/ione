create table if not exists public.ione_bookshop_sms_settings (
  id boolean primary key default true check (id = true),
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.ione_bookshop_sms_settings (id, enabled)
values (true, false)
on conflict (id) do nothing;
alter table public.ione_bookshop_sms_settings enable row level security;
revoke all on table public.ione_bookshop_sms_settings from public, anon, authenticated;
grant all on table public.ione_bookshop_sms_settings to service_role;
