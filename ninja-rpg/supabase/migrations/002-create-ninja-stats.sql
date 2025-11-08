-- Create ninja statistics table
CREATE TABLE IF NOT EXISTS public.estatisticas_ninja (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ninja_id UUID NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  forca INTEGER NOT NULL DEFAULT 100 CHECK (forca >= 0),
  agilidade INTEGER NOT NULL DEFAULT 100 CHECK (agilidade >= 0),
  inteligencia INTEGER NOT NULL DEFAULT 100 CHECK (inteligencia >= 0),
  chakra INTEGER NOT NULL DEFAULT 100 CHECK (chakra >= 0),
  resistencia INTEGER NOT NULL DEFAULT 100 CHECK (resistencia >= 0),
  vida INTEGER NOT NULL DEFAULT 100 CHECK (vida >= 0),
  nivel INTEGER NOT NULL DEFAULT 1 CHECK (nivel >= 1 AND nivel <= 2000000000),
  pontos_treinamento INTEGER NOT NULL DEFAULT 0 CHECK (pontos_treinamento >= 0 AND pontos_treinamento <= (nivel * 100)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(ninja_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_estatisticas_ninja_ninja_id ON public.estatisticas_ninja(ninja_id);
CREATE INDEX IF NOT EXISTS idx_estatisticas_ninja_nivel ON public.estatisticas_ninja(nivel);

-- Enable Row Level Security
ALTER TABLE public.estatisticas_ninja ENABLE ROW LEVEL SECURITY;

-- Policies: allow authenticated users to manage their own ninja stats
DROP POLICY IF EXISTS "NinjaStats select own" ON public.estatisticas_ninja;
CREATE POLICY "NinjaStats select own" ON public.estatisticas_ninja
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.characters 
      WHERE id = estatisticas_ninja.ninja_id 
      AND user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "NinjaStats update own" ON public.estatisticas_ninja;
CREATE POLICY "NinjaStats update own" ON public.estatisticas_ninja
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.characters 
      WHERE id = estatisticas_ninja.ninja_id 
      AND user_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.characters 
      WHERE id = estatisticas_ninja.ninja_id 
      AND user_id = auth.uid()
    )
  );

-- Function to automatically create ninja stats when character is created
CREATE OR REPLACE FUNCTION public.criar_estatisticas_ninja()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.estatisticas_ninja (ninja_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to create stats automatically
DROP TRIGGER IF EXISTS trigger_criar_estatisticas ON public.characters;
CREATE TRIGGER trigger_criar_estatisticas
  AFTER INSERT ON public.characters
  FOR EACH ROW
  EXECUTE FUNCTION public.criar_estatisticas_ninja();

-- Function to update stats when level up
CREATE OR REPLACE FUNCTION public.atualizar_stats_por_nivel()
RETURNS TRIGGER AS $$
BEGIN
  -- Only update if nivel changed
  IF NEW.nivel != OLD.nivel THEN
    UPDATE public.estatisticas_ninja
    SET 
      forca = 100 + (NEW.nivel * 10) + GREATEST(0, pontos_treinamento),
      agilidade = 100 + (NEW.nivel * 10) + GREATEST(0, pontos_treinamento),
      inteligencia = 100 + (NEW.nivel * 10) + GREATEST(0, pontos_treinamento),
      chakra = 100 + (NEW.nivel * 10) + GREATEST(0, pontos_treinamento),
      resistencia = 100 + (NEW.nivel * 10) + GREATEST(0, pontos_treinamento),
      vida = 100 + (NEW.nivel * 10) + GREATEST(0, pontos_treinamento),
      updated_at = NOW()
    WHERE ninja_id = NEW.ninja_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to apply training points with validation
CREATE OR REPLACE FUNCTION public.aplicar_treinamento(
  p_ninja_id UUID,
  p_atributo TEXT,
  p_pontos INTEGER
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
DECLARE
  v_nivel INTEGER;
  v_pontos_treinamento_atual INTEGER;
  v_pontos_treinamento_max INTEGER;
  v_pontos_treinamento_novos INTEGER;
BEGIN
  -- Get current level and training points
  SELECT nivel, pontos_treinamento INTO v_nivel, v_pontos_treinamento_atual
  FROM public.estatisticas_ninja
  WHERE ninja_id = p_ninja_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'Ninja não encontrado';
    RETURN;
  END IF;

  -- Calculate max training points for current level
  v_pontos_treinamento_max := v_nivel * 100;
  v_pontos_treinamento_novos := v_pontos_treinamento_atual + p_pontos;

  -- Validate training points limit
  IF v_pontos_treinamento_novos > v_pontos_treinamento_max THEN
    RETURN QUERY SELECT false, 'Limite de pontos de treinamento excedido para o nível atual';
    RETURN;
  END IF;

  -- Validate attribute name
  IF p_atributo NOT IN ('forca', 'agilidade', 'inteligencia', 'chakra', 'resistencia', 'vida') THEN
    RETURN QUERY SELECT false, 'Atributo inválido';
    RETURN;
  END IF;

  -- Apply training points
  EXECUTE format('UPDATE public.estatisticas_ninja SET %I = 100 + (nivel * 10) + %s, pontos_treinamento = %s, updated_at = NOW() WHERE ninja_id = %L', 
                 p_atributo, v_pontos_treinamento_novos, v_pontos_treinamento_novos, p_ninja_id);

  RETURN QUERY SELECT true, 'Treinamento aplicado com sucesso';
END;
$$ LANGUAGE plpgsql;