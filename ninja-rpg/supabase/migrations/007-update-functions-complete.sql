-- Atualizar triggers e functions para compatibilidade com a nova estrutura
-- Esta migração garante que as functions existentes funcionem com os novos relacionamentos

-- Dropar triggers dependentes primeiro
DROP TRIGGER IF EXISTS trigger_criar_estatisticas ON characters;

-- Dropar functions existentes antes de recriá-las
DROP FUNCTION IF EXISTS public.criar_estatisticas_ninja();
DROP FUNCTION IF EXISTS public.obter_personagem_completo(uuid);
DROP FUNCTION IF EXISTS public.listar_personagens_usuario(uuid);
DROP FUNCTION IF EXISTS public.verificar_vantagem_elemento(integer, integer);
DROP FUNCTION IF EXISTS public.aplicar_treinamento(uuid, text, integer);

-- Atualizar a function de criação de estatísticas
CREATE OR REPLACE FUNCTION public.criar_estatisticas_ninja()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.estatisticas_ninja (
        ninja_id,
        forca,
        agilidade,
        inteligencia,
        chakra,
        resistencia,
        vida,
        nivel,
        pontos_treinamento
    ) VALUES (
        NEW.id,
        100,
        100,
        100,
        100,
        100,
        100,
        1,
        0
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar function para obter personagem completo com relacionamentos
CREATE OR REPLACE FUNCTION public.obter_personagem_completo(p_character_id uuid)
RETURNS TABLE (
    id uuid,
    name text,
    user_id uuid,
    village_name text,
    style_name text,
    element_name text,
    element_weak text,
    element_strong text,
    forca integer,
    agilidade integer,
    inteligencia integer,
    chakra integer,
    resistencia integer,
    vida integer,
    nivel integer,
    pontos_treinamento integer,
    created_at timestamptz
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id,
        c.name,
        c.user_id,
        v.nome as village_name,
        s.nome as style_name,
        e.nome as element_name,
        ew.nome as element_weak,
        es.nome as element_strong,
        en.forca,
        en.agilidade,
        en.inteligencia,
        en.chakra,
        en.resistencia,
        en.vida,
        en.nivel,
        en.pontos_treinamento,
        c.created_at
    FROM characters c
    JOIN village v ON c.village_id = v.id
    JOIN style s ON c.style_id = s.id
    JOIN element e ON c.element_id = e.id
    LEFT JOIN element ew ON e.id_fraco = ew.id
    LEFT JOIN element es ON e.id_forte = es.id
    JOIN estatisticas_ninja en ON c.id = en.ninja_id
    WHERE c.id = p_character_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar function para listar personagens do usuário com detalhes
CREATE OR REPLACE FUNCTION public.listar_personagens_usuario(p_user_id uuid)
RETURNS TABLE (
    id uuid,
    name text,
    village_name text,
    style_name text,
    element_name text,
    nivel integer,
    created_at timestamptz
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.id,
        c.name,
        v.nome as village_name,
        s.nome as style_name,
        e.nome as element_name,
        en.nivel,
        c.created_at
    FROM characters c
    JOIN village v ON c.village_id = v.id
    JOIN style s ON c.style_id = s.id
    JOIN element e ON c.element_id = e.id
    JOIN estatisticas_ninja en ON c.id = en.ninja_id
    WHERE c.user_id = p_user_id
    ORDER BY c.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar function para verificar vantagem de elemento no combate
CREATE OR REPLACE FUNCTION public.verificar_vantagem_elemento(
    p_elemento_atacante integer,
    p_elemento_defensor integer
)
RETURNS TABLE (
    tem_vantagem boolean,
    mensagem text
) AS $$
DECLARE
    v_elemento_forte integer;
    v_nome_atacante text;
    v_nome_defensor text;
BEGIN
    -- Obter informações do elemento atacante
    SELECT e.nome, e.id_forte INTO v_nome_atacante, v_elemento_forte
    FROM element e
    WHERE e.id = p_elemento_atacante;
    
    -- Obter informações do elemento defensor
    SELECT e.nome INTO v_nome_defensor
    FROM element e
    WHERE e.id = p_elemento_defensor;
    
    -- Verificar vantagem
    IF v_elemento_forte = p_elemento_defensor THEN
        RETURN QUERY SELECT true, format('%s é forte contra %s!', v_nome_atacante, v_nome_defensor);
    ELSIF p_elemento_atacante = p_elemento_defensor THEN
        RETURN QUERY SELECT false, format('%s contra %s - neutro', v_nome_atacante, v_nome_defensor);
    ELSE
        -- Verificar se o defensor tem vantagem contra o atacante
        SELECT e.id_forte INTO v_elemento_forte
        FROM element e
        WHERE e.id = p_elemento_defensor;
        
        IF v_elemento_forte = p_elemento_atacante THEN
            RETURN QUERY SELECT false, format('%s é fraco contra %s!', v_nome_atacante, v_nome_defensor);
        ELSE
            RETURN QUERY SELECT false, format('%s contra %s - sem vantagem especial', v_nome_atacante, v_nome_defensor);
        END IF;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar function para aplicar treinamento com validação melhorada
CREATE OR REPLACE FUNCTION public.aplicar_treinamento(
    p_ninja_id uuid,
    p_atributo text,
    p_pontos integer
)
RETURNS TABLE (
    sucesso boolean,
    mensagem text,
    novo_valor integer,
    pontos_restantes integer
) AS $$
DECLARE
    v_pontos_atuais integer;
    v_valor_atual integer;
    v_novo_valor integer;
    v_atributo_valido text[] := ARRAY['forca', 'agilidade', 'inteligencia', 'chakra', 'resistencia', 'vida'];
BEGIN
    -- Validar atributo
    IF NOT p_atributo = ANY(v_atributo_valido) THEN
        RETURN QUERY SELECT false, 'Atributo inválido. Use: forca, agilidade, inteligencia, chakra, resistencia, vida', 0, 0;
        RETURN;
    END IF;
    
    -- Validar pontos positivos
    IF p_pontos <= 0 THEN
        RETURN QUERY SELECT false, 'Pontos de treinamento devem ser positivos', 0, 0;
        RETURN;
    END IF;
    
    -- Obter pontos de treinamento disponíveis
    SELECT en.pontos_treinamento INTO v_pontos_atuais
    FROM estatisticas_ninja en
    WHERE en.ninja_id = p_ninja_id;
    
    IF v_pontos_atuais IS NULL THEN
        RETURN QUERY SELECT false, 'Personagem não encontrado', 0, 0;
        RETURN;
    END IF;
    
    -- Verificar se há pontos suficientes
    IF v_pontos_atuais < p_pontos THEN
        RETURN QUERY SELECT false, format('Pontos de treinamento insuficientes. Disponível: %s', v_pontos_atuais), 0, v_pontos_atuais;
        RETURN;
    END IF;
    
    -- Obter valor atual do atributo
    EXECUTE format('SELECT %I FROM estatisticas_ninja WHERE ninja_id = $1', p_atributo)
    INTO v_valor_atual
    USING p_ninja_id;
    
    -- Calcular novo valor (mínimo 1)
    v_novo_valor := GREATEST(v_valor_atual + p_pontos, 1);
    
    -- Aplicar treinamento
    EXECUTE format('
        UPDATE estatisticas_ninja 
        SET %I = $1, pontos_treinamento = pontos_treinamento - $2, updated_at = now()
        WHERE ninja_id = $3
        RETURNING %I, pontos_treinamento', p_atributo, p_atributo)
    INTO v_novo_valor, v_pontos_atuais
    USING v_novo_valor, p_pontos, p_ninja_id;
    
    RETURN QUERY SELECT true, format('%s aumentada em %s pontos!', initcap(p_atributo), p_pontos), v_novo_valor, v_pontos_atuais;
    
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recriar o trigger para criar estatísticas
CREATE TRIGGER trigger_criar_estatisticas
    AFTER INSERT ON characters
    FOR EACH ROW
    EXECUTE FUNCTION public.criar_estatisticas_ninja();

-- Comentários para documentação
COMMENT ON FUNCTION public.criar_estatisticas_ninja() IS 'Cria estatísticas iniciais para novo personagem';
COMMENT ON FUNCTION public.obter_personagem_completo(uuid) IS 'Obtém dados completos de um personagem incluindo relacionamentos';
COMMENT ON FUNCTION public.listar_personagens_usuario(uuid) IS 'Lista personagens de um usuário com informações básicas';
COMMENT ON FUNCTION public.verificar_vantagem_elemento(integer, integer) IS 'Verifica vantagem de elemento no combate entre dois elementos';
COMMENT ON FUNCTION public.aplicar_treinamento(uuid, text, integer) IS 'Aplica pontos de treinamento em atributos do personagem';
COMMENT ON TRIGGER trigger_criar_estatisticas ON characters IS 'Trigger automática para criar estatísticas quando novo personagem é criado';