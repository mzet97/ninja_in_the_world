-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types for espionage system
CREATE TYPE tipo_operacao_espionagem AS ENUM ('infiltracao', 'sabotagem', 'contrainteligencia', 'diplomacia_sombria');
CREATE TYPE status_operacao_espionagem AS ENUM ('planejamento', 'em_execucao', 'sucesso', 'falha', 'descoberta');
CREATE TYPE nivel_risco AS ENUM ('baixo', 'medio', 'alto', 'extremo');
CREATE TYPE tipo_punicao AS ENUM ('advertencia', 'multa', 'prisao_temporaria', 'expulsao', 'guerra_justificada');

-- Secret Agents table
CREATE TABLE agentes_secretos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  personagem_id UUID NOT NULL REFERENCES personagens(id) ON DELETE CASCADE,
  codinome TEXT NOT NULL UNIQUE,
  nivel INTEGER DEFAULT 1,
  experiencia INTEGER DEFAULT 0,
  habilidades JSONB DEFAULT '{}',
  especialidade tipo_operacao_espionagem,
  status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'aposentado', 'morto', 'preso')),
  missoes_bem_sucedidas INTEGER DEFAULT 0,
  missoes_falhadas INTEGER DEFAULT 0,
  taxa_sucesso DECIMAL(5,2) DEFAULT 0.0,
  ultima_missao TIMESTAMP WITH TIME ZONE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT agentes_nivel_check CHECK (nivel >= 1 AND nivel <= 20),
  CONSTRAINT agentes_experiencia_check CHECK (experiencia >= 0),
  CONSTRAINT agentes_taxa_check CHECK (taxa_sucesso >= 0 AND taxa_sucesso <= 100),
  CONSTRAINT agentes_codinome_check CHECK (char_length(codinome) >= 3 AND char_length(codinome) <= 30)
);

-- Espionage Operations table
CREATE TABLE operacoes_espionagem (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agente_id UUID NOT NULL REFERENCES agentes_secretos(id) ON DELETE CASCADE,
  tipo tipo_operacao_espionagem NOT NULL,
  alvo_dominio_id UUID REFERENCES dominios(id),
  alvo_personagem_id UUID REFERENCES personagens(id),
  nivel_risco nivel_risco NOT NULL,
  status status_operacao_espionagem DEFAULT 'planejamento',
  objetivo TEXT NOT NULL,
  detalhes_operacao JSONB DEFAULT '{}',
  tempo_execucao_horas INTEGER DEFAULT 1,
  custo_ouro INTEGER DEFAULT 0,
  recompensa_sucesso JSONB DEFAULT '{}',
  penalidade_falha JSONB DEFAULT '{}',
  chance_sucesso DECIMAL(5,2) DEFAULT 50.0,
  chance_descoberta DECIMAL(5,2) DEFAULT 10.0,
  resultado_final JSONB DEFAULT '{}',
  iniciada_em TIMESTAMP WITH TIME ZONE,
  concluida_em TIMESTAMP WITH TIME ZONE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT operacoes_tempo_check CHECK (tempo_execucao_horas > 0),
  CONSTRAINT operacoes_custo_check CHECK (custo_ouro >= 0),
  CONSTRAINT operacoes_chance_sucesso_check CHECK (chance_sucesso >= 0 AND chance_sucesso <= 100),
  CONSTRAINT operacoes_chance_descoberta_check CHECK (chance_descoberta >= 0 AND chance_descoberta <= 100),
  CONSTRAINT operacoes_objetivo_check CHECK (char_length(objetivo) >= 10 AND char_length(objetivo) <= 500)
);

-- Diplomatic Infractions table (for consequences of failed espionage)
CREATE TABLE infracoes_diplomaticas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  operacao_espionagem_id UUID REFERENCES operacoes_espionagem(id),
  agressor_dominio_id UUID NOT NULL REFERENCES dominios(id),
  vitima_dominio_id UUID NOT NULL REFERENCES dominios(id),
  agressor_personagem_id UUID NOT NULL REFERENCES personagens(id),
  vitima_personagem_id UUID REFERENCES personagens(id),
  tipo_infracao TEXT NOT NULL,
  descricao TEXT NOT NULL,
  provas_coletadas JSONB DEFAULT '{}',
  penalidade_aplicada tipo_punicao,
  valor_multa INTEGER DEFAULT 0,
  duracao_penalidade_horas INTEGER DEFAULT 0,
  foi_perdoado BOOLEAN DEFAULT FALSE,
  data_ocorrencia TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  data_resolucao TIMESTAMP WITH TIME ZONE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT infracoes_dominios_diferentes CHECK (agressor_dominio_id != vitima_dominio_id),
  CONSTRAINT infracoes_valor_multa_check CHECK (valor_multa >= 0),
  CONSTRAINT infracoes_duracao_check CHECK (duracao_penalidade_horas >= 0),
  CONSTRAINT infracoes_descricao_check CHECK (char_length(descricao) >= 10 AND char_length(descricao) <= 1000)
);

-- Espionage Intelligence Reports table
CREATE TABLE relatorios_inteligencia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  operacao_id UUID NOT NULL REFERENCES operacoes_espionagem(id) ON DELETE CASCADE,
  agente_id UUID NOT NULL REFERENCES agentes_secretos(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  conteudo TEXT NOT NULL,
  classificacao TEXT DEFAULT 'secreto' CHECK (classificacao IN ('publico', 'restrito', 'secreto', 'top_secreto')),
  validade_dias INTEGER DEFAULT 7,
  dados_coletados JSONB DEFAULT '{}',
  compartilhado_com UUID[] DEFAULT '{}',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expira_em TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT relatorios_titulo_check CHECK (char_length(titulo) >= 5 AND char_length(titulo) <= 200),
  CONSTRAINT relatorios_conteudo_check CHECK (char_length(conteudo) >= 20 AND char_length(conteudo) <= 5000),
  CONSTRAINT relatorios_validade_check CHECK (validade_dias > 0)
);

-- Counter-Intelligence Operations table
CREATE TABLE operacoes_contrainteligencia (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dominio_protegido_id UUID NOT NULL REFERENCES dominios(id),
  agente_responsavel_id UUID NOT NULL REFERENCES agentes_secretos(id),
  tipo_ameaca TEXT NOT NULL,
  nivel_ameaca nivel_risco NOT NULL,
  medidas_tomadas JSONB DEFAULT '{}',
  inimigos_detectados UUID[] DEFAULT '{}',
  operacoes_frustradas INTEGER DEFAULT 0,
  recursos_gastos INTEGER DEFAULT 0,
  eficacia_percentual DECIMAL(5,2) DEFAULT 0.0,
  ativa BOOLEAN DEFAULT true,
  iniciada_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  concluida_em TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT contrainteligencia_recursos_check CHECK (recursos_gastos >= 0),
  CONSTRAINT contrainteligencia_eficacia_check CHECK (eficacia_percentual >= 0 AND eficacia_percentual <= 100)
);

-- Create indexes for performance
CREATE INDEX idx_agentes_secretos_personagem ON agentes_secretos(personagem_id);
CREATE INDEX idx_agentes_secretos_especialidade ON agentes_secretos(especialidade);
CREATE INDEX idx_agentes_secretos_status ON agentes_secretos(status);
CREATE INDEX idx_agentes_secretos_nivel ON agentes_secretos(nivel);

CREATE INDEX idx_operacoes_espionagem_agente ON operacoes_espionagem(agente_id);
CREATE INDEX idx_operacoes_espionagem_tipo ON operacoes_espionagem(tipo);
CREATE INDEX idx_operacoes_espionagem_status ON operacoes_espionagem(status);
CREATE INDEX idx_operacoes_espionagem_alvo_dominio ON operacoes_espionagem(alvo_dominio_id);
CREATE INDEX idx_operacoes_espionagem_alvo_personagem ON operacoes_espionagem(alvo_personagem_id);
CREATE INDEX idx_operacoes_espionagem_nivel_risco ON operacoes_espionagem(nivel_risco);

CREATE INDEX idx_infracoes_diplomaticas_agressor ON infracoes_diplomaticas(agressor_dominio_id);
CREATE INDEX idx_infracoes_diplomaticas_vitima ON infracoes_diplomaticas(vitima_dominio_id);
CREATE INDEX idx_infracoes_diplomaticas_data ON infracoes_diplomaticas(data_ocorrencia);
CREATE INDEX idx_infracoes_diplomaticas_penalidade ON infracoes_diplomaticas(penalidade_aplicada);

CREATE INDEX idx_relatorios_inteligencia_agente ON relatorios_inteligencia(agente_id);
CREATE INDEX idx_relatorios_inteligencia_operacao ON relatorios_inteligencia(operacao_id);
CREATE INDEX idx_relatorios_inteligencia_classificacao ON relatorios_inteligencia(classificacao);
CREATE INDEX idx_relatorios_inteligencia_expira ON relatorios_inteligencia(expira_em);

CREATE INDEX idx_contrainteligencia_dominio ON operacoes_contrainteligencia(dominio_protegido_id);
CREATE INDEX idx_contrainteligencia_agente ON operacoes_contrainteligencia(agente_responsavel_id);
CREATE INDEX idx_contrainteligencia_ativa ON operacoes_contrainteligencia(ativa);
CREATE INDEX idx_contrainteligencia_nivel_ameaca ON operacoes_contrainteligencia(nivel_ameaca);

-- Enable Row Level Security (RLS)
ALTER TABLE agentes_secretos ENABLE ROW LEVEL SECURITY;
ALTER TABLE operacoes_espionagem ENABLE ROW LEVEL SECURITY;
ALTER TABLE infracoes_diplomaticas ENABLE ROW LEVEL SECURITY;
ALTER TABLE relatorios_inteligencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE operacoes_contrainteligencia ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for espionage tables
-- Agents policies (visible only to the character owner)
CREATE POLICY "Agentes visíveis apenas para o dono do personagem" ON agentes_secretos
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem criar agentes para seus personagens" ON agentes_secretos
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem atualizar agentes de seus personagens" ON agentes_secretos
  FOR UPDATE USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

-- Operations policies (visible only to the agent owner)
CREATE POLICY "Operações visíveis apenas para o dono do agente" ON operacoes_espionagem
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = (SELECT personagem_id FROM agentes_secretos WHERE id = agente_id)));

CREATE POLICY "Usuários podem criar operações para seus agentes" ON operacoes_espionagem
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = (SELECT personagem_id FROM agentes_secretos WHERE id = agente_id)));

CREATE POLICY "Usuários podem atualizar operações de seus agentes" ON operacoes_espionagem
  FOR UPDATE USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = (SELECT personagem_id FROM agentes_secretos WHERE id = agente_id)));

-- Infractions policies (visible to both parties)
CREATE POLICY "Infrações visíveis para ambas as partes envolvidas" ON infracoes_diplomaticas
  FOR SELECT USING (
    auth.uid() IN (
      SELECT usuario_id FROM personagens WHERE id = agressor_personagem_id
      UNION
      SELECT lider_id FROM dominios WHERE id = agressor_dominio_id
      UNION
      SELECT lider_id FROM dominios WHERE id = vitima_dominio_id
    )
  );

-- Intelligence reports policies (visible only to the agent owner)
CREATE POLICY "Relatórios visíveis apenas para o dono do agente" ON relatorios_inteligencia
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = (SELECT personagem_id FROM agentes_secretos WHERE id = agente_id)));

CREATE POLICY "Usuários podem criar relatórios para seus agentes" ON relatorios_inteligencia
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = (SELECT personagem_id FROM agentes_secretos WHERE id = agente_id)));

-- Counter-intelligence policies (visible to domain leaders)
CREATE POLICY "Contrainteligência visível para líderes do domínio" ON operacoes_contrainteligencia
  FOR SELECT USING (auth.uid() = (SELECT lider_id FROM dominios WHERE id = dominio_protegido_id));

CREATE POLICY "Líderes podem criar operações de contrainteligência" ON operacoes_contrainteligencia
  FOR INSERT WITH CHECK (auth.uid() = (SELECT lider_id FROM dominios WHERE id = dominio_protegido_id));

CREATE POLICY "Líderes podem atualizar contrainteligência do domínio" ON operacoes_contrainteligencia
  FOR UPDATE USING (auth.uid() = (SELECT lider_id FROM dominios WHERE id = dominio_protegido_id));

-- Grant permissions for espionage tables
GRANT SELECT ON agentes_secretos, operacoes_espionagem, relatorios_inteligencia TO authenticated;
GRANT INSERT ON agentes_secretos, operacoes_espionagem, relatorios_inteligencia TO authenticated;
GRANT UPDATE ON agentes_secretos, operacoes_espionagem, relatorios_inteligencia TO authenticated;

GRANT SELECT ON infracoes_diplomaticas TO authenticated;
GRANT SELECT ON operacoes_contrainteligencia TO authenticated;

-- Create function to update agent statistics
CREATE OR REPLACE FUNCTION atualizar_estatisticas_agente()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'sucesso' THEN
    UPDATE agentes_secretos 
    SET missoes_bem_sucedidas = missoes_bem_sucedidas + 1,
        experiencia = experiencia + 10,
        taxa_sucesso = ROUND((missoes_bem_sucedidas::DECIMAL / NULLIF(missoes_bem_sucedidas + missoes_falhadas, 0)) * 100, 2),
        ultima_missao = NOW()
    WHERE id = NEW.agente_id;
  ELSIF NEW.status = 'falha' OR NEW.status = 'descoberta' THEN
    UPDATE agentes_secretos 
    SET missoes_falhadas = missoes_falhadas + 1,
        taxa_sucesso = ROUND((missoes_bem_sucedidas::DECIMAL / NULLIF(missoes_bem_sucedidas + missoes_falhadas, 0)) * 100, 2),
        ultima_missao = NOW()
    WHERE id = NEW.agente_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- Create trigger to update agent statistics after operation completion
CREATE TRIGGER trigger_atualizar_estatisticas_agente
  AFTER UPDATE OF status ON operacoes_espionagem
  FOR EACH ROW
  WHEN (OLD.status != NEW.status AND NEW.status IN ('sucesso', 'falha', 'descoberta'))
  EXECUTE FUNCTION atualizar_estatisticas_agente();

-- Create function to calculate operation success chance
CREATE OR REPLACE FUNCTION calcular_chance_sucesso_espionagem(
  p_agente_id UUID,
  p_tipo tipo_operacao_espionagem,
  p_nivel_risco nivel_risco,
  p_alvo_dominio_id UUID DEFAULT NULL
)
RETURNS DECIMAL(5,2) AS $$
DECLARE
  v_nivel_agente INTEGER;
  v_especialidade tipo_operacao_espionagem;
  v_bonus_especialidade DECIMAL(5,2) := 0;
  v_bonus_nivel DECIMAL(5,2) := 0;
  v_penalidade_risco DECIMAL(5,2) := 0;
  v_chance_base DECIMAL(5,2) := 50.0;
  v_chance_final DECIMAL(5,2);
BEGIN
  -- Get agent info
  SELECT nivel, especialidade INTO v_nivel_agente, v_especialidade
  FROM agentes_secretos WHERE id = p_agente_id;
  
  -- Bonus for specialization
  IF v_especialidade = p_tipo THEN
    v_bonus_especialidade := 15.0;
  END IF;
  
  -- Bonus for agent level (1% per level)
  v_bonus_nivel := v_nivel_agente::DECIMAL(5,2);
  
  -- Penalty for risk level
  CASE p_nivel_risco
    WHEN 'baixo' THEN v_penalidade_risco := 0.0;
    WHEN 'medio' THEN v_penalidade_risco := -10.0;
    WHEN 'alto' THEN v_penalidade_risco := -25.0;
    WHEN 'extremo' THEN v_penalidade_risco := -40.0;
  END CASE;
  
  -- Calculate final chance
  v_chance_final := v_chance_base + v_bonus_especialidade + v_bonus_nivel + v_penalidade_risco;
  
  -- Ensure chance is between 5% and 95%
  RETURN GREATEST(5.0, LEAST(95.0, v_chance_final));
END;
$$ LANGUAGE 'plpgsql';