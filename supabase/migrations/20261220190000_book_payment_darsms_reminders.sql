-- Track one DarSMS payment reminder attempt per FastLipa book order.
alter table public.book_orders
  add column if not exists payment_reminder_sms_status text,
  add column if not exists payment_reminder_sms_sent_at timestamptz,
  add column if not exists payment_reminder_sms_error text;

comment on column public.book_orders.payment_reminder_sms_status is
  'One-time DarSMS reminder attempt state for the FastLipa book checkout prompt.';
