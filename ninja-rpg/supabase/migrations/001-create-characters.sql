-- Create characters table for player profiles
create extension if not exists "uuid-ossp";

create table if not exists public.characters (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  village text not null,
  style text not null,
  element text not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_characters_user_id on public.characters(user_id);

-- Enable Row Level Security
alter table public.characters enable row level security;

-- Policies: allow authenticated users to manage their own characters
drop policy if exists "Characters select own" on public.characters;
create policy "Characters select own" on public.characters
  for select using (auth.uid() = user_id);

drop policy if exists "Characters insert own" on public.characters;
create policy "Characters insert own" on public.characters
  for insert with check (auth.uid() = user_id);

drop policy if exists "Characters update own" on public.characters;
create policy "Characters update own" on public.characters
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Characters delete own" on public.characters;
create policy "Characters delete own" on public.characters
  for delete using (auth.uid() = user_id);