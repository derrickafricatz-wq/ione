-- On-demand AI narration segments for paid PDF books. Audio stays in a private bucket.
create table if not exists public.book_control_voice_segments (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.heavens_books(id) on delete cascade,
  page_number integer not null check (page_number > 0),
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  language_code text not null check (language_code in ('en','sw')),
  voice_id text not null,
  model_id text not null,
  audio_path text,
  status text not null default 'generating' check (status in ('generating','ready','failed')),
  character_count integer not null default 0 check (character_count between 0 and 4500),
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, page_number, content_hash, voice_id, model_id)
);
alter table public.book_control_voice_segments enable row level security;
revoke all on public.book_control_voice_segments from anon, authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-control-voice', 'book-control-voice', false, 15728640, array['audio/mpeg'])
on conflict (id) do update set public = false, file_size_limit = 15728640, allowed_mime_types = array['audio/mpeg'];
