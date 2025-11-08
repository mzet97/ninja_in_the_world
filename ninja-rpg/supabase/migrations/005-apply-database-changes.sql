-- Aplicar alterações na estrutura do banco de dados
-- Migrar tabela characters para usar foreign keys

-- Passo 1: Adicionar colunas de foreign key na tabela original
ALTER TABLE public.characters 
ADD COLUMN IF NOT EXISTS village_id INTEGER,
ADD COLUMN IF NOT EXISTS style_id INTEGER,
ADD COLUMN IF NOT EXISTS element_id INTEGER;

-- Passo 2: Adicionar constraints de foreign key
ALTER TABLE public.characters 
ADD CONSTRAINT fk_characters_village FOREIGN KEY (village_id) REFERENCES public.village(id) ON DELETE RESTRICT,
ADD CONSTRAINT fk_characters_style FOREIGN KEY (style_id) REFERENCES public.style(id) ON DELETE RESTRICT,
ADD CONSTRAINT fk_characters_element FOREIGN KEY (element_id) REFERENCES public.element(id) ON DELETE RESTRICT;

-- Passo 3: Função para converter valores de texto para IDs
CREATE OR REPLACE FUNCTION converter_valores_para_ids()
RETURNS VOID AS $$
DECLARE
  char_record RECORD;
  v_village_id INTEGER;
  v_style_id INTEGER;
  v_element_id INTEGER;
BEGIN
  -- Para cada registro na tabela characters
  FOR char_record IN SELECT * FROM public.characters WHERE village_id IS NULL LOOP
    -- Encontrar village_id correspondente
    SELECT id INTO v_village_id FROM public.village 
    WHERE nome ILIKE '%' || char_record.village || '%' 
    OR (char_record.village = 'Folha' AND nome ILIKE '%Konoha%')
    OR (char_record.village = 'Areia' AND nome ILIKE '%Sunagakure%')
    OR (char_record.village = 'Névoa' AND nome ILIKE '%Kirigakure%')
    OR (char_record.village = 'Nuvem' AND nome ILIKE '%Kumogakure%')
    OR (char_record.village = 'Pedra' AND nome ILIKE '%Iwagakure%')
    LIMIT 1;
    
    -- Se não encontrar, usar Vila da Folha como padrão
    IF v_village_id IS NULL THEN
      SELECT id INTO v_village_id FROM public.village WHERE nome = 'Vila da Folha (Konoha)';
    END IF;
    
    -- Encontrar style_id correspondente
    SELECT id INTO v_style_id FROM public.style 
    WHERE nome ILIKE '%' || char_record.style || '%' 
    OR (char_record.style = 'Genjutsu' AND nome = 'Genjutsu')
    OR (char_record.style = 'Ninjutsu' AND nome = 'Ninjutsu')
    OR (char_record.style = 'Taijutsu' AND nome = 'Taijutsu')
    OR (char_record.style = 'Shinjutsu' AND nome = 'Shinjutsu')
    LIMIT 1;
    
    -- Se não encontrar, usar Ninjutsu como padrão
    IF v_style_id IS NULL THEN
      SELECT id INTO v_style_id FROM public.style WHERE nome = 'Ninjutsu';
    END IF;
    
    -- Encontrar element_id correspondente
    SELECT id INTO v_element_id FROM public.element 
    WHERE nome ILIKE '%' || char_record.element || '%' 
    OR (char_record.element = 'Fogo' AND nome ILIKE '%Katon%')
    OR (char_record.element = 'Vento' AND nome ILIKE '%Fuuton%')
    OR (char_record.element = 'Raio' AND nome ILIKE '%Raiton%')
    OR (char_record.element = 'Terra' AND nome ILIKE '%Doton%')
    OR (char_record.element = 'Agua' AND nome ILIKE '%Suiton%')
    LIMIT 1;
    
    -- Se não encontrar, usar Fogo como padrão
    IF v_element_id IS NULL THEN
      SELECT id INTO v_element_id FROM public.element WHERE nome = 'Fogo (火遁, Katon)';
    END IF;
    
    -- Atualizar o registro
    UPDATE public.characters 
    SET village_id = v_village_id, 
        style_id = v_style_id, 
        element_id = v_element_id 
    WHERE id = char_record.id;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Executar a conversão
SELECT converter_valores_para_ids();

-- Passo 4: Tornar as colunas NOT NULL após a migração
ALTER TABLE public.characters 
ALTER COLUMN village_id SET NOT NULL,
ALTER COLUMN style_id SET NOT NULL,
ALTER COLUMN element_id SET NOT NULL;

-- Passo 5: Atualizar índices para as novas colunas
CREATE INDEX IF NOT EXISTS idx_characters_village_id ON public.characters(village_id);
CREATE INDEX IF NOT EXISTS idx_characters_style_id ON public.characters(style_id);
CREATE INDEX IF NOT EXISTS idx_characters_element_id ON public.characters(element_id);

-- Passo 6: Criar view melhorada com joins
CREATE OR REPLACE VIEW public.characters_complete AS
SELECT 
  c.id,
  c.user_id,
  c.name,
  v.nome as village_name,
  v.descricao as village_description,
  s.nome as style_name,
  s.descricao as style_description,
  e.nome as element_name,
  e.descricao as element_description,
  ef.nome as element_forte_nome,
  ew.nome as element_fraco_nome,
  c.created_at
FROM public.characters c
JOIN public.village v ON c.village_id = v.id
JOIN public.style s ON c.style_id = s.id
JOIN public.element e ON c.element_id = e.id
LEFT JOIN public.element ef ON e.id_forte = ef.id
LEFT JOIN public.element ew ON e.id_fraco = ew.id;

-- Passo 7: Comentários de documentação
COMMENT ON TABLE public.village IS 'Tabela de vilas ninja';
COMMENT ON TABLE public.style IS 'Tabela de estilos de luta ninja';
COMMENT ON TABLE public.element IS 'Tabela de elementos com relações de vantagem/desvantagem';
COMMENT ON TABLE public.characters IS 'Tabela de personagens com relacionamentos normalizados';
COMMENT ON VIEW public.characters_complete IS 'View completa de personagens com todos os dados relacionados';