-- Create comprehensive quest system for Ninja RPG
-- This migration creates quests, user_quests, quest_requirements, and quest_rewards tables

create extension if not exists "uuid-ossp";

-- QUESTS: Main quest definitions table
CREATE TABLE IF NOT EXISTS public.quests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('main', 'side', 'daily', 'weekly', 'event')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard', 'extreme')),
  level_requirement INTEGER NOT NULL DEFAULT 1,
  max_level INTEGER,
  time_limit_minutes INTEGER,
  is_repeatable BOOLEAN NOT NULL DEFAULT false,
  max_completions INTEGER DEFAULT 1,
  prerequisites TEXT[] DEFAULT '{}',
  objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  rewards JSONB NOT NULL DEFAULT '[]'::jsonb,
  start_location TEXT,
  end_location TEXT,
  npc_giver TEXT,
  npc_turn_in TEXT,
  story_line TEXT,
  icon TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- QUESTS OBJECTIVES STRUCTURE:
-- [
--   {
--     "type": "kill" | "collect" | "deliver" | "talk" | "explore" | "craft" | "train" | "defeat_player",
--     "target": "enemy_name" | "item_name" | "npc_name" | "location_name",
--     "target_id": "uuid",
--     "quantity": 10,
--     "current": 0,
--     "completed": false,
--     "location": "optional_location_hint"
--   }
-- ]

-- QUESTS REWARDS STRUCTURE:
-- [
--   {
--     "type": "experience" | "currency" | "item" | "skill" | "reputation",
--     "amount": 1000,
--     "item_id": "uuid" (for item rewards),
--     "skill_id": "uuid" (for skill rewards),
--     "reputation_faction": "village_name" (for reputation rewards)
--   }
-- ]

-- USER QUESTS: Player quest progress tracking
CREATE TABLE IF NOT EXISTS public.user_quests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id UUID NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  quest_id UUID NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('available', 'active', 'completed', 'failed', 'turned_in')) DEFAULT 'available',
  current_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  progress_percentage INTEGER NOT NULL DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  turned_in_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  completion_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, character_id, quest_id)
);

-- QUEST REQUIREMENTS: Detailed requirements for quests
CREATE TABLE IF NOT EXISTS public.quest_requirements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quest_id UUID NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  requirement_type TEXT NOT NULL CHECK (requirement_type IN ('level', 'item', 'skill', 'quest', 'reputation', 'faction')),
  requirement_id UUID,
  requirement_value TEXT,
  requirement_amount INTEGER DEFAULT 1,
  is_optional BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- QUEST REWARDS: Detailed rewards for quests (separate from JSONB for better querying)
CREATE TABLE IF NOT EXISTS public.quest_rewards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quest_id UUID NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('experience', 'currency', 'item', 'skill', 'reputation', 'title', 'unlock')),
  reward_id UUID,
  amount INTEGER,
  chance DECIMAL(5,2) DEFAULT 100.00 CHECK (chance >= 0 AND chance <= 100),
  is_guaranteed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_quests_type ON public.quests(type);
CREATE INDEX IF NOT EXISTS idx_quests_difficulty ON public.quests(difficulty);
CREATE INDEX IF NOT EXISTS idx_quests_level_requirement ON public.quests(level_requirement);
CREATE INDEX IF NOT EXISTS idx_quests_is_active ON public.quests(is_active);
CREATE INDEX IF NOT EXISTS idx_user_quests_user_id ON public.user_quests(user_id);
CREATE INDEX IF NOT EXISTS idx_user_quests_character_id ON public.user_quests(character_id);
CREATE INDEX IF NOT EXISTS idx_user_quests_quest_id ON public.user_quests(quest_id);
CREATE INDEX IF NOT EXISTS idx_user_quests_status ON public.user_quests(status);
CREATE INDEX IF NOT EXISTS idx_quest_requirements_quest_id ON public.quest_requirements(quest_id);
CREATE INDEX IF NOT EXISTS idx_quest_rewards_quest_id ON public.quest_rewards(quest_id);

-- RLS (Row Level Security) Policies
-- Quests: readable by everyone, only admins can modify
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Quests select all" ON public.quests;
CREATE POLICY "Quests select all" ON public.quests FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Quests admin all" ON public.quests;
CREATE POLICY "Quests admin all" ON public.quests FOR ALL USING (
  EXISTS (
    SELECT 1 FROM auth.users 
    WHERE id = auth.uid() 
    AND email = 'admin@ninja-rpg.com'
  )
);

-- User Quests: users can only see their own quests
ALTER TABLE public.user_quests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "User quests select own" ON public.user_quests;
CREATE POLICY "User quests select own" ON public.user_quests FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User quests insert own" ON public.user_quests;
CREATE POLICY "User quests insert own" ON public.user_quests FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "User quests update own" ON public.user_quests;
CREATE POLICY "User quests update own" ON public.user_quests FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User quests delete own" ON public.user_quests;
CREATE POLICY "User quests delete own" ON public.user_quests FOR DELETE USING (auth.uid() = user_id);

-- Quest Requirements and Rewards: readable by everyone
ALTER TABLE public.quest_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Quest requirements select all" ON public.quest_requirements;
CREATE POLICY "Quest requirements select all" ON public.quest_requirements FOR SELECT USING (true);

DROP POLICY IF EXISTS "Quest rewards select all" ON public.quest_rewards;
CREATE POLICY "Quest rewards select all" ON public.quest_rewards FOR SELECT USING (true);

-- Grants
GRANT SELECT ON public.quests TO anon, authenticated;
GRANT ALL ON public.quests TO authenticated; -- Temporary for development
GRANT SELECT ON public.user_quests TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.user_quests TO authenticated;
GRANT SELECT ON public.quest_requirements TO anon, authenticated;
GRANT SELECT ON public.quest_rewards TO anon, authenticated;

-- Function to update quest progress
CREATE OR REPLACE FUNCTION update_quest_progress(
  p_user_id UUID,
  p_quest_id UUID,
  p_objective_type TEXT,
  p_target_id UUID,
  p_progress_amount INTEGER DEFAULT 1
)
RETURNS JSONB AS $$
DECLARE
  v_quest_progress JSONB;
  v_updated_objectives JSONB;
  v_total_objectives INTEGER;
  v_completed_objectives INTEGER;
  v_new_percentage INTEGER;
BEGIN
  -- Get current quest progress
  SELECT current_objectives INTO v_quest_progress
  FROM public.user_quests
  WHERE user_id = p_user_id AND quest_id = p_quest_id AND status = 'active';

  IF v_quest_progress IS NULL THEN
    RETURN NULL;
  END IF;

  -- Update objectives
  v_updated_objectives := v_quest_progress;
  
  FOR i IN 0..jsonb_array_length(v_quest_progress) - 1 LOOP
    IF v_quest_progress->i->>'type' = p_objective_type 
       AND (v_quest_progress->i->>'target_id' = p_target_id::TEXT OR v_quest_progress->i->>'target' = p_target_id::TEXT) THEN
      
      -- Update current progress
      v_updated_objectives := jsonb_set(
        v_updated_objectives,
        ARRAY[i::TEXT, 'current'],
        to_jsonb((v_quest_progress->i->>'current')::INTEGER + p_progress_amount)
      );
      
      -- Check if objective is completed
      IF (v_updated_objectives->i->>'current')::INTEGER >= (v_updated_objectives->i->>'quantity')::INTEGER THEN
        v_updated_objectives := jsonb_set(
          v_updated_objectives,
          ARRAY[i::TEXT, 'completed'],
          'true'::jsonb
        );
      END IF;
    END IF;
  END LOOP;

  -- Calculate new percentage
  v_total_objectives := jsonb_array_length(v_updated_objectives);
  v_completed_objectives := 0;
  
  FOR i IN 0..v_total_objectives - 1 LOOP
    IF (v_updated_objectives->i->>'completed')::BOOLEAN THEN
      v_completed_objectives := v_completed_objectives + 1;
    END IF;
  END LOOP;

  v_new_percentage := ROUND((v_completed_objectives::DECIMAL / v_total_objectives) * 100);

  -- Update quest progress
  UPDATE public.user_quests
  SET 
    current_objectives = v_updated_objectives,
    progress_percentage = v_new_percentage,
    updated_at = NOW()
  WHERE user_id = p_user_id AND quest_id = p_quest_id;

  -- Check if quest is completed
  IF v_new_percentage = 100 THEN
    UPDATE public.user_quests
    SET status = 'completed', completed_at = NOW()
    WHERE user_id = p_user_id AND quest_id = p_quest_id;
    
    RETURN jsonb_build_object(
      'status', 'completed',
      'percentage', v_new_percentage,
      'objectives', v_updated_objectives
    );
  END IF;

  RETURN jsonb_build_object(
    'status', 'updated',
    'percentage', v_new_percentage,
    'objectives', v_updated_objectives
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to auto-assign available quests to users
CREATE OR REPLACE FUNCTION auto_assign_quests_to_user(p_user_id UUID, p_character_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_quest RECORD;
  v_quests_assigned INTEGER := 0;
BEGIN
  -- Get quests that should be available to this user
  FOR v_quest IN 
    SELECT q.*
    FROM public.quests q
    WHERE q.is_active = true
      AND q.id NOT IN (
        SELECT quest_id 
        FROM public.user_quests 
        WHERE user_id = p_user_id AND character_id = p_character_id
      )
      AND (
        q.is_repeatable = true 
        OR q.max_completions > (
          SELECT COUNT(*) 
          FROM public.user_quests 
          WHERE user_id = p_user_id AND character_id = p_character_id 
            AND quest_id = q.id AND status = 'turned_in'
        )
      )
  LOOP
    -- Insert new quest assignment
    INSERT INTO public.user_quests (user_id, character_id, quest_id, status, current_objectives)
    VALUES (
      p_user_id, 
      p_character_id, 
      v_quest.id, 
      'available',
      v_quest.objectives
    );
    
    v_quests_assigned := v_quests_assigned + 1;
  END LOOP;

  RETURN v_quests_assigned;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_quests_updated_at 
  BEFORE UPDATE ON public.quests 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_quests_updated_at 
  BEFORE UPDATE ON public.user_quests 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Seed some initial quests for development
INSERT INTO public.quests (
  title, description, type, difficulty, level_requirement, time_limit_minutes, 
  objectives, rewards, npc_giver, story_line, icon
) VALUES
(
  'Primeira Missão - Treinamento Básico',
  'Complete seu treinamento básico como ninja aprendiz. Derrote 5 alvos de treinamento e colete 3 pergaminhos de técnica.',
  'main', 'easy', 1, 30,
  '[
    {"type": "defeat", "target": "Alvo de Treinamento", "target_id": "training_dummy", "quantity": 5, "current": 0, "completed": false},
    {"type": "collect", "target": "Pergaminho de Técnica", "target_id": "scroll_basic", "quantity": 3, "current": 0, "completed": false}
  ]'::jsonb,
  '[
    {"type": "experience", "amount": 100},
    {"type": "currency", "amount": 50},
    {"type": "item", "item_id": "katana_basic", "amount": 1}
  ]'::jsonb,
  'Mestre Hatake', 'Início da Jornada Ninja', 'scroll'
),
(
  'Proteção da Vila - Patrulha Noturna',
  'Ajude a proteger a vila fazendo patrulha noturna. Derrote 10 bandidos que ameaçam a segurança da vila.',
  'side', 'medium', 3, 60,
  '[
    {"type": "defeat", "target": "Bandido", "target_id": "bandit", "quantity": 10, "current": 0, "completed": false}
  ]'::jsonb,
  '[
    {"type": "experience", "amount": 250},
    {"type": "currency", "amount": 150},
    {"type": "reputation", "amount": 25, "reputation_faction": "vila_folha"}
  ]'::jsonb,
  'Guarda da Vila', 'Defensores da Vila', 'shield'
),
(
  'Coleção de Recursos - Ervas Medicinais',
  'Colete ervas medicinais raras nas florestas ao redor da vila. Encontre 15 ervas medicinais.',
  'daily', 'easy', 2, 45,
  '[
    {"type": "collect", "target": "Erva Medicinal", "target_id": "medicinal_herb", "quantity": 15, "current": 0, "completed": false}
  ]'::jsonb,
  '[
    {"type": "experience", "amount": 80},
    {"type": "currency", "amount": 75},
    {"type": "item", "item_id": "potion_heal", "amount": 3}
  ]'::jsonb,
  'Senhorita Tsunade', 'Trabalho Médico', 'herb'
),
(
  'Desafio do Torneio - Primeira Rodada',
  'Vença sua primeira luta no torneio anual da vila. Derrote 3 oponentes em combate.',
  'event', 'hard', 5, 90,
  '[
    {"type": "defeat_player", "target": "Oponente do Torneio", "target_id": "tournament_opponent", "quantity": 3, "current": 0, "completed": false}
  ]'::jsonb,
  '[
    {"type": "experience", "amount": 500},
    {"type": "currency", "amount": 300},
    {"type": "reputation", "amount": 50, "reputation_faction": "torneio"},
    {"type": "title", "amount": 1, "title": "Competidor do Torneio"}
  ]'::jsonb,
  'Organizador do Torneio', 'Campeões em Treinamento', 'trophy'
)
ON CONFLICT DO NOTHING;