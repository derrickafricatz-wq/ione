-- I|ONE book-sale allocation for FastLipa collections.
-- Historical earnings are intentionally left unchanged.
-- FastLipa collections: author 92.5%, provider fee 2.5%, I|ONE 5%.
-- Manual collections: author 95%, provider fee 0%, I|ONE 5%.
-- Legacy non-FastLipa/non-manual provider rows retain the prior 95/3/2 policy.

CREATE OR REPLACE FUNCTION public.ione_record_author_earning()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_book public.heavens_books%rowtype;
  v_amount bigint;
  v_author bigint;
  v_provider bigint;
  v_platform bigint;
  v_paid_at timestamptz;
  v_provider_name text;
BEGIN
  IF lower(coalesce(new.status,'')) NOT IN ('paid','completed') THEN
    RETURN new;
  END IF;
  IF lower(coalesce(old.status,'')) IN ('paid','completed') THEN
    RETURN new;
  END IF;

  SELECT * INTO v_book FROM public.heavens_books WHERE id = new.book_id;
  IF NOT FOUND OR v_book.author_id IS NULL THEN
    RETURN new;
  END IF;

  v_amount := round(new.amount)::bigint;
  IF v_amount <= 0 THEN
    RETURN new;
  END IF;

  v_provider_name := lower(coalesce(new.payment_provider,''));

  IF v_provider_name = 'fastlipa' THEN
    v_author := floor(v_amount * 0.925)::bigint;
    v_provider := floor(v_amount * 0.025)::bigint;
    v_platform := v_amount - v_author - v_provider;
  ELSIF v_provider_name = 'manual' THEN
    v_author := floor(v_amount * 0.95)::bigint;
    v_provider := 0;
    v_platform := v_amount - v_author;
  ELSE
    -- Preserve the existing allocation for any legacy payment provider.
    v_author := floor(v_amount * 0.95)::bigint;
    v_provider := floor(v_amount * 0.03)::bigint;
    v_platform := v_amount - v_author - v_provider;
  END IF;

  v_paid_at := coalesce(new.paid_at, now());

  INSERT INTO public.ione_author_earnings
    (order_id,book_id,author_id,sale_amount_tzs,author_share_tzs,provider_fee_share_tzs,platform_share_tzs,status,earned_at,available_at)
  VALUES
    (new.id,new.book_id,v_book.author_id,v_amount,v_author,v_provider,v_platform,'pending',v_paid_at,date_trunc('month',v_paid_at) + interval '1 month')
  ON CONFLICT (order_id) DO NOTHING;

  RETURN new;
END
$function$;
