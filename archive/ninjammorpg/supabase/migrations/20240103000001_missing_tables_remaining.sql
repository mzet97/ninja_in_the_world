-- Migration: Remaining Missing Tables for Phase 2 Implementation
-- Created: 2024-01-03
-- Purpose: Create remaining missing tables and adjust existing ones

-- Event participations table (still missing)
CREATE TABLE participacoes_evento (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  evento_id UUID NOT NULL REFERENCES eventos_globais(id) ON DELETE CASCADE,
  pontos_conquistados INTEGER DEFAULT 0,
  posicao_ranking INTEGER,
  recompensas_recebidas JSONB DEFAULT '[]',
  entrou_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT participacoes_pontos_check CHECK (pontos_conquistados >= 0),
  CONSTRAINT participacoes_posicao_check CHECK (posicao_ranking IS NULL OR posicao_ranking > 0),
  UNIQUE(usuario_id, evento_id)
);

-- Add missing columns to existing tables
ALTER TABLE transformacoes 
ADD COLUMN IF NOT EXISTS nivel_maximo INTEGER,
ADD COLUMN IF NOT EXISTS requisitos_atributos JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS requisitos_conquistas TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS bonus_atributos JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS habilidades TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS duracao_segundos INTEGER DEFAULT 300,
ADD COLUMN IF NOT EXISTS cooldown_segundos INTEGER DEFAULT 600,
ADD COLUMN IF NOT EXISTS custo_chakra INTEGER DEFAULT 100,
ADD COLUMN IF NOT EXISTS raridade TEXT DEFAULT 'comum' CHECK (raridade IN ('comum', 'raro', 'epico', 'lendario')),
ADD COLUMN IF NOT EXISTS icone TEXT,
ADD COLUMN IF NOT EXISTS efeitos_visuais TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS ativa BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS nivel_minimo INTEGER NOT NULL DEFAULT 1;

-- Add constraints for transformacoes
ALTER TABLE transformacoes 
ADD CONSTRAINT transformacoes_nivel_minimo_check CHECK (nivel_minimo >= 1 AND nivel_minimo <= 100),
ADD CONSTRAINT transformacoes_nivel_maximo_check CHECK (nivel_maximo IS NULL OR (nivel_maximo >= nivel_minimo AND nivel_maximo <= 100)),
ADD CONSTRAINT transformacoes_duracao_check CHECK (duracao_segundos > 0),
ADD CONSTRAINT transformacoes_cooldown_check CHECK (cooldown_segundos >= 0),
ADD CONSTRAINT transformacoes_custo_check CHECK (custo_chakra >= 0);

-- Add missing columns to transformacoes_desbloqueadas
ALTER TABLE transformacoes_desbloqueadas
ADD COLUMN IF NOT EXISTS nivel_atual INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS experiencia INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS usos_totais INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS ultimo_uso TIMESTAMP WITH TIME ZONE;

-- Add constraints for transformacoes_desbloqueadas
ALTER TABLE transformacoes_desbloqueadas
ADD CONSTRAINT transformacoes_nivel_atual_check CHECK (nivel_atual >= 1 AND nivel_atual <= 10),
ADD CONSTRAINT transformacoes_experiencia_check CHECK (experiencia >= 0),
ADD CONSTRAINT transformacoes_usos_check CHECK (usos_totais >= 0);

-- Add missing columns to notificacoes_globais
ALTER TABLE notificacoes_globais
ADD COLUMN IF NOT EXISTS alvo_tipo TEXT DEFAULT 'todos' CHECK (alvo_tipo IN ('todos', 'vila', 'personagem', 'evento')),
ADD COLUMN IF NOT EXISTS alvo_id UUID,
ADD COLUMN IF NOT EXISTS dados_adicionais JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS expira_em TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS ativa BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS criado_por UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS tipo TEXT NOT NULL;

-- Add constraints for notificacoes_globais
ALTER TABLE notificacoes_globais
ADD CONSTRAINT notificacoes_globais_titulo_check CHECK (char_length(titulo) >= 3 AND char_length(titulo) <= 200),
ADD CONSTRAINT notificacoes_globais_mensagem_check CHECK (char_length(mensagem) >= 10 AND char_length(mensagem) <= 1000);

-- Add missing columns to notificacoes_lidas
ALTER TABLE notificacoes_lidas
ADD COLUMN IF NOT EXISTS lida_em TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add missing columns to auditoria_transformacoes
ALTER TABLE auditoria_transformacoes
ADD COLUMN IF NOT EXISTS nivel_anterior INTEGER,
ADD COLUMN IF NOT EXISTS nivel_novo INTEGER,
ADD COLUMN IF NOT EXISTS atributos_anteriores JSONB,
ADD COLUMN IF NOT EXISTS atributos_novos JSONB,
ADD COLUMN IF NOT EXISTS motivo TEXT,
ADD COLUMN IF NOT EXISTS tipo_acao TEXT NOT NULL CHECK (tipo_acao IN ('ativacao', 'desativacao', 'nivel_up', 'desbloqueio', 'suspensao')),
ADD COLUMN IF NOT EXISTS criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add constraints for auditoria_transformacoes
ALTER TABLE auditoria_transformacoes
ADD CONSTRAINT auditoria_niveis_check CHECK (
    (tipo_acao != 'nivel_up') OR 
    (nivel_anterior IS NOT NULL AND nivel_novo IS NOT NULL AND nivel_novo > nivel_anterior)
);

-- Add missing columns to fragmentos_essencia
ALTER TABLE fragmentos_essencia
ADD COLUMN IF NOT EXISTS espirito_id UUID,
ADD COLUMN IF NOT EXISTS qualidade TEXT DEFAULT 'comum' CHECK (qualidade IN ('comum', 'incomum', 'raro', 'epico', 'lendario')),
ADD COLUMN IF NOT EXISTS origem TEXT DEFAULT 'combate' CHECK (origem IN ('combate', 'missao', 'evento', 'sintese')),
ADD COLUMN IF NOT EXISTS obtido_em TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add constraints for fragmentos_essencia
ALTER TABLE fragmentos_essencia
ADD CONSTRAINT fragmentos_quantidade_check CHECK (quantidade > 0 AND quantidade <= 100);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_usuario ON participacoes_evento(usuario_id);
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_evento ON participacoes_evento(evento_id);
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_pontos ON participacoes_evento(pontos_conquistados DESC);
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_posicao ON participacoes_evento(posicao_ranking);

CREATE INDEX IF NOT EXISTS idx_transformacoes_nivel_minimo ON transformacoes(nivel_minimo);
CREATE INDEX IF NOT EXISTS idx_transformacoes_raridade ON transformacoes(raridade);
CREATE INDEX IF NOT EXISTS idx_transformacoes_ativa ON transformacoes(ativa);

CREATE INDEX IF NOT EXISTS idx_transformacoes_desbloqueadas_usuario ON transformacoes_desbloqueadas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_transformacoes_desbloqueadas_transformacao ON transformacoes_desbloqueadas(transformacao_id);
CREATE INDEX IF NOT EXISTS idx_transformacoes_desbloqueadas_data ON transformacoes_desbloqueadas(data_desbloqueio);

CREATE INDEX IF NOT EXISTS idx_notificacoes_globais_tipo ON notificacoes_globais(tipo);
CREATE INDEX IF NOT EXISTS idx_notificacoes_globais_prioridade ON notificacoes_globais(prioridade);
CREATE INDEX IF NOT EXISTS idx_notificacoes_globais_ativa ON notificacoes_globais(ativa);
CREATE INDEX IF NOT EXISTS idx_notificacoes_globais_expira ON notificacoes_globais(expira_em);
CREATE INDEX IF NOT EXISTS idx_notificacoes_globais_alvo ON notificacoes_globais(alvo_tipo, alvo_id);

CREATE INDEX IF NOT EXISTS idx_notificacoes_lidas_notificacao ON notificacoes_lidas(notificacao_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_lidas_usuario ON notificacoes_lidas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_lidas_data ON notificacoes_lidas(data_leitura);

CREATE INDEX IF NOT EXISTS idx_auditoria_transformacoes_usuario ON auditoria_transformacoes(usuario_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_transformacoes_transformacao ON auditoria_transformacoes(transformacao_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_transformacoes_acao ON auditoria_transformacoes(acao);
CREATE INDEX IF NOT EXISTS idx_auditoria_transformacoes_data ON auditoria_transformacoes(data_acao DESC);

CREATE INDEX IF NOT EXISTS idx_fragmentos_essencia_usuario ON fragmentos_essencia(usuario_id);
CREATE INDEX IF NOT EXISTS idx_fragmentos_essencia_tipo ON fragmentos_essencia(tipo);
CREATE INDEX IF NOT EXISTS idx_fragmentos_essencia_qualidade ON fragmentos_essencia(qualidade);
CREATE INDEX IF NOT EXISTS idx_fragmentos_essencia_data ON fragmentos_essencia(data_aquisicao);

-- Enable Row Level Security (RLS) for new table
ALTER TABLE participacoes_evento ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for participacoes_evento
CREATE POLICY "Participações visíveis apenas para o dono" ON participacoes_evento
  FOR SELECT USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem criar suas próprias participações" ON participacoes_evento
  FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem atualizar suas próprias participações" ON participacoes_evento
  FOR UPDATE USING (auth.uid() = usuario_id);

-- Grant permissions for new table
GRANT SELECT ON participacoes_evento TO anon, authenticated;
GRANT INSERT, UPDATE ON participacoes_evento TO authenticated;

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
            usuario_id, transformacao_id, tipo_acao, nivel_novo, 
            atributos_novos, criado_em
        ) VALUES (
            NEW.usuario_id, NEW.transformacao_id, 'desbloqueio', 
            1, jsonb_build_object(
                'experiencia', 0,
                'usos_totais', 0
            ), NOW()
        );
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.nivel_atual != OLD.nivel_atual THEN
            INSERT INTO auditoria_transformacoes (
                usuario_id, transformacao_id, tipo_acao, nivel_anterior, nivel_novo,
                atributos_anteriores, atributos_novos, criado_em
            ) VALUES (
                NEW.usuario_id, NEW.transformacao_id, 'nivel_up', 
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
COMMENT ON TABLE participacoes_evento IS 'Registra participação de usuários em eventos globais';
COMMENT ON TABLE transformacoes IS 'Catálogo de transformações disponíveis no jogo';
COMMENT ON TABLE transformacoes_desbloqueadas IS 'Transformações desbloqueadas por cada usuário';
COMMENT ON TABLE notificacoes_globais IS 'Sistema de notificações globais do jogo';
COMMENT ON TABLE notificacoes_lidas IS 'Registro de notificações lidas por usuários';
COMMENT ON TABLE auditoria_transformacoes IS 'Log de auditoria para mudanças em transformações';
COMMENT ON TABLE fragmentos_essencia IS 'Fragmentos de essência coletados para transformações Jinchuuriki';