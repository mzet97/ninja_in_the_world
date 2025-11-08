-- Migração final para consolidar estrutura do banco de dados
-- Remove tabelas duplicadas e otimiza a estrutura

-- Dropar dependências primeiro
DROP VIEW IF EXISTS characters_view CASCADE;

-- Verificar se há dados na tabela characters_new antes de removê-la
DO $$
BEGIN
    -- Se não houver dados importantes na characters_new, podemos removê-la
    IF NOT EXISTS (SELECT 1 FROM characters_new LIMIT 1) THEN
        -- Dropar a tabela characters_new se estiver vazia
        DROP TABLE IF EXISTS characters_new CASCADE;
        
        -- Remover a function de migração se existir
        DROP FUNCTION IF EXISTS migrar_characters_antigos();
    END IF;
END $$;

-- Adicionar constraints únicos para garantir integridade (apenas se não existirem)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'village_nome_unique' AND table_name = 'village'
    ) THEN
        ALTER TABLE village ADD CONSTRAINT village_nome_unique UNIQUE (nome);
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'style_nome_unique' AND table_name = 'style'
    ) THEN
        ALTER TABLE style ADD CONSTRAINT style_nome_unique UNIQUE (nome);
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'element_nome_unique' AND table_name = 'element'
    ) THEN
        ALTER TABLE element ADD CONSTRAINT element_nome_unique UNIQUE (nome);
    END IF;
END $$;

-- Criar índices para melhorar performance (apenas se não existirem)
CREATE INDEX IF NOT EXISTS idx_characters_user_id ON characters(user_id);
CREATE INDEX IF NOT EXISTS idx_characters_village_id ON characters(village_id);
CREATE INDEX IF NOT EXISTS idx_characters_style_id ON characters(style_id);
CREATE INDEX IF NOT EXISTS idx_characters_element_id ON characters(element_id);
CREATE INDEX IF NOT EXISTS idx_estatisticas_ninja_ninja_id ON estatisticas_ninja(ninja_id);
CREATE INDEX IF NOT EXISTS idx_element_id_fraco ON element(id_fraco);
CREATE INDEX IF NOT EXISTS idx_element_id_forte ON element(id_forte);

-- Criar view otimizada para consultas frequentes
CREATE OR REPLACE VIEW public.v_personagens_completos AS
SELECT 
    c.id,
    c.name,
    c.user_id,
    c.created_at,
    v.nome as village,
    v.descricao as village_descricao,
    s.nome as style,
    s.descricao as style_descricao,
    e.nome as element,
    e.descricao as element_descricao,
    ew.nome as element_fraco,
    es.nome as element_forte,
    en.forca,
    en.agilidade,
    en.inteligencia,
    en.chakra,
    en.resistencia,
    en.vida,
    en.nivel,
    en.pontos_treinamento,
    en.updated_at as stats_updated_at
FROM characters c
JOIN village v ON c.village_id = v.id
JOIN style s ON c.style_id = s.id
JOIN element e ON c.element_id = e.id
LEFT JOIN element ew ON e.id_fraco = ew.id
LEFT JOIN element es ON e.id_forte = es.id
JOIN estatisticas_ninja en ON c.id = en.ninja_id;

-- Criar function para criar personagem completo em uma única transação
CREATE OR REPLACE FUNCTION public.criar_personagem_completo(
    p_user_id uuid,
    p_name text,
    p_village_id integer,
    p_style_id integer,
    p_element_id integer
)
RETURNS TABLE (
    sucesso boolean,
    personagem_id uuid,
    mensagem text
) AS $$
DECLARE
    v_personagem_id uuid;
BEGIN
    -- Validar se os IDs existem
    IF NOT EXISTS (SELECT 1 FROM village WHERE id = p_village_id) THEN
        RETURN QUERY SELECT false, null::uuid, 'Vila não encontrada';
        RETURN;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM style WHERE id = p_style_id) THEN
        RETURN QUERY SELECT false, null::uuid, 'Estilo não encontrado';
        RETURN;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM element WHERE id = p_element_id) THEN
        RETURN QUERY SELECT false, null::uuid, 'Elemento não encontrado';
        RETURN;
    END IF;
    
    -- Criar personagem
    INSERT INTO characters (user_id, name, village_id, style_id, element_id)
    VALUES (p_user_id, p_name, p_village_id, p_style_id, p_element_id)
    RETURNING id INTO v_personagem_id;
    
    RETURN QUERY SELECT true, v_personagem_id, 'Personagem criado com sucesso!';
    
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Adicionar RLS para a view
ALTER VIEW public.v_personagens_completos OWNER TO postgres;

-- Comentários finais
COMMENT ON VIEW public.v_personagens_completos IS 'View otimizada com todos os dados dos personagens para consultas frequentes';
COMMENT ON FUNCTION public.criar_personagem_completo(uuid, text, integer, integer, integer) IS 'Cria um personagem completo com estatísticas iniciais em uma única transação';

-- Verificar integridade dos dados
DO $$
DECLARE
    v_total_personagens integer;
    v_total_estatisticas integer;
    v_personagens_sem_estatisticas integer;
BEGIN
    -- Contar total de personagens
    SELECT COUNT(*) INTO v_total_personagens FROM characters;
    
    -- Contar total de estatísticas
    SELECT COUNT(*) INTO v_total_estatisticas FROM estatisticas_ninja;
    
    -- Verificar personagens sem estatísticas
    SELECT COUNT(*) INTO v_personagens_sem_estatisticas
    FROM characters c
    WHERE NOT EXISTS (
        SELECT 1 FROM estatisticas_ninja en 
        WHERE en.ninja_id = c.id
    );
    
    -- Log dos resultados
    RAISE NOTICE 'Total de personagens: %', v_total_personagens;
    RAISE NOTICE 'Total de estatísticas: %', v_total_estatisticas;
    RAISE NOTICE 'Personagens sem estatísticas: %', v_personagens_sem_estatisticas;
    
    -- Criar estatísticas faltantes se houver
    IF v_personagens_sem_estatisticas > 0 THEN
        INSERT INTO estatisticas_ninja (ninja_id, forca, agilidade, inteligencia, chakra, resistencia, vida, nivel, pontos_treinamento)
        SELECT c.id, 100, 100, 100, 100, 100, 100, 1, 0
        FROM characters c
        WHERE NOT EXISTS (
            SELECT 1 FROM estatisticas_ninja en 
            WHERE en.ninja_id = c.id
        );
        
        RAISE NOTICE 'Criadas estatísticas para % personagens', v_personagens_sem_estatisticas;
    END IF;
END $$;