-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- Create custom types
CREATE TYPE status_usuario AS ENUM ('ativo', 'suspenso', 'banido');
CREATE TYPE tipo_dominio AS ENUM ('principal', 'secundario');
CREATE TYPE tipo_relacao_diplomatica AS ENUM ('alianca_estrategica', 'pacto_nao_agressao', 'hostilidade', 'guerra_declarada');
CREATE TYPE tipo_torneio AS ENUM ('eliminacao_simples', 'eliminacao_dupla', 'round_robin', 'liga_pontos');
CREATE TYPE tipo_evento_global AS ENUM ('cacada_renegado', 'espirito_primordial', 'guerra_mundial', 'evento_temporario');
CREATE TYPE tipo_combate AS ENUM ('pvp', 'pve', 'torneio', 'guerra');
CREATE TYPE tipo_missao AS ENUM ('principal', 'secundaria', 'diaria', 'evento');
CREATE TYPE dificuldade_missao AS ENUM ('facil', 'medio', 'dificil', 'lendario');
CREATE TYPE tipo_moeda AS ENUM ('koune', 'ryou', 'zeni');
CREATE TYPE tipo_anuncio AS ENUM ('venda_direta', 'leilao', 'ordem_compra');
CREATE TYPE tipo_leilao AS ENUM ('ingles', 'holandes', 'vickrey');
CREATE TYPE fase_guerra AS ENUM ('mobilizacao', 'conflito_ativo', 'negociacao_paz');
CREATE TYPE tipo_guerra AS ENUM ('total', 'limitada', 'prestigio');

-- Users table (extends Supabase auth.users)
CREATE TABLE usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ultimo_login TIMESTAMP WITH TIME ZONE,
  status status_usuario DEFAULT 'ativo',
  
  CONSTRAINT usuarios_nome_check CHECK (char_length(nome) >= 3 AND char_length(nome) <= 50)
);

-- Domains/Villages table
CREATE TABLE dominios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL UNIQUE,
  tipo tipo_dominio NOT NULL,
  lider_id UUID REFERENCES usuarios(id),
  bonus_atributos JSONB DEFAULT '{}',
  populacao INTEGER DEFAULT 0,
  influencia_global INTEGER DEFAULT 0,
  recursos BIGINT DEFAULT 0,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT dominios_nome_check CHECK (char_length(nome) >= 3 AND char_length(nome) <= 30),
  CONSTRAINT dominios_influencia_check CHECK (influencia_global >= 0 AND influencia_global <= 1000)
);

-- Characters table
CREATE TABLE personagens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  nivel INTEGER DEFAULT 1,
  experiencia BIGINT DEFAULT 0,
  dominio_id UUID NOT NULL REFERENCES dominios(id),
  titulo TEXT,
  atributos JSONB NOT NULL DEFAULT '{}',
  tecnicas TEXT[] DEFAULT '{}',
  talentos TEXT[] DEFAULT '{}',
  transformacoes_ativas TEXT[] DEFAULT '{}',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT personagens_nome_check CHECK (char_length(nome) >= 3 AND char_length(nome) <= 30),
  CONSTRAINT personagens_nivel_check CHECK (nivel >= 1 AND nivel <= 100),
  CONSTRAINT personagens_experiencia_check CHECK (experiencia >= 0),
  UNIQUE(usuario_id)
);

-- Diplomatic relations table
CREATE TABLE relacoes_diplomaticas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dominio_origem_id UUID NOT NULL REFERENCES dominios(id) ON DELETE CASCADE,
  dominio_destino_id UUID NOT NULL REFERENCES dominios(id) ON DELETE CASCADE,
  tipo tipo_relacao_diplomatica NOT NULL,
  nivel INTEGER DEFAULT 0, -- -100 (hostility) to +100 (alliance)
  iniciado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expira_em TIMESTAMP WITH TIME ZONE,
  modificado_por UUID REFERENCES usuarios(id),
  
  CONSTRAINT relacoes_diplomaticas_nivel_check CHECK (nivel >= -100 AND nivel <= 100),
  CONSTRAINT relacoes_diplomaticas_diferentes CHECK (dominio_origem_id != dominio_destino_id),
  UNIQUE(dominio_origem_id, dominio_destino_id)
);

-- Wars table
CREATE TABLE guerras (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo tipo_guerra NOT NULL,
  fase fase_guerra NOT NULL,
  dominio_atacante_id UUID NOT NULL REFERENCES dominios(id),
  dominio_defensor_id UUID NOT NULL REFERENCES dominios(id),
  declarada_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  encerrada_em TIMESTAMP WITH TIME ZONE,
  vencedor_id UUID REFERENCES dominios(id),
  recursos_gastos JSONB DEFAULT '{}',
  
  CONSTRAINT guerras_diferentes CHECK (dominio_atacante_id != dominio_defensor_id)
);

-- Combat records table
CREATE TABLE combates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo tipo_combate NOT NULL,
  participantes UUID[] NOT NULL,
  vencedor_id UUID REFERENCES personagens(id),
  localizacao TEXT,
  duracao_segundos INTEGER NOT NULL DEFAULT 0,
  dados_combate JSONB NOT NULL DEFAULT '{}',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT combates_duracao_check CHECK (duracao_segundos >= 0)
);

-- Missions table
CREATE TABLE missoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  tipo tipo_missao NOT NULL,
  dificuldade dificuldade_missao NOT NULL,
  requisitos_nivel INTEGER DEFAULT 1,
  requisitos_dominio UUID[],
  recompensas JSONB NOT NULL DEFAULT '{}',
  ramificacoes JSONB DEFAULT '[]',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT missoes_titulo_check CHECK (char_length(titulo) >= 3 AND char_length(titulo) <= 100),
  CONSTRAINT missoes_descricao_check CHECK (char_length(descricao) >= 10 AND char_length(descricao) <= 2000),
  CONSTRAINT missoes_nivel_check CHECK (requisitos_nivel >= 1 AND requisitos_nivel <= 100)
);

-- Tournament table
CREATE TABLE torneios (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  formato tipo_torneio NOT NULL,
  status TEXT DEFAULT 'inscricao',
  premiacao_total BIGINT DEFAULT 0,
  taxa_inscricao BIGINT DEFAULT 0,
  nivel_minimo INTEGER DEFAULT 1,
  nivel_maximo INTEGER DEFAULT 100,
  inicio_em TIMESTAMP WITH TIME ZONE NOT NULL,
  fim_em TIMESTAMP WITH TIME ZONE,
  chaves JSONB DEFAULT '[]',
  
  CONSTRAINT torneios_nome_check CHECK (char_length(nome) >= 3 AND char_length(nome) <= 100),
  CONSTRAINT torneios_niveis_check CHECK (nivel_minimo <= nivel_maximo),
  CONSTRAINT torneios_premiacao_check CHECK (premiacao_total >= 0),
  CONSTRAINT torneios_taxa_check CHECK (taxa_inscricao >= 0)
);

-- Global events table
CREATE TABLE eventos_globais (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo tipo_evento_global NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  localizacao TEXT,
  nivel_minimo INTEGER DEFAULT 1,
  nivel_maximo INTEGER,
  recompensas JSONB NOT NULL DEFAULT '{}',
  duracao_minutos INTEGER NOT NULL,
  inicio_em TIMESTAMP WITH TIME ZONE NOT NULL,
  participantes UUID[] DEFAULT '{}',
  finalizado BOOLEAN DEFAULT FALSE,
  
  CONSTRAINT eventos_globais_titulo_check CHECK (char_length(titulo) >= 3 AND char_length(titulo) <= 100),
  CONSTRAINT eventos_globais_descricao_check CHECK (char_length(descricao) >= 10 AND char_length(descricao) <= 2000),
  CONSTRAINT eventos_globais_duracao_check CHECK (duracao_minutos > 0),
  CONSTRAINT eventos_globais_niveis_check CHECK (nivel_maximo IS NULL OR nivel_minimo <= nivel_maximo)
);

-- Primordial spirits table (Bijuu equivalent)
CREATE TABLE espiritos_primordiais (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL UNIQUE,
  nivel_poder INTEGER NOT NULL, -- 1-10 (similar to tails)
  atributos_base JSONB NOT NULL DEFAULT '{}',
  localizacao TEXT NOT NULL,
  aparece_em TIMESTAMP WITH TIME ZONE,
  desaparece_em TIMESTAMP WITH TIME ZONE,
  derrotado_por UUID REFERENCES personagens(id),
  
  CONSTRAINT espiritos_nivel_check CHECK (nivel_poder >= 1 AND nivel_poder <= 10)
);

-- Active transformations table (Jinchuuriki equivalent)
CREATE TABLE transformacoes_ativas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  personagem_id UUID NOT NULL REFERENCES personagens(id) ON DELETE CASCADE,
  espirito_id UUID NOT NULL REFERENCES espiritos_primordiais(id),
  fragmentos_coletados INTEGER DEFAULT 0, -- 0-100
  nivel_transformacao INTEGER DEFAULT 1, -- 1-10
  bonus_atributos JSONB NOT NULL DEFAULT '{}',
  habilidades_desbloqueadas TEXT[] DEFAULT '{}',
  ativada_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expira_em TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT transformacoes_fragmentos_check CHECK (fragmentos_coletados >= 0 AND fragmentos_coletados <= 100),
  CONSTRAINT transformacoes_nivel_check CHECK (nivel_transformacao >= 1 AND nivel_transformacao <= 10),
  UNIQUE(personagem_id, espirito_id)
);

-- Player wallet table (multi-currency system)
CREATE TABLE carteiras_jogador (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  personagem_id UUID NOT NULL REFERENCES personagens(id) ON DELETE CASCADE,
  koune BIGINT DEFAULT 0, -- Premium currency
  ryou BIGINT DEFAULT 0,   -- Standard currency
  zeni BIGINT DEFAULT 0,   -- Basic currency
  taxa_conversao JSONB DEFAULT '{"koune_to_ryou": 100, "ryou_to_zeni": 100}',
  ultima_atualizacao TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT carteiras_koune_check CHECK (koune >= 0),
  CONSTRAINT carteiras_ryou_check CHECK (ryou >= 0),
  CONSTRAINT carteiras_zeni_check CHECK (zeni >= 0),
  UNIQUE(personagem_id)
);

-- Marketplace items table
CREATE TABLE itens_mercado (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendedor_id UUID NOT NULL REFERENCES personagens(id),
  item_id TEXT NOT NULL,
  preco BIGINT NOT NULL,
  moeda tipo_moeda NOT NULL,
  quantidade INTEGER NOT NULL DEFAULT 1,
  tipo_anuncio tipo_anuncio NOT NULL,
  status TEXT DEFAULT 'ativo',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expira_em TIMESTAMP WITH TIME ZONE NOT NULL,
  
  CONSTRAINT itens_preco_check CHECK (preco > 0),
  CONSTRAINT itens_quantidade_check CHECK (quantidade > 0)
);

-- Auction table
CREATE TABLE leiloes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  item_mercado_id UUID NOT NULL REFERENCES itens_mercado(id),
  tipo_leilao tipo_leilao NOT NULL,
  lance_minimo BIGINT NOT NULL,
  lance_atual BIGINT,
  maior_licitante_id UUID REFERENCES personagens(id),
  fim_em TIMESTAMP WITH TIME ZONE NOT NULL,
  
  CONSTRAINT leiloes_lances_check CHECK (lance_atual IS NULL OR lance_atual >= lance_minimo)
);

-- Notifications table
CREATE TABLE notificacoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tipo TEXT NOT NULL,
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  destinatario_id UUID REFERENCES personagens(id),
  dominio_id UUID REFERENCES dominios(id),
  prioridade TEXT DEFAULT 'media',
  lida BOOLEAN DEFAULT FALSE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  dados_adicionais JSONB DEFAULT '{}',
  
  CONSTRAINT notificacoes_titulo_check CHECK (char_length(titulo) >= 3 AND char_length(titulo) <= 200),
  CONSTRAINT notificacoes_mensagem_check CHECK (char_length(mensagem) >= 10 AND char_length(mensagem) <= 1000)
);

-- Create indexes for performance
CREATE INDEX idx_personagens_usuario_id ON personagens(usuario_id);
CREATE INDEX idx_personagens_dominio_id ON personagens(dominio_id);
CREATE INDEX idx_personagens_nivel ON personagens(nivel);
CREATE INDEX idx_relacoes_diplomaticas_origem ON relacoes_diplomaticas(dominio_origem_id);
CREATE INDEX idx_relacoes_diplomaticas_destino ON relacoes_diplomaticas(dominio_destino_id);
CREATE INDEX idx_relacoes_diplomaticas_tipo ON relacoes_diplomaticas(tipo);
CREATE INDEX idx_guerras_atacante ON guerras(dominio_atacante_id);
CREATE INDEX idx_guerras_defensor ON guerras(dominio_defensor_id);
CREATE INDEX idx_guerras_fase ON guerras(fase);
CREATE INDEX idx_combates_tipo ON combates(tipo);
CREATE INDEX idx_combates_participantes ON combates USING GIN(participantes);
CREATE INDEX idx_combates_criado_em ON combates(criado_em DESC);
CREATE INDEX idx_eventos_globais_tipo ON eventos_globais(tipo);
CREATE INDEX idx_eventos_globais_inicio ON eventos_globais(inicio_em);
CREATE INDEX idx_eventos_globais_finalizado ON eventos_globais(finalizado);
CREATE INDEX idx_transformacoes_ativas_personagem ON transformacoes_ativas(personagem_id);
CREATE INDEX idx_transformacoes_ativas_espirito ON transformacoes_ativas(espirito_id);
CREATE INDEX idx_itens_mercado_vendedor ON itens_mercado(vendedor_id);
CREATE INDEX idx_itens_mercado_status ON itens_mercado(status);
CREATE INDEX idx_itens_mercado_tipo ON itens_mercado(tipo_anuncio);
CREATE INDEX idx_notificacoes_destinatario ON notificacoes(destinatario_id);
CREATE INDEX idx_notificacoes_lida ON notificacoes(lida);
CREATE INDEX idx_notificacoes_criado_em ON notificacoes(criado_em DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE dominios ENABLE ROW LEVEL SECURITY;
ALTER TABLE personagens ENABLE ROW LEVEL SECURITY;
ALTER TABLE relacoes_diplomaticas ENABLE ROW LEVEL SECURITY;
ALTER TABLE guerras ENABLE ROW LEVEL SECURITY;
ALTER TABLE combates ENABLE ROW LEVEL SECURITY;
ALTER TABLE missoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE torneios ENABLE ROW LEVEL SECURITY;
ALTER TABLE eventos_globais ENABLE ROW LEVEL SECURITY;
ALTER TABLE espiritos_primordiais ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformacoes_ativas ENABLE ROW LEVEL SECURITY;
ALTER TABLE carteiras_jogador ENABLE ROW LEVEL SECURITY;
ALTER TABLE itens_mercado ENABLE ROW LEVEL SECURITY;
ALTER TABLE leiloes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificacoes ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users policies
CREATE POLICY "Usuários podem ver seus próprios dados" ON usuarios
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Usuários podem atualizar seus próprios dados" ON usuarios
  FOR UPDATE USING (auth.uid() = id);

-- Characters policies
CREATE POLICY "Personagens são visíveis publicamente" ON personagens
  FOR SELECT USING (true);

CREATE POLICY "Usuários podem criar seus próprios personagens" ON personagens
  FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem atualizar seus próprios personagens" ON personagens
  FOR UPDATE USING (auth.uid() = usuario_id);

-- Domains policies
CREATE POLICY "Domínios são visíveis publicamente" ON dominios
  FOR SELECT USING (true);

CREATE POLICY "Líderes podem atualizar seus domínios" ON dominios
  FOR UPDATE USING (auth.uid() = lider_id);

-- Diplomatic relations policies
CREATE POLICY "Relações diplomáticas são visíveis publicamente" ON relacoes_diplomaticas
  FOR SELECT USING (true);

-- Wars policies
CREATE POLICY "Guerras são visíveis publicamente" ON guerras
  FOR SELECT USING (true);

-- Combat policies
CREATE POLICY "Combates são visíveis publicamente" ON combates
  FOR SELECT USING (true);

-- Missions policies
CREATE POLICY "Missões são visíveis publicamente" ON missoes
  FOR SELECT USING (true);

-- Tournament policies
CREATE POLICY "Torneios são visíveis publicamente" ON torneios
  FOR SELECT USING (true);

-- Global events policies
CREATE POLICY "Eventos globais são visíveis publicamente" ON eventos_globais
  FOR SELECT USING (true);

-- Primordial spirits policies
CREATE POLICY "Espíritos primordiais são visíveis publicamente" ON espiritos_primordiais
  FOR SELECT USING (true);

-- Transformations policies
CREATE POLICY "Transformações visíveis apenas para o dono" ON transformacoes_ativas
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem criar suas próprias transformações" ON transformacoes_ativas
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

CREATE POLICY "Usuários podem atualizar suas próprias transformações" ON transformacoes_ativas
  FOR UPDATE USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

-- Wallet policies
CREATE POLICY "Carteiras visíveis apenas para o dono" ON carteiras_jogador
  FOR SELECT USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = personagem_id));

-- Marketplace policies
CREATE POLICY "Itens do mercado visíveis publicamente" ON itens_mercado
  FOR SELECT USING (true);

CREATE POLICY "Usuários podem criar seus próprios anúncios" ON itens_mercado
  FOR INSERT WITH CHECK (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = vendedor_id));

CREATE POLICY "Vendedores podem atualizar seus próprios anúncios" ON itens_mercado
  FOR UPDATE USING (auth.uid() = (SELECT usuario_id FROM personagens WHERE id = vendedor_id));

-- Auction policies
CREATE POLICY "Leilões visíveis publicamente" ON leiloes
  FOR SELECT USING (true);

-- Notifications policies
CREATE POLICY "Notificações visíveis apenas para o destinatário" ON notificacoes
  FOR SELECT USING (auth.uid() = destinatario_id OR destinatario_id IS NULL);

CREATE POLICY "Usuários podem atualizar suas próprias notificações" ON notificacoes
  FOR UPDATE USING (auth.uid() = destinatario_id);

-- Grant permissions to anon and authenticated roles
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT INSERT ON usuarios, personagens, transformacoes_ativas, itens_mercado TO authenticated;
GRANT UPDATE ON usuarios, personagens, transformacoes_ativas, itens_mercado, notificacoes TO authenticated;
GRANT DELETE ON itens_mercado TO authenticated;

-- Create functions for automatic updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at columns
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_personagens_updated_at BEFORE UPDATE ON personagens
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_carteiras_updated_at BEFORE UPDATE ON carteiras_jogador
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();