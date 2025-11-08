-- Tabelas Base Fundamentais - FASE 2
-- Criando as tabelas críticas que faltam para o funcionamento do sistema

-- 1. Tabela USUARIOS (base do sistema)
CREATE TABLE IF NOT EXISTS public.usuarios (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    auth_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    nome VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    nivel_conta INTEGER DEFAULT 1,
    moedas INTEGER DEFAULT 0,
    gemas INTEGER DEFAULT 0,
    reputacao INTEGER DEFAULT 0,
    data_ultimo_acesso TIMESTAMP DEFAULT now(),
    status VARCHAR(20) DEFAULT 'ativo',
    configuracoes JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 2. Tabela PERSONAGENS (personagens dos usuários)
CREATE TABLE IF NOT EXISTS public.personagens (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    usuario_id UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
    nome VARCHAR(30) NOT NULL,
    nivel INTEGER DEFAULT 1,
    experiencia INTEGER DEFAULT 0,
    saude_atual INTEGER DEFAULT 100,
    saude_maxima INTEGER DEFAULT 100,
    chakra_atual INTEGER DEFAULT 50,
    chakra_maximo INTEGER DEFAULT 50,
    atributos JSONB DEFAULT '{"forca": 10, "agilidade": 10, "inteligencia": 10, "vitalidade": 10}',
    vilarejo VARCHAR(50) DEFAULT 'folha',
    titulo VARCHAR(100),
    classe VARCHAR(30) DEFAULT 'ninja',
    especializacao VARCHAR(50),
    transformacao_ativa_id UUID,
    dominio_id UUID,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 3. Tabela EVENTOS_GLOBAIS (eventos do mundo)
CREATE TABLE IF NOT EXISTS public.eventos_globais (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    titulo VARCHAR(100) NOT NULL,
    descricao TEXT NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    nivel_minimo INTEGER DEFAULT 1,
    nivel_maximo INTEGER,
    inicio_em TIMESTAMP NOT NULL,
    termino_em TIMESTAMP NOT NULL,
    duracao_minutos INTEGER NOT NULL,
    requisitos JSONB DEFAULT '{}',
    recompensas JSONB DEFAULT '{}',
    participantes_max INTEGER,
    status VARCHAR(20) DEFAULT 'ativo',
    finalizado BOOLEAN DEFAULT false,
    criado_por UUID REFERENCES public.usuarios(id),
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 4. Tabela ESPIRITOS_PRIMORDIAIS (espíritos para transformações)
CREATE TABLE IF NOT EXISTS public.espiritos_primordiais (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    descricao TEXT,
    nivel_poder INTEGER DEFAULT 1,
    atributos_base JSONB DEFAULT '{}',
    habilidades JSONB DEFAULT '[]',
    fragmentos_totais INTEGER DEFAULT 100,
    localizacao VARCHAR(100),
    coordenadas POINT,
    derrotado_por UUID REFERENCES public.personagens(id),
    data_derrotado TIMESTAMP,
    status VARCHAR(20) DEFAULT 'ativo',
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_usuarios_auth_id ON public.usuarios(auth_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON public.usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_status ON public.usuarios(status);

CREATE INDEX IF NOT EXISTS idx_personagens_usuario_id ON public.personagens(usuario_id);
CREATE INDEX IF NOT EXISTS idx_personagens_nivel ON public.personagens(nivel);
CREATE INDEX IF NOT EXISTS idx_personagens_vilarejo ON public.personagens(vilarejo);
CREATE INDEX IF NOT EXISTS idx_personagens_dominio_id ON public.personagens(dominio_id);

CREATE INDEX IF NOT EXISTS idx_eventos_globais_tipo ON public.eventos_globais(tipo);
CREATE INDEX IF NOT EXISTS idx_eventos_globais_status ON public.eventos_globais(status);
CREATE INDEX IF NOT EXISTS idx_eventos_globais_inicio ON public.eventos_globais(inicio_em);
CREATE INDEX IF NOT EXISTS idx_eventos_globais_finalizado ON public.eventos_globais(finalizado);

CREATE INDEX IF NOT EXISTS idx_espiritos_primordiais_tipo ON public.espiritos_primordiais(tipo);
CREATE INDEX IF NOT EXISTS idx_espiritos_primordiais_status ON public.espiritos_primordiais(status);
CREATE INDEX IF NOT EXISTS idx_espiritos_primordiais_nivel_poder ON public.espiritos_primordiais(nivel_poder);

-- RLS (Row Level Security)
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personagens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eventos_globais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.espiritos_primordiais ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para USUARIOS
CREATE POLICY "Usuários podem ver seus próprios dados" ON public.usuarios
    FOR SELECT USING (auth.uid() = auth_id);

CREATE POLICY "Usuários podem atualizar seus próprios dados" ON public.usuarios
    FOR UPDATE USING (auth.uid() = auth_id);

-- Políticas RLS para PERSONAGENS
CREATE POLICY "Personagens são visíveis publicamente" ON public.personagens
    FOR SELECT USING (true);

CREATE POLICY "Usuários podem criar personagens para si" ON public.personagens
    FOR INSERT WITH CHECK (auth.uid() = (SELECT auth_id FROM usuarios WHERE id = usuario_id));

CREATE POLICY "Usuários podem atualizar seus próprios personagens" ON public.personagens
    FOR UPDATE USING (auth.uid() = (SELECT auth_id FROM usuarios WHERE id = usuario_id));

-- Políticas RLS para EVENTOS_GLOBAIS
CREATE POLICY "Eventos globais são visíveis publicamente" ON public.eventos_globais
    FOR SELECT USING (true);

CREATE POLICY "Apenas admins podem criar eventos" ON public.eventos_globais
    FOR INSERT WITH CHECK (auth.uid() IN (SELECT auth_id FROM usuarios WHERE email LIKE '%@admin%'));

CREATE POLICY "Apenas admins podem atualizar eventos" ON public.eventos_globais
    FOR UPDATE USING (auth.uid() IN (SELECT auth_id FROM usuarios WHERE email LIKE '%@admin%'));

-- Políticas RLS para ESPIRITOS_PRIMORDIAIS
CREATE POLICY "Espíritos primordiais são visíveis publicamente" ON public.espiritos_primordiais
    FOR SELECT USING (true);

CREATE POLICY "Apenas admins podem gerenciar espíritos" ON public.espiritos_primordiais
    FOR ALL USING (auth.uid() IN (SELECT auth_id FROM usuarios WHERE email LIKE '%@admin%'));

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION public.atualizar_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para updated_at
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON public.usuarios
    FOR EACH ROW EXECUTE FUNCTION public.atualizar_updated_at();

CREATE TRIGGER update_personagens_updated_at BEFORE UPDATE ON public.personagens
    FOR EACH ROW EXECUTE FUNCTION public.atualizar_updated_at();

CREATE TRIGGER update_eventos_globais_updated_at BEFORE UPDATE ON public.eventos_globais
    FOR EACH ROW EXECUTE FUNCTION public.atualizar_updated_at();

CREATE TRIGGER update_espiritos_primordiais_updated_at BEFORE UPDATE ON public.espiritos_primordiais
    FOR EACH ROW EXECUTE FUNCTION public.atualizar_updated_at();

-- Grants
GRANT SELECT ON public.usuarios TO anon, authenticated;
GRANT INSERT, UPDATE ON public.usuarios TO authenticated;

GRANT SELECT ON public.personagens TO anon, authenticated;
GRANT INSERT, UPDATE ON public.personagens TO authenticated;

GRANT SELECT ON public.eventos_globais TO anon, authenticated;
GRANT INSERT, UPDATE ON public.eventos_globais TO authenticated;

GRANT SELECT ON public.espiritos_primordiais TO anon, authenticated;
GRANT INSERT, UPDATE ON public.espiritos_primordiais TO authenticated;