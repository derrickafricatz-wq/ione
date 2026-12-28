alter table public.ione_sokoni_vendors
  add column if not exists market_name text,
  add column if not exists region text;

comment on column public.ione_sokoni_vendors.market_name is 'Vendor-entered name of the physical market/sokoni used as pickup context.';
comment on column public.ione_sokoni_vendors.region is 'Vendor-entered Tanzania region for their market location.';

insert into public.ione_sokoni_catalogue_categories (name, sort_order, is_active, updated_at)
select 'Mavazi na Viatu', 30, true, now()
where not exists (
  select 1 from public.ione_sokoni_catalogue_categories
  where lower(name) = lower('Mavazi na Viatu')
);
