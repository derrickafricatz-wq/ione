alter table public.ione_hardcover_earnings drop constraint if exists ione_hardcover_earnings_status_check;
alter table public.ione_hardcover_earnings add constraint ione_hardcover_earnings_status_check check (status in ('held','available','processing','paid','reversed'));
alter table public.ione_hardcover_earnings alter column status set default 'held';

create or replace function public.ione_reserve_hardcover_stock(p_bookshop_id uuid, p_quantity integer)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare changed integer;
begin
  if p_quantity is null or p_quantity < 1 or p_quantity > 50 then return false; end if;
  update public.ione_bookshops set available_stock = available_stock - p_quantity, updated_at = now()
    where id = p_bookshop_id and is_active = true and available_stock >= p_quantity;
  get diagnostics changed = row_count;
  return changed = 1;
end; $$;

create or replace function public.ione_release_hardcover_stock(p_bookshop_id uuid, p_quantity integer)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare changed integer;
begin
  if p_quantity is null or p_quantity < 1 or p_quantity > 50 then return false; end if;
  update public.ione_bookshops set available_stock = least(stock_quantity, available_stock + p_quantity), updated_at = now()
    where id = p_bookshop_id;
  get diagnostics changed = row_count;
  return changed = 1;
end; $$;
revoke all on function public.ione_reserve_hardcover_stock(uuid, integer) from public, anon, authenticated;
revoke all on function public.ione_release_hardcover_stock(uuid, integer) from public, anon, authenticated;
grant execute on function public.ione_reserve_hardcover_stock(uuid, integer) to service_role;
grant execute on function public.ione_release_hardcover_stock(uuid, integer) to service_role;