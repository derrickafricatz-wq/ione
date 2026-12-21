create or replace function public.ione_add_hardcover_stock(p_bookshop_id uuid, p_author_id uuid, p_quantity integer)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare changed integer;
begin
  if p_quantity is null or p_quantity < 1 or p_quantity > 10000 then return false; end if;
  update public.ione_bookshops
    set stock_quantity = stock_quantity + p_quantity,
        available_stock = available_stock + p_quantity,
        updated_at = now()
    where id = p_bookshop_id and author_id = p_author_id;
  get diagnostics changed = row_count;
  return changed = 1;
end; $$;
revoke all on function public.ione_add_hardcover_stock(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.ione_add_hardcover_stock(uuid, uuid, integer) to service_role;