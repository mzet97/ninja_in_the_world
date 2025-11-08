-- Tabelas Adicionais do Sistema - Parte 2 (Tabelas Dependentes)
-- Criando tabelas que dependem das tabelas base

-- 1. Tabela LEILOES (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.leiloes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    item_mercado_id UUID NOT NULL REFERENCES public.itens_mercado(id) ON DELETE CASCADE,
    tipo_leilao VARCHAR(30) DEFAULT 'ingles' CHECK (tipo_leilao IN ('ingles', 'holandes', 'secreto', 'tempo_real')),
    lance_minimo INTEGER NOT NULL,
    lance_atual INTEGER,
    maior_licitante_id UUID REFERENCES public.personagens(id) ON DELETE SET NULL,
    lance_inicial INTEGER NOT NULL,
    incremento_minimo INTEGER DEFAULT 10,
    inicio_em TIMESTAMP NOT NULL,
    fim_em TIMESTAMP NOT NULL,
    prorrogacao_automatica BOOLEAN DEFAULT true,
    tempo_prorrogacao_minutos INTEGER DEFAULT 5,
    status VARCHAR(20) DEFAULT 'agendado' CHECK (status IN ('agendado', 'ativo', 'finalizado', 'cancelado')),
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 2. Tabela COMBATES (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.combates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('pvp', 'pve', 'torneio', 'evento', 'treino')),
    participante1_id UUID REFERENCES public.personagens(id) ON DELETE CASCADE,
    participante2_id UUID REFERENCES public.personagens(id) ON DELETE CASCADE,
    vencedor_id UUID REFERENCES public.personagens(id) ON DELETE SET NULL,
    perdedor_id UUID REFERENCES public.personagens(id) ON DELETE SET NULL,
    torneio_id UUID REFERENCES public.torneios(id) ON DELETE CASCADE,
    evento_id UUID REFERENCES public.eventos_globais(id) ON DELETE CASCADE,
    rodada INTEGER DEFAULT 1,
    fase VARCHAR(30) DEFAULT 'classificatoria',
    duracao_segundos INTEGER,
    dano_causado1 INTEGER DEFAULT 0,
    dano_causado2 INTEGER DEFAULT 0,
    recompensas JSONB DEFAULT '{}',
    estatisticas JSONB DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'agendado' CHECK (status IN ('agendado', 'em_andamento', 'finalizado', 'cancelado')),
    iniciado_em TIMESTAMP,
    finalizado_em TIMESTAMP,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 3. Tabela GUERRAS (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.guerras (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT,
    atacante_id UUID REFERENCES public.dominios(id) ON DELETE CASCADE,
    defensor_id UUID REFERENCES public.dominios(id) ON DELETE CASCADE,
    motivo VARCHAR(50) DEFAULT 'territorio' CHECK (motivo IN ('territorio', 'recursos', 'vinganca', 'alianca', 'evento')),
    status VARCHAR(20) DEFAULT 'preparacao' CHECK (status IN ('preparacao', 'ativa', 'cessar_fogo', 'finalizada', 'cancelada')),
    inicio_em TIMESTAMP NOT NULL,
    termino_em TIMESTAMP,
    duracao_dias INTEGER DEFAULT 7,
    recursos_atacante JSONB DEFAULT '{}',
    recursos_defensor JSONB DEFAULT '{}',
    vencedor_id UUID REFERENCES public.dominios(id) ON DELETE SET NULL,
    perdedor_id UUID REFERENCES public.dominios(id) ON DELETE SET NULL,
    conquistas JSONB DEFAULT '[]',
    perdas JSONB DEFAULT '[]',
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 4. Tabela RELACOES_DIPLOMATICAS (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.relacoes_diplomaticas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    dominio1_id UUID NOT NULL REFERENCES public.dominios(id) ON DELETE CASCADE,
    dominio2_id UUID NOT NULL REFERENCES public.dominios(id) ON DELETE CASCADE,
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('alianca', 'neutralidade', 'guerra', 'vasalagem', 'trade')),
    nivel INTEGER DEFAULT 1 CHECK (nivel >= 1 AND nivel <= 10),
    iniciado_em TIMESTAMP DEFAULT now(),
    expira_em TIMESTAMP,
    termos JSONB DEFAULT '{}',
    criado_por UUID REFERENCES public.usuarios(id),
    status VARCHAR(20) DEFAULT 'ativo' CHECK (status IN ('ativo', 'suspenso', 'cancelado', 'expirado')),
    UNIQUE(dominio1_id, dominio2_id, tipo)
);

-- 5. Tabela TRANSFORMACOES_ATIVAS (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.transformacoes_ativas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    personagem_id UUID NOT NULL REFERENCES public.personagens(id) ON DELETE CASCADE,
    transformacao_id UUID NOT NULL REFERENCES public.transformacoes(id) ON DELETE CASCADE,
    espirito_id UUID REFERENCES public.espiritos_primordiais(id) ON DELETE SET NULL,
    nivel_atual INTEGER DEFAULT 1,
    experiencia INTEGER DEFAULT 0,
    fragmentos_coletados INTEGER DEFAULT 0,
    fragmentos_necessarios INTEGER DEFAULT 100,
    atributos_bonus JSONB DEFAULT '{}',
    habilidades_desbloqueadas JSONB DEFAULT '[]',
    ativada_em TIMESTAMP DEFAULT now(),
    duracao_minutos INTEGER,
    expira_em TIMESTAMP,
    cooldown_termina_em TIMESTAMP,
    status VARCHAR(20) DEFAULT 'ativa' CHECK (status IN ('ativa', 'em_cooldown', 'expirada', 'suspensa')),
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now(),
    UNIQUE(personagem_id, transformacao_id)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_torneios_status ON torneios(status);
CREATE INDEX IF NOT EXISTS idx_torneios_inicio ON torneios(inicio_em);
CREATE INDEX IF NOT EXISTS idx_torneios_nivel ON torneios(nivel_minimo, nivel_maximo);

CREATE INDEX IF NOT EXISTS idx_itens_mercado_tipo ON itens_mercado(tipo);
CREATE INDEX IF NOT EXISTS idx_itens_mercado_status ON itens_mercado(status);
CREATE INDEX IF NOT EXISTS idx_itens_mercado_preco ON itens_mercado(preco_atual);
CREATE INDEX IF NOT EXISTS idx_itens_mercado_vendedor ON itens_mercado(vendedor_id);

CREATE INDEX IF NOT EXISTS idx_leiloes_status ON leiloes(status);
CREATE INDEX IF NOT EXISTS idx_leiloes_fim ON leiloes(fim_em);
CREATE INDEX IF NOT EXISTS idx_leiloes_item ON leiloes(item_mercado_id);

CREATE INDEX IF NOT EXISTS idx_combates_tipo ON combates(tipo);
CREATE INDEX IF NOT EXISTS idx_combates_status ON combates(status);
CREATE INDEX IF NOT EXISTS idx_combates_participantes ON combates(participante1_id, participante2_id);
CREATE INDEX IF NOT EXISTS idx_combates_torneio ON combates(torneio_id);

CREATE INDEX IF NOT EXISTS idx_missoes_tipo ON missoes(tipo);
CREATE INDEX IF NOT EXISTS idx_missoes_dificuldade ON missoes(dificuldade);
CREATE INDEX IF NOT EXISTS idx_missoes_nivel ON missoes(nivel_minimo, nivel_maximo);
CREATE INDEX IF NOT EXISTS idx_missoes_status ON missoes(status);

CREATE INDEX IF NOT EXISTS idx_guerras_status ON guerras(status);
CREATE INDEX IF NOT EXISTS idx_guerras_atacante ON guerras(atacante_id);
CREATE INDEX IF NOT EXISTS idx_guerras_defensor ON guerras(defensor_id);
CREATE INDEX IF NOT EXISTS idx_guerras_inicio ON guerras(inicio_em);

CREATE INDEX IF NOT EXISTS idx_relacoes_diplomaticas_tipo ON relacoes_diplomaticas(tipo);
CREATE INDEX IF NOT EXISTS idx_relacoes_diplomaticas_dominios ON relacoes_diplomaticas(dominio1_id, dominio2_id);
CREATE INDEX IF NOT EXISTS idx_relacoes_diplomaticas_status ON relacoes_diplomaticas(status);

CREATE INDEX IF NOT EXISTS idx_dominios_lider ON dominios(lider_id);
CREATE INDEX IF NOT EXISTS idx_dominios_tipo ON dominios(tipo);
CREATE INDEX IF NOT EXISTS idx_dominios_nivel ON dominios(nivel);
CREATE INDEX IF NOT EXISTS idx_dominios_influencia ON dominios(influencia_global);

CREATE INDEX IF NOT EXISTS idx_carteiras_usuario ON carteiras_jogador(usuario_id);
CREATE INDEX IF NOT EXISTS idx_carteiras_moedas ON carteiras_jogador(moedas DESC);
CREATE INDEX IF NOT EXISTS idx_carteiras_gemas ON carteiras_jogador(gemas DESC);

CREATE INDEX IF NOT EXISTS idx_transformacoes_ativas_personagem ON transformacoes_ativas(personagem_id);
CREATE INDEX IF NOT EXISTS idx_transformacoes_ativas_transformacao ON transformacoes_ativas(transformacao_id);
CREATE INDEX IF NOT EXISTS idx_transformacoes_ativas_status ON transformacoes_ativas(status);
CREATE INDEX IF NOT EXISTS idx_transformacoes_ativas_expira ON transformacoes_ativas(expira_em);