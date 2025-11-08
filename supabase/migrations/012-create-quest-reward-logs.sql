-- Create quest_reward_logs table to audit quest rewards
-- Includes RLS and useful indexes per engineering guidelines

create extension if not exists "uuid-ossp";

create table if not exists public.quest_reward_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  character_id uuid not null references public.characters(id) on delete cascade,
  reward_type text not null check (reward_type in (
    'experience','currency','item','skill','title','unlock'
  )),
  amount integer not null default 0 check (amount >= 0),
  item_id uuid references public.items(id) on delete set null,
  skill_id uuid references public.skills(id) on delete set null,
  title text,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_quest_reward_logs_user_id on public.quest_reward_logs(user_id);
create index if not exists idx_quest_reward_logs_character_id on public.quest_reward_logs(character_id);
create index if not exists idx_quest_reward_logs_reward_type on public.quest_reward_logs(reward_type);
create index if not exists idx_quest_reward_logs_created_at on public.quest_reward_logs(created_at);

-- RLS
alter table public.quest_reward_logs enable row level security;

drop policy if exists "QuestRewardLogs select own" on public.quest_reward_logs;
create policy "QuestRewardLogs select own" on public.quest_reward_logs
  for select using (auth.uid() = user_id);

drop policy if exists "QuestRewardLogs insert own" on public.quest_reward_logs;
create policy "QuestRewardLogs insert own" on public.quest_reward_logs
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.characters c where c.id = character_id and c.user_id = auth.uid()
    )
  );

-- Grants
grant select on public.quest_reward_logs to authenticated;
grant insert on public.quest_reward_logs to authenticated;