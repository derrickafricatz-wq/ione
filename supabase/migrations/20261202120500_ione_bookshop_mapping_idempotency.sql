-- Enforce one registry shop per book while allowing legacy unregistered rows (NULL registry_id).
drop index if exists public.ione_bookshops_book_registry_unique;
create unique index if not exists ione_bookshops_book_registry_unique
  on public.ione_bookshops(book_id, registry_id);
