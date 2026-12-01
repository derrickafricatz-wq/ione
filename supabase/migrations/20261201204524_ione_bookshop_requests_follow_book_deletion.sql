alter table public.ione_bookshop_requests
  drop constraint if exists ione_bookshop_requests_book_id_fkey,
  drop constraint if exists ione_bookshop_requests_bookshop_id_fkey,
  drop constraint if exists ione_bookshop_requests_author_id_fkey,
  drop constraint if exists ione_bookshop_requests_customer_user_id_fkey;

alter table public.ione_bookshop_requests
  add constraint ione_bookshop_requests_book_id_fkey
    foreign key (book_id) references public.heavens_books(id) on delete cascade,
  add constraint ione_bookshop_requests_bookshop_id_fkey
    foreign key (bookshop_id) references public.ione_bookshops(id) on delete cascade,
  add constraint ione_bookshop_requests_author_id_fkey
    foreign key (author_id) references auth.users(id) on delete cascade,
  add constraint ione_bookshop_requests_customer_user_id_fkey
    foreign key (customer_user_id) references auth.users(id) on delete cascade;
