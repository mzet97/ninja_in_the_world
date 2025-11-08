-- Migration simplificada para adicionar tabelas essenciais que faltam
-- Data: 2024-01-15

-- Criar tabela participacoes_evento (referenciada por events/route.ts)
CREATE TABLE participacoes_evento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  evento_id UUID REFERENCES eventos_globais(id) ON DELETE CASCADE,
  data_participacao TIMESTAMP DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'ativo',
  UNIQUE(usuario_id, evento_id)
);

-- Criar tabela transformacoes (referenciada por transformations/route.ts)
CREATE TABLE transformacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(100) NOT NULL,
  descricao TEXT,
  nivel_minimo INTEGER NOT NULL,
  requisitos JSONB DEFAULT '{}',
  efeitos JSONB DEFAULT '{}',
  criado_em TIMESTAMP DEFAULT NOW()
);

-- Criar tabela transformacoes_desbloqueadas (referenciada por transformations/route.ts)
CREATE TABLE transformacoes_desbloqueadas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  transformacao_id UUID REFERENCES transformacoes(id) ON DELETE CASCADE,
  data_desbloqueio TIMESTAMP DEFAULT NOW(),
  UNIQUE(usuario_id, transformacao_id)
);

-- Criar tabela notificacoes_globais (documentação técnica)
CREATE TABLE notificacoes_globais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo VARCHAR(200) NOT NULL,
  mensagem TEXT NOT NULL,
  tipo VARCHAR(50) NOT NULL,
  prioridade VARCHAR(20) DEFAULT 'normal',
  data_criacao TIMESTAMP DEFAULT NOW(),
  data_expiracao TIMESTAMP,
  metadados JSONB DEFAULT '{}'
);

-- Criar tabela notificacoes_lidas (documentação técnica)
CREATE TABLE notificacoes_lidas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notificacao_id UUID REFERENCES notificacoes_globais(id) ON DELETE CASCADE,
  usuario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data_leitura TIMESTAMP DEFAULT NOW(),
  UNIQUE(notificacao_id, usuario_id)
);

-- Criar tabela auditoria_transformacoes (documentação técnica)
CREATE TABLE auditoria_transformacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  transformacao_id UUID REFERENCES transformacoes(id) ON DELETE CASCADE,
  acao VARCHAR(20) NOT NULL, -- 'ativar', 'desativar'
  data_acao TIMESTAMP DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT,
  metadados JSONB DEFAULT '{}'
);

-- Criar tabela fragmentos_essencia (documentação técnica - Jinchuuriki)
CREATE TABLE fragmentos_essencia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo VARCHAR(50) NOT NULL, -- 'jinchuuriki', 'elemental', etc
  quantidade INTEGER DEFAULT 0,
  data_aquisicao TIMESTAMP DEFAULT NOW(),
  UNIQUE(usuario_id, tipo)
);

-- Popular tabela transformacoes com dados iniciais
INSERT INTO transformacoes (nome, descricao, nivel_minimo, requisitos, efeitos) VALUES
('Transformação Básica', 'Transformação inicial disponível para todos os ninjas', 1, '{}', '{"ataque": 10, "defesa": 5}'),
('Transformação Intermediária', 'Transformação que requer experiência', 25, '{"experiencia": 1000}', '{"ataque": 25, "defesa": 15, "velocidade": 10}'),
('Transformação Avançada', 'Transformação poderosa para ninjas experientes', 50, '{"experiencia": 5000, "conquistas": ["missao_lendaria"]}', '{"ataque": 50, "defesa": 30, "velocidade": 25, "chakra": 100}'),
('Modo Sábio', 'Transformação lendária que concede poderes dos sábios', 75, '{"experiencia": 15000, "conquistas": ["treinamento_sabio", "missao_lendaria"]}', '{"ataque": 100, "defesa": 75, "velocidade": 50, "chakra": 250}'),
('Modo Bijuu', 'Transformação jinchuuriki que libera o poder do espírito selado', 80, '{"experiencia": 20000, "fragmentos_bijuu": 100}', '{"ataque": 150, "defesa": 100, "velocidade": 75, "chakra": 500, "regeneracao": 25}');

-- Enable RLS for new tables
ALTER TABLE participacoes_evento ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformacoes_desbloqueadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes_globais ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes_lidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria_transformacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE fragmentos_essencia ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for new tables
CREATE POLICY "Participações visíveis apenas para o usuário" ON participacoes_evento
  FOR SELECT USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem criar suas próprias participações" ON participacoes_evento
  FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem deletar suas próprias participações" ON participacoes_evento
  FOR DELETE USING (auth.uid() = usuario_id);

CREATE POLICY "Transformações são visíveis publicamente" ON transformacoes
  FOR SELECT USING (true);

CREATE POLICY "Transformações desbloqueadas visíveis apenas para o usuário" ON transformacoes_desbloqueadas
  FOR SELECT USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem desbloquear transformações" ON transformacoes_desbloqueadas
  FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem remover transformações desbloqueadas" ON transformacoes_desbloqueadas
  FOR DELETE USING (auth.uid() = usuario_id);

CREATE POLICY "Notificações globais visíveis publicamente" ON notificacoes_globais
  FOR SELECT USING (true);

CREATE POLICY "Leitura de notificações visível apenas para o usuário" ON notificacoes_lidas
  FOR SELECT USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem marcar notificações como lidas" ON notificacoes_lidas
  FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Auditoria visível apenas para admin" ON auditoria_transformacoes
  FOR SELECT USING (auth.uid() IN (SELECT id FROM auth.users WHERE email LIKE '%admin%'));

CREATE POLICY "Fragmentos visíveis apenas para o usuário" ON fragmentos_essencia
  FOR SELECT USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem atualizar seus fragmentos" ON fragmentos_essencia
  FOR UPDATE USING (auth.uid() = usuario_id);

-- Grant permissions
GRANT SELECT ON participacoes_evento TO anon, authenticated;
GRANT INSERT, DELETE ON participacoes_evento TO authenticated;

GRANT SELECT ON transformacoes TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON transformacoes_desbloqueadas TO authenticated;

GRANT SELECT ON notificacoes_globais TO anon, authenticated;
GRANT SELECT, INSERT ON notificacoes_lidas TO authenticated;

GRANT SELECT ON auditoria_transformacoes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON fragmentos_essencia TO authenticated;