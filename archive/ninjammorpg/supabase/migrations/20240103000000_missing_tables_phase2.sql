-- Migration: Missing Tables for Phase 2 Implementation
-- Created: 2024-01-03
-- Purpose: Create missing tables identified in FASE 2 of the action plan
-- Note: This migration depends on existing tables (personagens, eventos_globais, espiritos_primordiais, usuarios)

-- Event participations table (referenced by /api/events)
CREATE TABLE participacoes_evento (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  personagem_id UUID NOT NULL REFERENCES personagens(id) ON DELETE CASCADE,
  evento_id UUID NOT NULL REFERENCES eventos_globais(id) ON DELETE CASCADE,
  pontos_conquistados INTEGER DEFAULT 0,
  posicao_ranking INTEGER,
  recompensas_recebidas JSONB DEFAULT '[]',
  entrou_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT participacoes_pontos_check CHECK (pontos_conquistados >= 0),
  CONSTRAINT participacoes_posicao_check CHECK (posicao_ranking IS NULL OR posicao_ranking > 0),
  UNIQUE(personagem_id, evento_id)
);

-- Transformations catalog table (referenced by /api/transformations)
CREATE TABLE transformacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL UNIQUE,
  descricao TEXT NOT NULL,
  nivel_minimo INTEGER NOT NULL DEFAULT 1,
  nivel_maximo INTEGER,
  requisitos_atributos JSONB DEFAULT '{}',
  requisitos_conquistas TEXT[] DEFAULT '{}',
  bonus_atributos JSONB NOT NULL DEFAULT '{}',
  habilidades TEXT[] DEFAULT '{}',
  duracao_segundos INTEGER DEFAULT 300,
  cooldown_segundos INTEGER DEFAULT 600,
  custo_chakra INTEGER DEFAULT 100,
  raridade TEXT DEFAULT 'comum' CHECK (raridade IN ('comum', 'raro', 'epico', 'lendario')),
  icone TEXT,
  efeitos_visuais TEXT[] DEFAULT '{}',
  ativa BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT transformacoes_nivel_minimo_check CHECK (nivel_minimo >= 1 AND nivel_minimo <= 100),
  CONSTRAINT transformacoes_nivel_maximo_check CHECK (nivel_maximo IS NULL OR (nivel_maximo >= nivel_minimo AND nivel_maximo <= 100)),
  CONSTRAINT transformacoes_duracao_check CHECK (duracao_segundos > 0),
  CONSTRAINT transformacoes_cooldown_check CHECK (cooldown_segundos >= 0),
  CONSTRAINT transformacoes_custo_check CHECK (custo_chakra >= 0)
);

-- Unlocked transformations table (referenced by /api/transformations)
CREATE TABLE transformacoes_desbloqueadas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  personagem_id UUID NOT NULL REFERENCES personagens(id) ON DELETE CASCADE,
  transformacao_id UUID NOT NULL REFERENCES transformacoes(id) ON DELETE CASCADE,
  desbloqueado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  nivel_atual INTEGER DEFAULT 1,
  experiencia INTEGER DEFAULT 0,
  usos_totais INTEGER DEFAULT 0,
  ultimo_uso TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT transformacoes_nivel_atual_check CHECK (nivel_atual >= 1 AND nivel_atual <= 10),
  CONSTRAINT transformacoes_experiencia_check CHECK (experiencia >= 0),
  CONSTRAINT transformacoes_usos_check CHECK (usos_totais >= 0),
  UNIQUE(personagem_id, transformacao_id)
);

-- Global notifications table (mentioned in documentation)
CREATE TABLE notificacoes_globais (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo TEXT NOT NULL,
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  prioridade TEXT DEFAULT 'media' CHECK (prioridade IN ('baixa', 'media', 'alta', 'critica')),
  alvo_tipo TEXT DEFAULT 'todos' CHECK (alvo_tipo IN ('todos', 'vila', 'personagem', 'evento')),
  alvo_id UUID,
  dados_adicionais JSONB DEFAULT '{}',
  expira_em TIMESTAMP WITH TIME ZONE,
  ativa BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  criado_por UUID REFERENCES usuarios(id),
  
  CONSTRAINT notificacoes_globais_titulo_check CHECK (char_length(titulo) >= 3 AND char_length(titulo) <= 200),
  CONSTRAINT notificacoes_globais_mensagem_check CHECK (char_length(mensagem) >= 10 AND char_length(mensagem) <= 1000)
);

-- Read notifications table (mentioned in documentation)
CREATE TABLE notificacoes_lidas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  notificacao_id UUID NOT NULL REFERENCES notificacoes_globais(id) ON DELETE CASCADE,
  personagem_id UUID NOT NULL REFERENCES personagens(id) ON DELETE CASCADE,
  lida_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(notificacao_id, personagem_id)
);

-- Transformation audit table (mentioned in documentation)
CREATE TABLE auditoria_transformacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  personagem_id UUID NOT NULL REFERENCES personagens(id),
  transformacao_id UUID NOT NULL REFERENCES transformacoes(id),
  tipo_acao TEXT NOT NULL CHECK (tipo_acao IN ('ativacao', 'desativacao', 'nivel_up', 'desbloqueio', 'suspensao')),
  nivel_anterior INTEGER,
  nivel_novo INTEGER,
  atributos_anteriores JSONB,
  atributos_novos JSONB,
  motivo TEXT,
  ip_address INET,
  user_agent TEXT,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT auditoria_niveis_check CHECK (
    (tipo_acao != 'nivel_up') OR 
    (nivel_anterior IS NOT NULL AND nivel_novo IS NOT NULL AND nivel_novo > nivel_anterior)
  )
);

-- Essence fragments table (mentioned in documentation - Jinchuuriki system)
CREATE TABLE fragmentos_essencia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  personagem_id UUID NOT NULL REFERENCES personagens(id) ON DELETE CASCADE,
  espirito_id UUID NOT NULL REFERENCES espiritos_primordiais(id) ON DELETE CASCADE,
  quantidade INTEGER NOT NULL DEFAULT 0,
  qualidade TEXT DEFAULT 'comum' CHECK (qualidade IN ('comum', 'incomum', 'raro', 'epico', 'lendario')),
  origem TEXT DEFAULT 'combate' CHECK (origem IN ('combate', 'missao', 'evento', 'sintese')),
  obtido_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT fragmentos_quantidade_check CHECK (quantidade > 0 AND quantidade <= 100),
  UNIQUE(personagem_id, espirito_id)
);

-- Create indexes for performance
CREATE INDEX idx_participacoes_evento_personagem ON participacoes_evento(personagem_id);
CREATE INDEX idx_participacoes_evento_evento ON participacoes_evento(evento_id);
CREATE INDEX idx_participacoes_evento_pontos ON participacoes_evento(pontos_conquistados DESC);
CREATE INDEX idx_participacoes_evento_posicao ON participacoes_evento(posicao_ranking);

CREATE INDEX idx_transformacoes_nivel_minimo ON transformacoes(nivel_minimo);
CREATE INDEX idx_transformacoes_raridade ON transformacoes(raridade);
CREATE INDEX idx_transformacoes_ativa ON transformacoes(ativa);

CREATE INDEX idx_transformacoes_desbloqueadas_personagem ON transformacoes_desbloqueadas(personagem_id);
CREATE INDEX idx_transformacoes_desbloqueadas_transformacao ON transformacoes_desbloqueadas(transformacao_id);
CREATE INDEX idx_transformacoes_desbloqueadas_nivel ON transformacoes_desbloqueadas(nivel_atual);

CREATE INDEX idx_notificacoes_globais_tipo ON notificacoes_globais(tipo);
CREATE INDEX idx_notificacoes_globais_prioridade ON notificacoes_globais(prioridade);
CREATE INDEX idx_notificacoes_globais_ativa ON notificacoes_globais(ativa);
CREATE INDEX idx_notificacoes_globais_expira ON notificacoes_globais(expira_em);
CREATE INDEX idx_notificacoes_globais_alvo ON notificacoes_globais(alvo_tipo, alvo_id);

CREATE INDEX idx_notificacoes_lidas_notificacao ON notificacoes_lidas(notificacao_id);
CREATE INDEX idx_notificacoes_lidas_personagem ON notificacoes_lidas(personagem_id);
CREATE INDEX idx_notificacoes_lidas_lida ON notificacoes_lidas(lida_em);

CREATE INDEX idx_auditoria_transformacoes_personagem ON auditoria_transformacoes(personagem_id);
CREATE INDEX idx_auditoria_transformacoes_transformacao ON auditoria_transformacoes(transformacao_id);
CREATE INDEX idx_auditoria_transformacoes_acao ON auditoria_transformacoes(tipo_acao);
CREATE INDEX idx_auditoria_transformacoes_data ON auditoria_transformacoes(criado_em DESC);

CREATE INDEX idx_fragmentos_essencia_personagem ON fragmentos_essencia(personagem_id);
CREATE INDEX idx_fragmentos_essencia_espirito ON fragmentos_essencia(espirito_id);
CREATE INDEX idx_fragmentos_essencia_qualidade ON fragmentos_essencia(qualidade);
CREATE INDEX idx_fragmentos_essencia_origem ON fragmentos_essencia(origem);

-- Enable Row Level Security (RLS)
ALTER TABLE participacoes_evento ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformacoes_desbloqueadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes_globais ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes_lidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria_transformacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE fragmentos_essencia ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Event participations policies
CREATE POLICY "Participações visíveis apenas para o dono" ON participacoes_evento
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem criar suas próprias participações" ON participacoes_evento
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem atualizar suas próprias participações" ON participacoes_evento
  FOR UPDATE USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

-- Transformations catalog policies (public read)
CREATE POLICY "Transformações visíveis publicamente" ON transformacoes
  FOR SELECT USING (true);

CREATE POLICY "Apenas admins podem criar transformações" ON transformacoes
  FOR INSERT WITH CHECK (auth.uid() IN (SELECT id FROM usuarios WHERE email LIKE '%@admin%'));

CREATE POLICY "Apenas admins podem atualizar transformações" ON transformacoes
  FOR UPDATE USING (auth.uid() IN (SELECT id FROM usuarios WHERE email LIKE '%@admin%'));

-- Unlocked transformations policies
CREATE POLICY "Transformações desbloqueadas visíveis apenas para o dono" ON transformacoes_desbloqueadas
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem criar suas próprias transformações desbloqueadas" ON transformacoes_desbloqueadas
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem atualizar suas próprias transformações" ON transformacoes_desbloqueadas
  FOR UPDATE USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

-- Global notifications policies (public read)
CREATE POLICY "Notificações globais visíveis publicamente" ON notificacoes_globais
  FOR SELECT USING (ativa = true AND (expira_em IS NULL OR expira_em > NOW()));

CREATE POLICY "Apenas admins podem criar notificações globais" ON notificacoes_globais
  FOR INSERT WITH CHECK (auth.uid() IN (SELECT id FROM usuarios WHERE email LIKE '%@admin%'));

CREATE POLICY "Apenas admins podem atualizar notificações globais" ON notificacoes_globais
  FOR UPDATE USING (auth.uid() IN (SELECT id FROM usuarios WHERE email LIKE '%@admin%'));

-- Read notifications policies
CREATE POLICY "Notificações lidas visíveis apenas para o dono" ON notificacoes_lidas
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem marcar notificações como lidas" ON notificacoes_lidas
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

-- Transformation audit policies (admin only)
CREATE POLICY "Auditoria visível apenas para admins" ON auditoria_transformacoes
  FOR SELECT USING (auth.uid() IN (SELECT id FROM usuarios WHERE email LIKE '%@admin%'));

CREATE POLICY "Apenas sistema pode criar auditoria" ON auditoria_transformacoes
  FOR INSERT WITH CHECK (auth.uid() IN (SELECT id FROM usuarios WHERE email LIKE '%@system%'));

-- Essence fragments policies
CREATE POLICY "Fragmentos visíveis apenas para o dono" ON fragmentos_essencia
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem criar seus próprios fragmentos" ON fragmentos_essencia
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem atualizar seus próprios fragmentos" ON fragmentos_essencia
  FOR UPDATE USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

-- Grant permissions to anon and authenticated roles
GRANT SELECT ON participacoes_evento TO anon, authenticated;
GRANT INSERT, UPDATE ON participacoes_evento TO authenticated;

GRANT SELECT ON transformacoes TO anon, authenticated;
GRANT INSERT, UPDATE ON transformacoes TO authenticated;

GRANT SELECT ON transformacoes_desbloqueadas TO anon, authenticated;
GRANT INSERT, UPDATE ON transformacoes_desbloqueadas TO authenticated;

GRANT SELECT ON notificacoes_globais TO anon, authenticated;
GRANT INSERT, UPDATE ON notificacoes_globais TO authenticated;

GRANT SELECT ON notificacoes_lidas TO anon, authenticated;
GRANT INSERT ON notificacoes_lidas TO authenticated;

GRANT SELECT ON auditoria_transformacoes TO authenticated;
GRANT INSERT ON auditoria_transformacoes TO authenticated;

GRANT SELECT ON fragmentos_essencia TO anon, authenticated;
GRANT INSERT, UPDATE ON fragmentos_essencia TO authenticated;

-- Create functions for automatic updates
CREATE OR REPLACE FUNCTION update_participacoes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_participacoes_evento_updated_at BEFORE UPDATE ON participacoes_evento
    FOR EACH ROW EXECUTE FUNCTION update_participacoes_updated_at();

-- Function to automatically create audit log for transformations
CREATE OR REPLACE FUNCTION auditar_transformacao()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO auditoria_transformacoes (
            personagem_id, transformacao_id, tipo_acao, nivel_novo, 
            atributos_novos, criado_em
        ) VALUES (
            NEW.personagem_id, NEW.transformacao_id, 'desbloqueio', 
            NEW.nivel_atual, jsonb_build_object(
                'experiencia', NEW.experiencia,
                'usos_totais', NEW.usos_totais
            ), NOW()
        );
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.nivel_atual != OLD.nivel_atual THEN
            INSERT INTO auditoria_transformacoes (
                personagem_id, transformacao_id, tipo_acao, nivel_anterior, nivel_novo,
                atributos_anteriores, atributos_novos, criado_em
            ) VALUES (
                NEW.personagem_id, NEW.transformacao_id, 'nivel_up', 
                OLD.nivel_atual, NEW.nivel_atual,
                jsonb_build_object('experiencia', OLD.experiencia, 'usos_totais', OLD.usos_totais),
                jsonb_build_object('experiencia', NEW.experiencia, 'usos_totais', NEW.usos_totais),
                NOW()
            );
        END IF;
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER auditar_transformacoes_changes
    AFTER INSERT OR UPDATE ON transformacoes_desbloqueadas
    FOR EACH ROW EXECUTE FUNCTION auditar_transformacao();

-- Function to update event ranking
CREATE OR REPLACE FUNCTION atualizar_ranking_evento()
RETURNS TRIGGER AS $$
BEGIN
    -- Update ranking positions based on points
    UPDATE participacoes_evento
    SET posicao_ranking = subquery.posicao
    FROM (
        SELECT id, ROW_NUMBER() OVER (ORDER BY pontos_conquistados DESC, entrou_em ASC) as posicao
        FROM participacoes_evento
        WHERE evento_id = NEW.evento_id
    ) subquery
    WHERE participacoes_evento.id = subquery.id;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_atualizar_ranking
    AFTER INSERT OR UPDATE OF pontos_conquistados ON participacoes_evento
    FOR EACH ROW EXECUTE FUNCTION atualizar_ranking_evento();

-- Comments for documentation
COMMENT ON TABLE participacoes_evento IS 'Registra participação de personagens em eventos globais';
COMMENT ON TABLE transformacoes IS 'Catálogo de transformações disponíveis no jogo';
COMMENT ON TABLE transformacoes_desbloqueadas IS 'Transformações desbloqueadas por cada personagem';
COMMENT ON TABLE notificacoes_globais IS 'Sistema de notificações globais do jogo';
COMMENT ON TABLE notificacoes_lidas IS 'Registro de notificações lidas por personagens';
COMMENT ON TABLE auditoria_transformacoes IS 'Log de auditoria para mudanças em transformações';
COMMENT ON TABLE fragmentos_essencia IS 'Fragmentos de essência coletados para transformações Jinchuuriki';