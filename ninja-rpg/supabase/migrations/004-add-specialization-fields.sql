-- Adicionar campos de especialização na tabela estatisticas_ninja
ALTER TABLE public.estatisticas_ninja 
ADD COLUMN IF NOT EXISTS genjutsu INTEGER NOT NULL DEFAULT 0 CHECK (genjutsu >= 0),
ADD COLUMN IF NOT EXISTS ninjutsu INTEGER NOT NULL DEFAULT 0 CHECK (ninjutsu >= 0),
ADD COLUMN IF NOT EXISTS taijutsu INTEGER NOT NULL DEFAULT 0 CHECK (taijutsu >= 0),
ADD COLUMN IF NOT EXISTS shinjutsu INTEGER NOT NULL DEFAULT 0 CHECK (shinjutsu >= 0);

-- Índices para performance nos novos campos
CREATE INDEX IF NOT EXISTS idx_estatisticas_ninja_genjutsu ON public.estatisticas_ninja(genjutsu);
CREATE INDEX IF NOT EXISTS idx_estatisticas_ninja_ninjutsu ON public.estatisticas_ninja(ninjutsu);
CREATE INDEX IF NOT EXISTS idx_estatisticas_ninja_taijutsu ON public.estatisticas_ninja(taijutsu);
CREATE INDEX IF NOT EXISTS idx_estatisticas_ninja_shinjutsu ON public.estatisticas_ninja(shinjutsu);

-- Função para atualizar estatísticas com validação de pontos de especialização
CREATE OR REPLACE FUNCTION public.atualizar_especializacao(
  p_ninja_id UUID,
  p_genjutsu INTEGER DEFAULT NULL,
  p_ninjutsu INTEGER DEFAULT NULL,
  p_taijutsu INTEGER DEFAULT NULL,
  p_shinjutsu INTEGER DEFAULT NULL
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
DECLARE
  v_total_atual INTEGER;
  v_total_novo INTEGER;
  v_max_pontos INTEGER := 20; -- Pontos base
  v_bonus INTEGER := 0;
  v_estilo_principal TEXT;
BEGIN
  -- Obter o estilo principal do personagem
  SELECT style INTO v_estilo_principal
  FROM public.characters
  WHERE id = p_ninja_id;

  -- Calcular bônus baseado no estilo principal
  IF v_estilo_principal IN ('genjutsu', 'ninjutsu', 'taijutsu', 'shinjutsu') THEN
    v_bonus := 5;
  END IF;

  -- Calcular total atual de pontos distribuídos
  SELECT COALESCE(genjutsu, 0) + COALESCE(ninjutsu, 0) + COALESCE(taijutsu, 0) + COALESCE(shinjutsu, 0)
  INTO v_total_atual
  FROM public.estatisticas_ninja
  WHERE ninja_id = p_ninja_id;

  -- Calcular total novo considerando as mudanças
  v_total_novo := v_total_atual;
  IF p_genjutsu IS NOT NULL THEN
    v_total_novo := v_total_novo - (SELECT genjutsu FROM public.estatisticas_ninja WHERE ninja_id = p_ninja_id) + p_genjutsu;
  END IF;
  IF p_ninjutsu IS NOT NULL THEN
    v_total_novo := v_total_novo - (SELECT ninjutsu FROM public.estatisticas_ninja WHERE ninja_id = p_ninja_id) + p_ninjutsu;
  END IF;
  IF p_taijutsu IS NOT NULL THEN
    v_total_novo := v_total_novo - (SELECT taijutsu FROM public.estatisticas_ninja WHERE ninja_id = p_ninja_id) + p_taijutsu;
  END IF;
  IF p_shinjutsu IS NOT NULL THEN
    v_total_novo := v_total_novo - (SELECT shinjutsu FROM public.estatisticas_ninja WHERE ninja_id = p_ninja_id) + p_shinjutsu;
  END IF;

  -- Validar limite de pontos
  IF v_total_novo > (v_max_pontos + v_bonus) THEN
    RETURN QUERY SELECT false, 'Limite de pontos excedido. Máximo: ' || (v_max_pontos + v_bonus) || ' pontos';
    RETURN;
  END IF;

  -- Atualizar especializações
  UPDATE public.estatisticas_ninja
  SET 
    genjutsu = COALESCE(p_genjutsu, genjutsu),
    ninjutsu = COALESCE(p_ninjutsu, ninjutsu),
    taijutsu = COALESCE(p_taijutsu, taijutsu),
    shinjutsu = COALESCE(p_shinjutsu, shinjutsu),
    updated_at = NOW()
  WHERE ninja_id = p_ninja_id;

  RETURN QUERY SELECT true, 'Especializações atualizadas com sucesso';
END;
$$ LANGUAGE plpgsql;