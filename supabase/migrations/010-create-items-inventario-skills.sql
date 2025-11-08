-- Create Items, Inventario and Skills tables with RLS and sensible defaults
-- This migration integrates with existing characters, style and element tables

create extension if not exists "uuid-ossp";

-- ITEMS: catalog of item definitions (global, readable by everyone)
create table if not exists public.items (
  id uuid primary key default uuid_generate_v4(),
  nome text not null,
  descricao text,
  tipo text not null, -- e.g. consumivel, equipamento, material
  raridade text not null default 'comum', -- comum, raro, epico, lendario
  icon text, -- optional icon path/name for UI
  stackable boolean not null default true,
  max_stack integer not null default 99,
  atributos jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_items_tipo on public.items(tipo);
create index if not exists idx_items_raridade on public.items(raridade);

-- RLS for items: readable by everyone; mutations restricted to service role
alter table public.items enable row level security;
drop policy if exists "Items select all" on public.items;
create policy "Items select all" on public.items for select using (true);

drop policy if exists "Items service role manage" on public.items;
create policy "Items service role manage" on public.items
  for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

-- INVENTARIO: player inventory items linked to characters
create table if not exists public.inventario (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  character_id uuid not null references public.characters(id) on delete cascade,
  item_id uuid not null references public.items(id) on delete restrict,
  quantidade integer not null default 1 check (quantidade >= 0),
  equipado boolean not null default false,
  slot text, -- opcional: ex. "cabeca", "corpo", "mao"
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_inventario_user_id on public.inventario(user_id);
create index if not exists idx_inventario_character_id on public.inventario(character_id);
create index if not exists idx_inventario_item_id on public.inventario(item_id);

-- Enable RLS and ownership policies
alter table public.inventario enable row level security;

drop policy if exists "Inventario select own" on public.inventario;
create policy "Inventario select own" on public.inventario
  for select using (auth.uid() = user_id);

drop policy if exists "Inventario insert own" on public.inventario;
create policy "Inventario insert own" on public.inventario
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.characters c where c.id = character_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Inventario update own" on public.inventario;
create policy "Inventario update own" on public.inventario
  for update using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.characters c where c.id = character_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "Inventario delete own" on public.inventario;
create policy "Inventario delete own" on public.inventario
  for delete using (auth.uid() = user_id);

-- SKILLS: ninja abilities (global catalog), related to style/element when available
create table if not exists public.skills (
  id uuid primary key default uuid_generate_v4(),
  nome text not null,
  descricao text,
  style_id integer references public.style(id) on delete restrict,
  element_id integer references public.element(id) on delete set null,
  requisito_nivel integer not null default 1,
  chakra_custo integer not null default 0,
  poder integer not null default 0,
  icon text,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_skills_style_id on public.skills(style_id);
create index if not exists idx_skills_element_id on public.skills(element_id);

-- RLS: readable by everyone; mutations restricted to service role
alter table public.skills enable row level security;
drop policy if exists "Skills select all" on public.skills;
create policy "Skills select all" on public.skills for select using (true);

drop policy if exists "Skills service role manage" on public.skills;
create policy "Skills service role manage" on public.skills
  for all using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

-- Seed minimal items/skills for development visibility (optional)
insert into public.items (nome, descricao, tipo, raridade, icon, stackable, max_stack)
values
  ('Pergaminho de Cura', 'Recupera energia ao usar', 'consumivel', 'comum', 'scroll_heal', true, 10),
  ('Katana Básica', 'Uma lâmina simples', 'equipamento', 'comum', 'katana_basic', false, 1)
on conflict do nothing;

insert into public.skills (nome, descricao, requisito_nivel, chakra_custo, poder, icon)
values
  ('Bunshin no Jutsu', 'Cria ilusões de si mesmo', 1, 5, 10, 'skill_bunshin'),
  ('Katon: Goukakyuu no Jutsu', 'Bola de fogo poderosa', 3, 25, 50, 'skill_katon_goukakyuu')
on conflict do nothing;