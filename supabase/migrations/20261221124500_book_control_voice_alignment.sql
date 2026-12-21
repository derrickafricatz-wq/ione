alter table public.book_control_voice_segments
  add column if not exists alignment jsonb;
