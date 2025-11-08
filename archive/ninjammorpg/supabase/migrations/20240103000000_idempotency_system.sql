-- Sistema de Idempotência para POSTs sensíveis
-- Seguindo as especificações do user_rules.md (seções 5.1, API 2, 8, 14, 20, 26)

-- Tabela para armazenar respostas idempotentes
CREATE TABLE IF NOT EXISTS idempotency_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    idempotency_key VARCHAR(255) NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    method VARCHAR(10) NOT NULL, -- POST, PUT, DELETE, etc.
    endpoint VARCHAR(255) NOT NULL, -- Caminho do endpoint
    request_body_hash VARCHAR(64), -- Hash do corpo da requisição para validação
    response_status INTEGER NOT NULL,
    response_headers JSONB,
    response_body JSONB,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_key ON idempotency_keys(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_user ON idempotency_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_expires ON idempotency_keys(expires_at);
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_composite ON idempotency_keys(user_id, endpoint, method);

-- Função para limpar chaves expiradas
CREATE OR REPLACE FUNCTION limpar_chaves_idempotencia_expiradas()
RETURNS INTEGER AS $$
BEGIN
    DELETE FROM idempotency_keys WHERE expires_at < NOW();
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql;

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION atualizar_updated_at_idempotency_keys()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para updated_at
DROP TRIGGER IF EXISTS trg_atualizar_updated_at_idempotency_keys ON idempotency_keys;
CREATE TRIGGER trg_atualizar_updated_at_idempotency_keys
    BEFORE UPDATE ON idempotency_keys
    FOR EACH ROW
    EXECUTE FUNCTION atualizar_updated_at_idempotency_keys();

-- Permissões para acesso
GRANT ALL PRIVILEGES ON idempotency_keys TO authenticated;
GRANT SELECT ON idempotency_keys TO anon;

-- RLS (Row Level Security) - usuários só podem ver suas próprias chaves
ALTER TABLE idempotency_keys ENABLE ROW LEVEL SECURITY;

-- Política para leitura - usuários só podem ver suas próprias chaves
CREATE POLICY pol_idempotency_keys_select ON idempotency_keys
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

-- Política para inserção - qualquer usuário autenticado pode criar
CREATE POLICY pol_idempotency_keys_insert ON idempotency_keys
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Política para atualização - usuários só podem atualizar suas próprias chaves
CREATE POLICY pol_idempotency_keys_update ON idempotency_keys
    FOR UPDATE TO authenticated
    USING (auth.uid() = user_id);

-- Política para exclusão - limpeza de chaves expiradas (sistema)
CREATE POLICY pol_idempotency_keys_delete ON idempotency_keys
    FOR DELETE TO authenticated
    USING (auth.uid() = user_id);

-- Comentários para documentação
COMMENT ON TABLE idempotency_keys IS 'Armazena respostas idempotentes para garantir que operações POST não sejam executadas duplicadas';
COMMENT ON COLUMN idempotency_keys.idempotency_key IS 'Chave única fornecida pelo cliente via header Idempotency-Key';
COMMENT ON COLUMN idempotency_keys.user_id IS 'ID do usuário que fez a requisição';
COMMENT ON COLUMN idempotency_keys.method IS 'Método HTTP da requisição';
COMMENT ON COLUMN idempotency_keys.endpoint IS 'Caminho do endpoint';
COMMENT ON COLUMN idempotency_keys.request_body_hash IS 'Hash SHA256 do corpo da requisição para validar consistência';
COMMENT ON COLUMN idempotency_keys.response_status IS 'Status HTTP da resposta armazenada';
COMMENT ON COLUMN idempotency_keys.response_headers IS 'Headers da resposta armazenada';
COMMENT ON COLUMN idempotency_keys.response_body IS 'Corpo da resposta armazenada';
COMMENT ON COLUMN idempotency_keys.expires_at IS 'Data/hora de expiração da chave idempotente';

-- Configuração de expiração padrão (24 horas)
-- Isso pode ser ajustado conforme necessidade do negócio
-- Para operações críticas como pagamentos, pode ser 7 dias
-- Para opera