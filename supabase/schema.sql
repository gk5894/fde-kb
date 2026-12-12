-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query).
-- One table holds everything a user saves: saved/read posts, notes,
-- project status, quiz scores and flashcard schedules.

create table if not exists public.user_items (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  kind       text        not null check (kind in ('post', 'project', 'quiz', 'card')),
  key        text        not null,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, key)
);

alter table public.user_items enable row level security;

-- Each person can only see and change their own rows.
create policy "read own items"   on public.user_items for select using (auth.uid() = user_id);
create policy "insert own items" on public.user_items for insert with check (auth.uid() = user_id);
create policy "update own items" on public.user_items for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own items" on public.user_items for delete using (auth.uid() = user_id);
