-- Unified paid-book receipt and recovery support for FastLipa.
-- Manual receipts keep their existing workflow. FastLipa receipts are created only
-- after the provider confirms COMPLETED and the order is already marked paid.

alter table public.book_orders
  add column if not exists payment_phone text;

alter table public.ione_book_receipts
  drop constraint if exists ione_book_receipts_payment_method_check;
alter table public.ione_book_receipts
  add constraint ione_book_receipts_payment_method_check
  check (payment_method in ('Manual', 'BLMPay', 'FastLipa'));

create or replace function public.ione_finalize_fastlipa_book_order(
  p_order_id uuid,
  p_receipt_number text,
  p_recovery_code text,
  p_recovery_hash text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.book_orders%rowtype;
  v_receipt public.ione_book_receipts%rowtype;
begin
  select * into v_order
  from public.book_orders
  where id = p_order_id
  for update;

  if not found or coalesce(v_order.payment_provider, '') <> 'FastLipa' then
    raise exception 'FastLipa book order not found';
  end if;
  if lower(coalesce(v_order.status, '')) not in ('paid', 'completed') or v_order.paid_at is null then
    raise exception 'FastLipa payment is not confirmed';
  end if;
  if v_order.customer_id is null then
    raise exception 'Book buyer account is missing';
  end if;

  select * into v_receipt
  from public.ione_book_receipts
  where order_id = v_order.id;

  if found then
    return jsonb_build_object(
      'success', true,
      'receipt_number', v_receipt.receipt_number,
      'buyer_name', coalesce(v_receipt.buyer_name, 'Book customer'),
      'buyer_phone', coalesce(v_receipt.buyer_phone, ''),
      'amount_tzs', v_receipt.amount_tzs,
      'paid_at', v_receipt.paid_at,
      'recovery_code', v_receipt.recovery_code
    );
  end if;

  if p_receipt_number is null or length(trim(p_receipt_number)) < 8
     or p_recovery_code is null or p_recovery_code !~ '^[A-HJ-NP-Z2-9]{16}$'
     or p_recovery_hash is null or p_recovery_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Receipt or recovery details are invalid';
  end if;

  insert into public.book_access (book_id, customer_id, order_id)
  values (v_order.book_id, v_order.customer_id, v_order.id)
  on conflict (book_id, customer_id) do nothing;

  insert into public.ione_book_receipts
    (order_id, receipt_number, book_id, customer_id, customer_email,
     buyer_name, buyer_phone, amount_tzs, payment_method, paid_at, recovery_code)
  values
    (v_order.id, trim(p_receipt_number), v_order.book_id, v_order.customer_id,
     nullif(v_order.customer_email, 'customer@heavens-books.local'),
     'Book customer', v_order.payment_phone, round(v_order.amount)::bigint,
     'FastLipa', v_order.paid_at, p_recovery_code)
  returning * into v_receipt;

  insert into public.ione_book_recovery_codes
    (order_id, book_id, customer_id, code_hash)
  values
    (v_order.id, v_order.book_id, v_order.customer_id, lower(trim(p_recovery_hash)));

  return jsonb_build_object(
    'success', true,
    'receipt_number', v_receipt.receipt_number,
    'buyer_name', coalesce(v_receipt.buyer_name, 'Book customer'),
    'buyer_phone', coalesce(v_receipt.buyer_phone, ''),
    'amount_tzs', v_receipt.amount_tzs,
    'paid_at', v_receipt.paid_at,
    'recovery_code', v_receipt.recovery_code
  );
end;
$$;

revoke all on function public.ione_finalize_fastlipa_book_order(uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.ione_finalize_fastlipa_book_order(uuid, text, text, text)
  to service_role;

-- Repair already-confirmed FastLipa purchases that predate receipt generation.
do $$
declare
  v_order record;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_receipt text;
begin
  for v_order in
    select o.id
    from public.book_orders o
    left join public.ione_book_receipts r on r.order_id = o.id
    where o.payment_provider = 'FastLipa'
      and lower(o.status) in ('paid', 'completed')
      and o.paid_at is not null
      and r.id is null
  loop
    select string_agg(
      substr(v_alphabet, (get_byte(extensions.gen_random_bytes(1), 0) % length(v_alphabet)) + 1, 1),
      '' order by n
    ) into v_code
    from generate_series(1, 16) as seq(n);

    v_receipt := 'I1B-' || to_char(now(), 'YYYYMMDD') || '-' ||
      upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 10));

    perform public.ione_finalize_fastlipa_book_order(
      v_order.id,
      v_receipt,
      v_code,
      encode(extensions.digest(v_code, 'sha256'), 'hex')
    );
  end loop;
end;
$$;
