-- Optional physical bookshop listings and private hard-copy requests.
create table if not exists public.ione_bookshops (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.heavens_books(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  shop_name text not null check (char_length(btrim(shop_name)) between 2 and 140),
  phone_number text not null check (char_length(regexp_replace(phone_number, '[^0-9]', '', 'g')) between 9 and 15),
  region text not null check (char_length(btrim(region)) between 2 and 100),
  city text not null check (char_length(btrim(city)) between 2 and 100),
  address text not null check (char_length(btrim(address)) between 3 and 220),
  directions text not null default '' check (char_length(directions) <= 300),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ione_bookshops_book_active_idx on public.ione_bookshops(book_id, is_active, created_at);
create index if not exists ione_bookshops_author_idx on public.ione_bookshops(author_id, created_at desc);
create unique index if not exists ione_bookshops_book_phone_name_uidx
  on public.ione_bookshops(book_id, lower(shop_name), phone_number);
alter table public.ione_bookshops enable row level security;
drop policy if exists "Public can view active bookshops for active books" on public.ione_bookshops;
create policy "Public can view active bookshops for active books"
on public.ione_bookshops for select to authenticated
using (
  (is_active = true and exists (
    select 1 from public.heavens_books b where b.id = book_id and b.active = true
  ))
  or author_id = (select auth.uid())
);
drop policy if exists "Authors can add bookshops to their own books" on public.ione_bookshops;
create policy "Authors can add bookshops to their own books"
on public.ione_bookshops for insert to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.heavens_books b
    where b.id = book_id and b.author_id = (select auth.uid())
  )
);
drop policy if exists "Authors can update bookshops for their own books" on public.ione_bookshops;
create policy "Authors can update bookshops for their own books"
on public.ione_bookshops for update to authenticated
using (author_id = (select auth.uid()))
with check (
  author_id = (select auth.uid())
  and exists (
    select 1 from public.heavens_books b
    where b.id = book_id and b.author_id = (select auth.uid())
  )
);
grant select, insert, update on public.ione_bookshops to authenticated;

create table if not exists public.ione_bookshop_requests (
  id uuid primary key default gen_random_uuid(),
  request_token uuid not null,
  book_id uuid not null references public.heavens_books(id) on delete restrict,
  bookshop_id uuid not null references public.ione_bookshops(id) on delete restrict,
  author_id uuid not null references auth.users(id) on delete restrict,
  customer_user_id uuid not null references auth.users(id) on delete restrict,
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 120),
  customer_phone text not null check (customer_phone ~ '^255[67][0-9]{8}$'),
  region text not null check (char_length(btrim(region)) between 2 and 100),
  city text not null check (char_length(btrim(city)) between 2 and 100),
  area text not null check (char_length(btrim(area)) between 2 and 160),
  house_number text not null check (char_length(btrim(house_number)) between 1 and 80),
  delivery_note text not null default '' check (char_length(delivery_note) <= 300),
  status text not null default 'submitted'
    check (status in ('submitted','contacted','completed','cancelled')),
  created_at timestamptz not null default now(),
  unique (customer_user_id, request_token)
);
create index if not exists ione_bookshop_requests_book_idx on public.ione_bookshop_requests(book_id, created_at desc);
create index if not exists ione_bookshop_requests_shop_idx on public.ione_bookshop_requests(bookshop_id, created_at desc);
alter table public.ione_bookshop_requests enable row level security;
revoke all on table public.ione_bookshop_requests from public, anon, authenticated;
grant all on table public.ione_bookshop_requests to service_role;
