-- Tabelas Adicionais do Sistema - Parte 1 (Tabelas Base)
-- Criando tabelas base antes das dependentes

-- 1. Tabela DOMINIOS (tabela base - deve vir primeiro)
CREATE TABLE IF NOT EXISTS public.dominios (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome VARCHAR(50) NOT NULL UNIQUE,
    tipo VARCHAR(30) DEFAULT 'vila' CHECK (tipo IN ('vila', 'clan', 'organizacao', 'guilda')),
    lider_id UUID REFERENCES public.personagens(id) ON DELETE SET NULL,
    vice_lider_id UUID REFERENCES public.personagens(id) ON DELETE SET NULL,
    fundador_id UUID REFERENCES public.usuarios(id),
    nivel INTEGER DEFAULT 1,
    experiencia INTEGER DEFAULT 0,
    influencia_global INTEGER DEFAULT 0,
    populacao INTEGER DEFAULT 0,
    recursos BIGINT DEFAULT 0,
    territorio_km2 INTEGER DEFAULT 1,
    bonus_atributos JSONB DEFAULT '{}',
    configuracoes JSONB DEFAULT '{}',
    bandeira_url VARCHAR(255),
    descricao TEXT,
    requisitos_entrada JSONB DEFAULT '{}',
    taxa_membros INTEGER DEFAULT 0,
    max_membros INTEGER DEFAULT 50,
    data_fundacao TIMESTAMP DEFAULT now(),
    status VARCHAR(20) DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'protegido', 'em_guerra')),
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 2. Tabela TORNEIOS (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.torneios (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    formato VARCHAR(50) NOT NULL CHECK (formato IN ('eliminacao_simples', 'eliminacao_dupla', 'round_robin', 'suico')),
    status VARCHAR(20) DEFAULT 'agendado' CHECK (status IN ('agendado', 'inscricoes_abertas', 'em_andamento', 'finalizado', 'cancelado')),
    premiacao_total INTEGER DEFAULT 0,
    taxa_inscricao INTEGER DEFAULT 0,
    nivel_minimo INTEGER DEFAULT 1,
    nivel_maximo INTEGER,
    inicio_em TIMESTAMP NOT NULL,
    fim_em TIMESTAMP,
    chaves JSONB DEFAULT '[]',
    regras JSONB DEFAULT '{}',
    localizacao VARCHAR(100),
    max_participantes INTEGER DEFAULT 16,
    participantes_minimos INTEGER DEFAULT 4,
    criado_por UUID REFERENCES public.usuarios(id),
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 3. Tabela ITENS_MERCADO (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.itens_mercado (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT,
    tipo VARCHAR(50) NOT NULL CHECK (tipo IN ('arma', 'armadura', 'acessorio', 'consumivel', 'material', 'coletavel')),
    raridade VARCHAR(20) DEFAULT 'comum' CHECK (raridade IN ('comum', 'incomum', 'raro', 'epico', 'lendario')),
    nivel_minimo INTEGER DEFAULT 1,
    preco_base INTEGER NOT NULL,
    preco_atual INTEGER NOT NULL,
    quantidade INTEGER DEFAULT 1,
    vendedor_id UUID REFERENCES public.personagens(id) ON DELETE CASCADE,
    comprador_id UUID REFERENCES public.personagens(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'disponivel' CHECK (status IN ('disponivel', 'vendido', 'expirado', 'cancelado')),
    expira_em TIMESTAMP,
    atributos JSONB DEFAULT '{}',
    efeitos JSONB DEFAULT '[]',
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now(),
    vendido_em TIMESTAMP
);

-- 4. Tabela MISSOES (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.missoes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    titulo VARCHAR(100) NOT NULL,
    descricao TEXT NOT NULL,
    tipo VARCHAR(30) NOT NULL CHECK (tipo IN ('principal', 'secundaria', 'diaria', 'semanal', 'evento', 'clan')),
    dificuldade VARCHAR(20) DEFAULT 'normal' CHECK (dificuldade IN ('facil', 'normal', 'dificil', 'extrema', 'lendario')),
    nivel_minimo INTEGER DEFAULT 1,
    nivel_maximo INTEGER,
    requisitos JSONB DEFAULT '{}',
    objetivos JSONB NOT NULL,
    recompensas JSONB DEFAULT '{}',
    tempo_limite_minutos INTEGER,
    localizacao VARCHAR(100),
    npc_nome VARCHAR(100),
    sequencia INTEGER DEFAULT 1,
    missao_anterior_id UUID REFERENCES public.missoes(id),
    criado_por UUID REFERENCES public.usuarios(id),
    status VARCHAR(20) DEFAULT 'ativa' CHECK (status IN ('ativa', 'desativada', 'em_manutencao')),
    max_repeticoes INTEGER DEFAULT -1, -- -1 = ilimitado
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- 5. Tabela CARTEIRAS_JOGADOR (referenciada em database.types.ts)
CREATE TABLE IF NOT EXISTS public.carteiras_jogador (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    usuario_id UUID NOT NULL UNIQUE REFERENCES public.usuarios(id) ON DELETE CASCADE,
    moedas BIGINT DEFAULT 0,
    gemas INTEGER DEFAULT 0,
    reputacao INTEGER DEFAULT 0,
    fragmentos_essencia INTEGER DEFAULT 0,
    total_gasto BIGINT DEFAULT 0,
    total_ganho BIGINT DEFAULT 0,
    ultima_atualizacao TIMESTAMP DEFAULT now(),
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);