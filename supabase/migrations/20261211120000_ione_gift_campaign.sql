create table if not exists public.ione_gift_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'I|ONE Gift Campaign',
  message text not null default 'Use I|ONE and you could be our next gift winner!',
  image_urls text[] not null default '{}',
  show_sokoni boolean not null default true,
  show_ride_hailing boolean not null default true,
  is_active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.ione_gift_entries (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('sokoni','mama_chakula','mini_market','ride_hailing')),
  source_id uuid not null,
  campaign_id uuid references public.ione_gift_campaigns(id) on delete set null,
  customer_user_id uuid,
  customer_name text not null,
  customer_phone text not null,
  location text,
  destination text,
  entry_status text not null default 'eligible' check (entry_status in ('eligible','winner','not_selected')),
  sms_status text not null default 'pending' check (sms_status in ('pending','queued','failed','skipped')),
  created_at timestamptz not null default now(),
  unique(source_type,source_id)
);

create index if not exists ione_gift_entries_created_at_idx on public.ione_gift_entries(created_at desc);
create index if not exists ione_gift_entries_campaign_idx on public.ione_gift_entries(campaign_id,created_at desc);
alter table public.ione_gift_campaigns enable row level security;
alter table public.ione_gift_entries enable row level security;

drop policy if exists "Active gift campaigns are public" on public.ione_gift_campaigns;
drop policy if exists "Public can read active IONE gift campaigns" on public.ione_gift_campaigns;
create policy "Active gift campaigns are public" on public.ione_gift_campaigns
for select to anon, authenticated
using (is_active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));

revoke all on public.ione_gift_campaigns from anon, authenticated;
grant select on public.ione_gift_campaigns to anon, authenticated;
revoke all on public.ione_gift_entries from anon, authenticated;
grant all on public.ione_gift_campaigns, public.ione_gift_entries to service_role;

create or replace function public.ione_record_gift_entry(
  p_source_type text,
  p_source_id uuid,
  p_customer_user_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_location text default null,
  p_destination text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_campaign public.ione_gift_campaigns%rowtype;
  v_entry public.ione_gift_entries%rowtype;
begin
  if p_source_type not in ('sokoni','mama_chakula','mini_market','ride_hailing') then
    raise exception 'Unsupported gift entry source';
  end if;
  select * into v_campaign from public.ione_gift_campaigns
  where is_active = true
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
    and case when p_source_type = 'ride_hailing' then show_ride_hailing else show_sokoni end
  order by updated_at desc limit 1;
  if not found then return jsonb_build_object('created', false, 'reason', 'no_active_campaign'); end if;

  insert into public.ione_gift_entries(
    source_type,source_id,campaign_id,customer_user_id,customer_name,customer_phone,location,destination
  ) values (
    p_source_type,p_source_id,v_campaign.id,p_customer_user_id,
    left(coalesce(nullif(trim(p_customer_name),''),'I|ONE customer'),120),
    left(coalesce(trim(p_customer_phone),''),40),
    left(nullif(trim(coalesce(p_location,'')),''),300),
    left(nullif(trim(coalesce(p_destination,'')),''),300)
  ) on conflict (source_type,source_id) do nothing returning * into v_entry;

  if not found then return jsonb_build_object('created', false, 'reason', 'already_recorded'); end if;
  return jsonb_build_object('created',true,'entry_id',v_entry.id,'campaign_id',v_campaign.id,
    'campaign_title',v_campaign.title,'customer_name',v_entry.customer_name,
    'customer_phone',v_entry.customer_phone,'location',v_entry.location,'destination',v_entry.destination);
end;
$$;

revoke all on function public.ione_record_gift_entry(text,uuid,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.ione_record_gift_entry(text,uuid,uuid,text,text,text,text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ione-gift-campaigns','ione-gift-campaigns',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
