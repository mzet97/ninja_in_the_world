-- Fix RPC to fill both ID and legacy text columns to avoid NOT NULL violations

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
    v_village_name text;
    v_style_name text;
    v_element_name text;
BEGIN
    -- Resolve names for legacy text columns
    SELECT nome INTO v_village_name FROM village WHERE id = p_village_id;
    IF v_village_name IS NULL THEN
        RETURN QUERY SELECT false, null::uuid, 'Vila não encontrada';
        RETURN;
    END IF;

    SELECT nome INTO v_style_name FROM style WHERE id = p_style_id;
    IF v_style_name IS NULL THEN
        RETURN QUERY SELECT false, null::uuid, 'Estilo não encontrado';
        RETURN;
    END IF;

    SELECT nome INTO v_element_name FROM element WHERE id = p_element_id;
    IF v_element_name IS NULL THEN
        RETURN QUERY SELECT false, null::uuid, 'Elemento não encontrado';
        RETURN;
    END IF;

    -- Insert character filling both ID columns and legacy text columns
    INSERT INTO characters (
        user_id,
        name,
        village_id,
        style_id,
        element_id,
        village,
        style,
        element
    )
    VALUES (
        p_user_id,
        p_name,
        p_village_id,
        p_style_id,
        p_element_id,
        v_village_name,
        v_style_name,
        v_element_name
    )
    RETURNING id INTO v_personagem_id;

    RETURN QUERY SELECT true, v_personagem_id, 'Personagem criado com sucesso!';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;