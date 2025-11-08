-- Revisão completa do banco de dados
-- Criar tabelas village, style, element e atualizar estrutura existente

-- Criar tabela village
CREATE TABLE IF NOT EXISTS public.village (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  descricao TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Criar tabela style
CREATE TABLE IF NOT EXISTS public.style (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  descricao TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Criar tabela element
CREATE TABLE IF NOT EXISTS public.element (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  descricao TEXT NOT NULL,
  id_fraco INTEGER REFERENCES public.element(id) ON DELETE SET NULL,
  id_forte INTEGER REFERENCES public.element(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Popular tabela style com os 4 estilos ninja
INSERT INTO public.style (nome, descricao) VALUES
  ('Genjutsu', 'Técnicas de ilusão que afetam os sentidos do oponente'),
  ('Ninjutsu', 'Técnicas ninja que utilizam manipulação de chakra'),
  ('Taijutsu', 'Técnicas de combate corporal e artes marciais'),
  ('Shinjutsu', 'Técnicas divinas ou sobrenaturais avançadas')
ON CONFLICT (nome) DO NOTHING;

-- Popular tabela element com os 5 elementos ninja e suas relações
-- Primeiro inserir todos os elementos sem relações
INSERT INTO public.element (nome, descricao) VALUES
  ('Fogo (火遁, Katon)', 'Estilo de natureza que utiliza chakra aquecido para criar chamas'),
  ('Vento (風遁, Fuuton)', 'Estilo de natureza que utiliza chakra afiado como lâminas de ar'),
  ('Raio (雷遁, Raiton)', 'Estilo de natureza que utiliza chakra eletrificado'),
  ('Terra (土遁, Doton)', 'Estilo de natureza que utiliza chakra para manipular terra e pedras'),
  ('Água (水遁, Suiton)', 'Estilo de natureza que utiliza chakra para manipular água')
ON CONFLICT (nome) DO NOTHING;

-- Atualizar relações de força/fragilidade entre elementos
UPDATE public.element SET 
  id_fraco = (SELECT id FROM public.element WHERE nome = 'Água (水遁, Suiton)'),
  id_forte = (SELECT id FROM public.element WHERE nome = 'Vento (風遁, Fuuton)')
WHERE nome = 'Fogo (火遁, Katon)';

UPDATE public.element SET 
  id_fraco = (SELECT id FROM public.element WHERE nome = 'Fogo (火遁, Katon)'),
  id_forte = (SELECT id FROM public.element WHERE nome = 'Raio (雷遁, Raiton)')
WHERE nome = 'Vento (風遁, Fuuton)';

UPDATE public.element SET 
  id_fraco = (SELECT id FROM public.element WHERE nome = 'Vento (風遁, Fuuton)'),
  id_forte = (SELECT id FROM public.element WHERE nome = 'Terra (土遁, Doton)')
WHERE nome = 'Raio (雷遁, Raiton)';

UPDATE public.element SET 
  id_fraco = (SELECT id FROM public.element WHERE nome = 'Raio (雷遁, Raiton)'),
  id_forte = (SELECT id FROM public.element WHERE nome = 'Água (水遁, Suiton)')
WHERE nome = 'Terra (土遁, Doton)';

UPDATE public.element SET 
  id_fraco = (SELECT id FROM public.element WHERE nome = 'Terra (土遁, Doton)'),
  id_forte = (SELECT id FROM public.element WHERE nome = 'Fogo (火遁, Katon)')
WHERE nome = 'Água (水遁, Suiton)';

-- Popular algumas vilas ninja clássicas
INSERT INTO public.village (nome, descricao) VALUES
  ('Vila da Folha (Konoha)', 'A vila escondida entre as folhas, conhecida por seus ninjas habilidosos'),
  ('Vila da Areia (Sunagakure)', 'A vila escondida na areia do deserto'),
  ('Vila da Névoa (Kirigakure)', 'A vila escondida no nevoeiro, cercada por água'),
  ('Vila da Nuvem (Kumogakure)', 'A vila escondida entre as nuvens de montanhas altas'),
  ('Vila da Pedra (Iwagakure)', 'A vila escondida entre as pedras e montanhas')
ON CONFLICT (nome) DO NOTHING;

-- Criar tabela temporária para migrar dados existentes
CREATE TABLE IF NOT EXISTS public.characters_new (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  village_id INTEGER NOT NULL REFERENCES public.village(id) ON DELETE RESTRICT,
  style_id INTEGER NOT NULL REFERENCES public.style(id) ON DELETE RESTRICT,
  element_id INTEGER NOT NULL REFERENCES public.element(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_characters_new_user_id ON public.characters_new(user_id);
CREATE INDEX IF NOT EXISTS idx_characters_new_village_id ON public.characters_new(village_id);
CREATE INDEX IF NOT EXISTS idx_characters_new_style_id ON public.characters_new(style_id);
CREATE INDEX IF NOT EXISTS idx_characters_new_element_id ON public.characters_new(element_id);

-- Habilitar RLS nas novas tabelas
ALTER TABLE public.village ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.style ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.element ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters_new ENABLE ROW LEVEL SECURITY;

-- Políticas de segurança para as novas tabelas
-- Village: todos podem ver
DROP POLICY IF EXISTS "Village select all" ON public.village;
CREATE POLICY "Village select all" ON public.village FOR SELECT USING (true);

-- Style: todos podem ver
DROP POLICY IF EXISTS "Style select all" ON public.style;
CREATE POLICY "Style select all" ON public.style FOR SELECT USING (true);

-- Element: todos podem ver
DROP POLICY IF EXISTS "Element select all" ON public.element;
CREATE POLICY "Element select all" ON public.element FOR SELECT USING (true);

-- Characters_new: mesmas políticas da tabela original
DROP POLICY IF EXISTS "Characters_new select own" ON public.characters_new;
CREATE POLICY "Characters_new select own" ON public.characters_new
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Characters_new insert own" ON public.characters_new;
CREATE POLICY "Characters_new insert own" ON public.characters_new
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Characters_new update own" ON public.characters_new;
CREATE POLICY "Characters_new update own" ON public.characters_new
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Characters_new delete own" ON public.characters_new;
CREATE POLICY "Characters_new delete own" ON public.characters_new
  FOR DELETE USING (auth.uid() = user_id);

-- Função auxiliar para migrar dados da tabela antiga
CREATE OR REPLACE FUNCTION migrar_characters_antigos()
RETURNS VOID AS $$
DECLARE
  char_record RECORD;
  v_village_id INTEGER;
  v_style_id INTEGER;
  v_element_id INTEGER;
BEGIN
  -- Para cada registro na tabela antiga
  FOR char_record IN SELECT * FROM public.characters LOOP
    -- Encontrar IDs correspondentes
    SELECT id INTO v_village_id FROM public.village WHERE nome ILIKE '%' || char_record.village || '%' LIMIT 1;
    SELECT id INTO v_style_id FROM public.style WHERE nome ILIKE '%' || char_record.style || '%' LIMIT 1;
    SELECT id INTO v_element_id FROM public.element WHERE nome ILIKE '%' || char_record.element || '%' LIMIT 1;
    
    -- Se não encontrar, usar valores padrão
    IF v_village_id IS NULL THEN
      SELECT id INTO v_village_id FROM public.village WHERE nome = 'Vila da Folha (Konoha)';
    END IF;
    
    IF v_style_id IS NULL THEN
      SELECT id INTO v_style_id FROM public.style WHERE nome = 'Ninjutsu';
    END IF;
    
    IF v_element_id IS NULL THEN
      SELECT id INTO v_element_id FROM public.element WHERE nome = 'Fogo (火遁, Katon)';
    END IF;
    
    -- Inserir na nova tabela
    INSERT INTO public.characters_new (id, user_id, name, village_id, style_id, element_id, created_at)
    VALUES (char_record.id, char_record.user_id, char_record.name, v_village_id, v_style_id, v_element_id, char_record.created_at);
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Executar migração (descomentar quando pronto para migrar)
-- SELECT migrar_characters_antigos();

-- Atualizar estatisticas_ninja para referenciar a nova tabela (se necessário)
-- A tabela já usa ninja_id que referencia characters.id, então deve continuar funcionando

-- Criar view unificada para facilitar consultas
CREATE OR REPLACE VIEW public.characters_view AS
SELECT 
  c.id,
  c.user_id,
  c.name,
  v.nome as village_name,
  s.nome as style_name,
  e.nome as element_name,
  e.id_fraco,
  e.id_forte,
  c.created_at
FROM public.characters_new c
JOIN public.village v ON c.village_id = v.id
JOIN public.style s ON c.style_id = s.id
JOIN public.element e ON c.element_id = e.id;

-- Comentários para documentação
COMMENT ON TABLE public.village IS 'Tabela de vilas ninja com seus nomes e descrições';
COMMENT ON TABLE public.style IS 'Tabela de estilos de luta ninja (Genjutsu, Ninjutsu, Taijutsu, Shinjutsu)';
COMMENT ON TABLE public.element IS 'Tabela de elementos ninja com relações de força/fragilidade';
COMMENT ON TABLE public.characters_new IS 'Tabela de personagens com relacionamentos normalizados';
COMMENT ON VIEW public.characters_view IS 'View unificada para consultar personagens com dados completos';