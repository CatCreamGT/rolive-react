create table if not exists public.game_news (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null default '',
  title_en text,
  body_en text,
  image_url text,
  game_id text,
  published_at timestamptz not null default now()
);

alter table public.game_news enable row level security;

drop policy if exists "read published news" on public.game_news;
create policy "read published news" on public.game_news
  for select to anon, authenticated using (published_at <= now());
