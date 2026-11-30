alter table public.ione_app_banners
  add column if not exists feature_tiles jsonb not null default '[]'::jsonb;

comment on column public.ione_app_banners.feature_tiles is
  'Authority-published I|ONE feature buttons displayed in the homepage showcase, ordered by array position.';
