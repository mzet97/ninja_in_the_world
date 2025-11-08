-- Migration para adicionar sistema de energia e logs de combate
-- Executar: supabase migration new energy-system

-- Criar tabela de logs de energia
CREATE TABLE IF NOT EXISTS energy_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    ninja_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('natural', 'item', 'skill', 'rest')),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    energia_anterior INTEGER NOT NULL CHECK (energia_anterior >= 0),
    energia_nova INTEGER NOT NULL CHECK (energia_nova >= 0),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_energy_logs_ninja_id ON energy_logs(ninja_id);
CREATE INDEX IF NOT EXISTS idx_energy_logs_timestamp ON energy_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_energy_logs_tipo ON energy_logs(tipo);

-- RLS (Row Level Security) para energy_logs
ALTER TABLE energy_logs ENABLE ROW LEVEL SECURITY;

-- Permitir que usuários autenticados vejam apenas seus próprios logs
CREATE POLICY "Usuários podem ver seus próprios logs de energia" ON energy_logs
    FOR SELECT USING (auth.uid() = ninja_id);

-- Permitir inserção de logs (sistema)
CREATE POLICY "Sistema pode criar logs de energia" ON energy_logs
    FOR INSERT WITH CHECK (true);

-- Atualizar tabela de combates para usar estatisticas_ninja
-- Primeiro, adicionar a coluna ninja_id se não existir
ALTER TABLE combates 
ADD COLUMN IF NOT EXISTS ninja_id UUID REFERENCES characters(id);

-- Adicionar coluna de energia máxima para referência
ALTER TABLE estatisticas_ninja 
ADD COLUMN IF NOT EXISTS energia_maxima INTEGER DEFAULT 110;

-- Função para calcular e atualizar energia máxima
CREATE OR REPLACE FUNCTION atualizar_energia_maxima()
RETURNS TRIGGER AS $$
BEGIN
    NEW.energia_maxima := 100 + (NEW.nivel * 10);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar energia máxima automaticamente
DROP TRIGGER IF EXISTS trigger_atualizar_energia_maxima ON estatisticas_ninja;
CREATE TRIGGER trigger_atualizar_energia_maxima
    BEFORE UPDATE OF nivel ON estatisticas_ninja
    FOR EACH ROW
    EXECUTE FUNCTION atualizar_energia_maxima();

-- Função para regeneração natural de energia
CREATE OR REPLACE FUNCTION regenerar_energia_ninja()
RETURNS VOID AS $$
DECLARE
    ninja_record RECORD;
    energia_regenerada INTEGER;
BEGIN
    -- Para cada ninja com energia abaixo do máximo
    FOR ninja_record IN 
        SELECT ninja_id, vida, nivel, energia_maxima 
        FROM estatisticas_ninja 
        WHERE vida < energia_maxima
    LOOP
        -- Calcular regeneração: 5 + nivel
        energia_regenerada := 5 + ninja_record.nivel;
        
        -- Garantir que não ultrapasse o máximo
        energia_regenerada := LEAST(energia_regenerada, ninja_record.energia_maxima - ninja_record.vida);
        
        -- Atualizar energia
        UPDATE estatisticas_ninja 
        SET vida = vida + energia_regenerada 
        WHERE ninja_id = ninja_record.ninja_id;
        
        -- Registrar log
        INSERT INTO energy_logs (ninja_id, tipo, quantidade, energia_anterior, energia_nova, timestamp)
        VALUES (
            ninja_record.ninja_id, 
            'natural', 
            energia_regenerada, 
            ninja_record.vida, 
            LEAST(ninja_record.vida + energia_regenerada, ninja_record.energia_maxima),
            NOW()
        );
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Criar cron job para regeneração natural (deve ser configurado no Supabase)
-- Isso pode ser feito via Supabase Dashboard ou função agendada

-- Função auxiliar para verificar se pode atacar (tem energia suficiente)
CREATE OR REPLACE FUNCTION pode_atacar(p_ninja_id UUID, p_custo_energia INTEGER)
RETURNS BOOLEAN AS $$
DECLARE
    energia_atual INTEGER;
BEGIN
    SELECT vida INTO energia_atual 
    FROM estatisticas_ninja 
    WHERE ninja_id = p_ninja_id;
    
    RETURN energia_atual >= p_custo_energia;
END;
$$ LANGUAGE plpgsql;

-- Adicionar campo de estado de batalha
ALTER TABLE estatisticas_ninja 
ADD COLUMN IF NOT EXISTS em_batalha BOOLEAN DEFAULT FALSE;

-- Adicionar timestamp da última ação
ALTER TABLE estatisticas_ninja 
ADD COLUMN IF NOT EXISTS ultima_acao TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Função para atualizar timestamp da última ação
CREATE OR REPLACE FUNCTION atualizar_ultima_acao()
RETURNS TRIGGER AS $$
BEGIN
    NEW.ultima_acao := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar última ação
DROP TRIGGER IF EXISTS trigger_atualizar_ultima_acao ON estatisticas_ninja;
CREATE TRIGGER trigger_atualizar_ultima_acao
    BEFORE UPDATE OF vida ON estatisticas_ninja
    FOR EACH ROW
    EXECUTE FUNCTION atualizar_ultima_acao();