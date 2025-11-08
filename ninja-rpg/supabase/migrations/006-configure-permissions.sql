-- Configurar permissões para as tabelas do sistema ninja
-- Esta migração garante que os usuários autenticados e anônimos tenham as permissões adequadas

-- Permissões para a tabela village
GRANT SELECT ON village TO anon;
GRANT SELECT ON village TO authenticated;

-- Permissões para a tabela style
GRANT SELECT ON style TO anon;
GRANT SELECT ON style TO authenticated;

-- Permissões para a tabela element
GRANT SELECT ON element TO anon;
GRANT SELECT ON element TO authenticated;

-- Permissões para a tabela characters
GRANT SELECT ON characters TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON characters TO authenticated;

-- Permissões para a tabela characters_new (se existir)
GRANT SELECT ON characters_new TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON characters_new TO authenticated;

-- Permissões para a tabela estatisticas_ninja
GRANT SELECT ON estatisticas_ninja TO anon;
GRANT SELECT, INSERT, UPDATE ON estatisticas_ninja TO authenticated;

-- Criar políticas RLS para as tabelas se ainda não existirem

-- Políticas para characters
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;

-- Usuários podem ver todos os personagens
CREATE POLICY "Ver personagens" ON characters
    FOR SELECT
    USING (true);

-- Usuários só podem modificar seus próprios personagens
CREATE POLICY "Modificar próprio personagem" ON characters
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Políticas para characters_new (se existir)
ALTER TABLE characters_new ENABLE ROW LEVEL SECURITY;

-- Usuários podem ver todos os personagens
CREATE POLICY "Ver personagens new" ON characters_new
    FOR SELECT
    USING (true);

-- Usuários só podem modificar seus próprios personagens
CREATE POLICY "Modificar próprio personagem new" ON characters_new
    FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Políticas para estatisticas_ninja
ALTER TABLE estatisticas_ninja ENABLE ROW LEVEL SECURITY;

-- Usuários podem ver estatísticas de todos os personagens
CREATE POLICY "Ver estatísticas" ON estatisticas_ninja
    FOR SELECT
    USING (true);

-- Usuários só podem modificar estatísticas de seus próprios personagens
CREATE POLICY "Modificar próprias estatísticas" ON estatisticas_ninja
    FOR ALL
    TO authenticated
    USING (EXISTS (
        SELECT 1 FROM characters 
        WHERE characters.id = estatisticas_ninja.ninja_id 
        AND characters.user_id = auth.uid()
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM characters 
        WHERE characters.id = estatisticas_ninja.ninja_id 
        AND characters.user_id = auth.uid()
    ));

-- Comentários descritivos para documentação
COMMENT ON TABLE village IS 'Tabela de vilas ninja com informações básicas';
COMMENT ON TABLE style IS 'Tabela de estilos de luta ninja (Genjutsu, Ninjutsu, Taijutsu, Shinjutsu)';
COMMENT ON TABLE element IS 'Tabela de elementos com relações de vantagem/desvantagem no combate';
COMMENT ON TABLE characters IS 'Tabela principal de personagens com relacionamentos normalizados';
COMMENT ON TABLE characters_new IS 'Tabela alternativa de personagens (mantida para compatibilidade)';
COMMENT ON TABLE estatisticas_ninja IS 'Tabela de estatísticas e atributos dos personagens ninja';