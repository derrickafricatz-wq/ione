-- Private audit ledger for author-to-printer SMS messages.
create table if not exists public.ione_printer_messages (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid not null,
  printer_id uuid not null references public.ione_printer_registry(id) on delete cascade,
  recipient_phone text not null,
  message text not null,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  provider_message_id text,
  error_message text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists ione_printer_messages_author_created_idx
  on public.ione_printer_messages(author_user_id, created_at desc);
alter table public.ione_printer_messages enable row level security;
revoke all on public.ione_printer_messages from anon, authenticated;
