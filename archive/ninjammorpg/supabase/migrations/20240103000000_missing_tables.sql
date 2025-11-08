-- Migration para adicionar tabelas ausentes e corrigir referências
-- Data: 2024-01-15

-- Criar tabela vilarejos (alias para dominios para manter compatibilidade)
-- Usar tipo texto já que tipo_dominio é um tipo customizado que já existe
CREATE TABLE vilarejos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL UNIQUE,
  tipo TEXT NOT NULL CHECK (tipo IN ('principal', 'secundario')),
  lider_id UUID REFERENCES usuarios(id),
  bonus_atributos JSONB DEFAULT '{}',
  populacao INTEGER DEFAULT 0,
  influencia_global INTEGER DEFAULT 0,
  recursos BIGINT DEFAULT 0,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT vilarejos_nome_check CHECK (char_length(nome) >= 3 AND char_length(nome) <= 30),
  CONSTRAINT vilarejos_influencia_check CHECK (influencia_global >= 0 AND influencia_global <= 1000)
);

-- Criar view para sincronizar vilarejos com dominios
CREATE OR REPLACE VIEW vilarejos_view AS
SELECT 
  d.id,
  d.nome,
  d.tipo,
  d.lider_id,
  d.bonus_atributos,
  d.populacao,
  d.influencia_global,
  d.recursos,
  d.criado_em
FROM dominios d;

-- Criar tabela participacoes_evento (referenciada por events/route.ts)
CREATE TABLE participacoes_evento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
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
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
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
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  data_leitura TIMESTAMP DEFAULT NOW(),
  UNIQUE(notificacao_id, usuario_id)
);

-- Criar tabela auditoria_transformacoes (documentação técnica)
CREATE TABLE auditoria_transformacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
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
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo VARCHAR(50) NOT NULL, -- 'jinchuuriki', 'elemental', etc
  quantidade INTEGER DEFAULT 0,
  data_aquisicao TIMESTAMP DEFAULT NOW(),
  UNIQUE(usuario_id, tipo)
);

-- Popular tabela vilarejos com dados dos dominios
INSERT INTO vilarejos (id, nome, tipo, lider_id, bonus_atributos, populacao, influencia_global, recursos, criado_em)
SELECT id, nome, 
       CASE WHEN tipo = 'principal' THEN 'principal' ELSE 'secundario' END,
       lider_id, bonus_atributos, populacao, influencia_global, recursos, criado_em
FROM dominios;

-- Criar trigger para manter sincronia entre vilarejos e dominios
CREATE OR REPLACE FUNCTION sync_vilarejos_with_dominios()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO vilarejos (id, nome, tipo, lider_id, bonus_atributos, populacao, influencia_global, recursos, criado_em)
    VALUES (NEW.id, NEW.nome, 
            CASE WHEN NEW.tipo = 'principal' THEN 'principal' ELSE 'secundario' END, 
            NEW.lider_id, NEW.bonus_atributos, NEW.populacao, NEW.influencia_global, NEW.recursos, NEW.criado_em);
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE vilarejos SET
      nome = NEW.nome,
      tipo = CASE WHEN NEW.tipo = 'principal' THEN 'principal' ELSE 'secundario' END,
      lider_id = NEW.lider_id,
      bonus_atributos = NEW.bonus_atributos,
      populacao = NEW.populacao,
      influencia_global = NEW.influencia_global,
      recursos = NEW.recursos
    WHERE id = NEW.id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    DELETE FROM vilarejos WHERE id = OLD.id;
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_vilarejos
AFTER INSERT OR UPDATE OR DELETE ON dominios
FOR EACH ROW EXECUTE FUNCTION sync_vilarejos_with_dominios();

-- Popular tabela transformacoes com dados iniciais
INSERT INTO transformacoes (nome, descricao, nivel_minimo, requisitos, efeitos) VALUES
('Transformação Básica', 'Transformação inicial disponível para todos os ninjas', 1, '{}', '{"ataque": 10, "defesa": 5}'),
('Transformação Intermediária', 'Transformação que requer experiência', 25, '{"experiencia": 1000}', '{"ataque": 25, "defesa": 15, "velocidade": 10}'),
('Transformação Avançada', 'Transformação poderosa para ninjas experientes', 50, '{"experiencia": 5000, "conquistas": ["missao_lendaria"]}', '{"ataque": 50, "defesa": 30, "velocidade": 25, "chakra": 100}'),
('Modo Sábio', 'Transformação lendária que concede poderes dos sábios', 75, '{"experiencia": 15000, "conquistas": ["treinamento_sabio", "missao_lendaria"]}', '{"ataque": 100, "defesa": 75, "velocidade": 50, "chakra": 250}'),
('Modo Bijuu', 'Transformação jinchuuriki que libera o poder do espírito selado', 80, '{"experiencia": 20000, "fragmentos_bijuu": 100}', '{"ataque": 150, "defesa": 100, "velocidade": 75, "chakra": 500, "regeneracao": 25}');

-- Enable RLS for new tables
ALTER TABLE vilarejos ENABLE ROW LEVEL SECURITY;
ALTER TABLE participacoes_evento ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformacoes_desbloqueadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes_globais ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes_lidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria_transformacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE fragmentos_essencia ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for new tables
CREATE POLICY "Vilarejos são visíveis publicamente" ON vilarejos
  FOR SELECT USING (true);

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
  FOR SELECT USING (auth.uid() IN (SELECT id FROM usuarios WHERE email LIKE '%admin%'));

CREATE POLICY "Fragmentos visíveis apenas para o usuário" ON fragmentos_essencia
  FOR SELECT USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem atualizar seus fragmentos" ON fragmentos_essencia
  FOR UPDATE USING (auth.uid() = usuario_id);

-- Grant permissions
GRANT SELECT ON vilarejos TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON participacoes_evento TO authenticated;
GRANT SELECT ON transformacoes TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON transformacoes_desbloqueadas TO authenticated;
GRANT SELECT ON notificacoes_globais TO anon, authenticated;
GRANT SELECT, INSERT ON notificacoes_lidas TO authenticated;
GRANT SELECT ON auditoria_transformacoes TO authenticated;
GRANT SELECT, UPDATE ON fragmentos_essencia TO authenticated;