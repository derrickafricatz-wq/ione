-- Central Authority Press-managed Sokoni product catalogue.
-- Existing vendor listings are retained; catalogue links are additive.
create table if not exists public.ione_sokoni_catalogue_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists ione_sokoni_catalogue_categories_name_uq
  on public.ione_sokoni_catalogue_categories (lower(btrim(name)));

create table if not exists public.ione_sokoni_catalogue_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.ione_sokoni_catalogue_categories(id) on delete restrict,
  product_name text not null check (char_length(btrim(product_name)) between 2 and 140),
  description text not null default '',
  photo_path text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists ione_sokoni_catalogue_items_category_name_uq
  on public.ione_sokoni_catalogue_items (category_id, lower(btrim(product_name)));
create index if not exists ione_sokoni_catalogue_items_active_idx
  on public.ione_sokoni_catalogue_items (is_active, category_id, sort_order, product_name);

alter table public.ione_sokoni_products
  add column if not exists catalog_item_id uuid references public.ione_sokoni_catalogue_items(id) on delete restrict,
  add column if not exists catalog_selected boolean not null default false;
create unique index if not exists ione_sokoni_products_vendor_catalog_item_uq
  on public.ione_sokoni_products (vendor_id, catalog_item_id)
  where catalog_item_id is not null;
create index if not exists ione_sokoni_products_catalog_selected_idx
  on public.ione_sokoni_products (catalog_item_id, catalog_selected, available);

alter table public.ione_sokoni_catalogue_categories enable row level security;
alter table public.ione_sokoni_catalogue_items enable row level security;
revoke all on public.ione_sokoni_catalogue_categories from anon, authenticated;
revoke all on public.ione_sokoni_catalogue_items from anon, authenticated;
grant all on public.ione_sokoni_catalogue_categories to service_role;
grant all on public.ione_sokoni_catalogue_items to service_role;
grant select, insert, update, delete on public.ione_sokoni_products to service_role;

create or replace function public.ione_sokoni_apply_catalogue(
  p_vendor_id uuid,
  p_user_id uuid,
  p_items jsonb
) returns integer
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_item record;
  v_catalog public.ione_sokoni_catalogue_items%rowtype;
  v_count integer := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 200 then
    raise exception 'Invalid catalogue selection';
  end if;

  for v_item in
    select * from jsonb_to_recordset(p_items)
      as x(catalog_item_id uuid, price_tzs integer, unit_name text, stock_quantity numeric)
  loop
    if v_item.price_tzs is null or v_item.price_tzs < 1
       or v_item.unit_name is null or char_length(btrim(v_item.unit_name)) < 1
       or char_length(btrim(v_item.unit_name)) > 40
       or v_item.stock_quantity is null or v_item.stock_quantity < 0
       or v_item.stock_quantity > 100000000 then
      raise exception 'Invalid seller price, unit, or stock';
    end if;

    select * into v_catalog
      from public.ione_sokoni_catalogue_items
      where id = v_item.catalog_item_id and is_active = true;
    if not found then
      raise exception 'A selected catalogue item is no longer active';
    end if;

    insert into public.ione_sokoni_products (
      vendor_id, user_id, catalog_item_id, catalog_selected,
      product_name, description, price_tzs, unit_name, stock_quantity,
      photo_path, available, updated_at
    ) values (
      p_vendor_id, p_user_id, v_catalog.id, true,
      v_catalog.product_name, v_catalog.description, v_item.price_tzs,
      btrim(v_item.unit_name), v_item.stock_quantity, v_catalog.photo_path,
      v_item.stock_quantity > 0, now()
    )
    on conflict (vendor_id, catalog_item_id) where catalog_item_id is not null
    do update set
      catalog_selected = true,
      product_name = excluded.product_name,
      description = excluded.description,
      price_tzs = excluded.price_tzs,
      unit_name = excluded.unit_name,
      stock_quantity = excluded.stock_quantity,
      photo_path = excluded.photo_path,
      available = excluded.available,
      updated_at = now();
    v_count := v_count + 1;
  end loop;

  update public.ione_sokoni_products p
    set catalog_selected = false,
        available = false,
        updated_at = now()
    where p.vendor_id = p_vendor_id
      and p.catalog_item_id is not null
      and p.catalog_selected = true
      and not exists (
        select 1 from jsonb_to_recordset(p_items)
          as x(catalog_item_id uuid)
        where x.catalog_item_id = p.catalog_item_id
      );

  return v_count;
end;
$$;
revoke all on function public.ione_sokoni_apply_catalogue(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.ione_sokoni_apply_catalogue(uuid, uuid, jsonb) to service_role;
