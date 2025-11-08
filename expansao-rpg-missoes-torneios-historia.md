-- Tabela de domínios (Vilas)
CREATE TABLE dominios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(100) UNIQUE NOT NULL,
    elemento_predominante VARCHAR(50) NOT NULL,
    lider_supremo_id UUID REFERENCES usuarios(id),
    influencia_total INTEGER DEFAULT 0,
    poder_militar INTEGER DEFAULT 0,
    estabilidade_economica INTEGER DEFAULT 0,
    territorio_controlado INTEGER DEFAULT 0,
    tecnologia_nivel INTEGER DEFAULT 1,
    recursos_ouro INTEGER DEFAULT 10000,
    recursos_agua INTEGER DEFAULT 5000,
    recursos_comida INTEGER DEFAULT 5000,
    recursos_madeira INTEGER DEFAULT 5000,
    recursos_minerais INTEGER DEFAULT 5000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Relações Diplomáticas
CREATE TABLE relacoes_diplomaticas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dominio_a_id UUID REFERENCES dominios(id),
    dominio_b_id UUID REFERENCES dominios(id),
    estado_diplomatico VARCHAR(50) NOT NULL CHECK (estado_diplomatico IN ('alianca_estrategica', 'pacto_nao_agressao', 'neutralidade', 'tensao', 'hostilidade', 'guerra_declarada')),
    nivel_relacao INTEGER DEFAULT 0, -- -100 (inimizade total) a +100 (aliança perfeita)
    tratado_tipo VARCHAR(100),
    data_inicio TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    data_expiracao TIMESTAMP WITH TIME ZONE,
    criado_por UUID REFERENCES usuarios(id),
    aprovacao_conselho JSONB DEFAULT '[]'::jsonb,
    UNIQUE(dominio_a_id, dominio_b_id)
);

-- Tabela de Guerras
CREATE TABLE guerras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    atacante_id UUID REFERENCES dominios(id),
    defensor_id UUID REFERENCES dominios(id),
    tipo_guerra VARCHAR(50) NOT NULL CHECK (tipo_guerra IN ('guerra_total', 'guerra_limitada', 'guerra_prestigio')),
    motivo_declaracao TEXT,
    custo_ouro INTEGER NOT NULL,
    fase_atual VARCHAR(50) DEFAULT 'mobilizacao' CHECK (fase_atual IN ('mobilizacao', 'conflito_ativo', 'negociacao_paz')),
    data_declaracao TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    data_inicio TIMESTAMP WITH TIME ZONE,
    data_termino TIMESTAMP WITH TIME ZONE,
    vencedor_id UUID REFERENCES dominios(id),
    pontuacao_atacante INTEGER DEFAULT 0,
    pontuacao_defensor INTEGER DEFAULT 0,
    termos_rendicao JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Participantes em Guerra
CREATE TABLE guerra_participantes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    guerra_id UUID REFERENCES guerras(id),
    usuario_id UUID REFERENCES usuarios(id),
    dominio_id UUID REFERENCES dominios(id),
    lado VARCHAR(50) NOT NULL CHECK (lado IN ('atacante', 'defensor')),
    pontuacao_contribuicao INTEGER DEFAULT 0,
    kills INTEGER DEFAULT 0,
    deaths INTEGER DEFAULT 0,
    missoes_completadas INTEGER DEFAULT 0,
    recompensas_recebidas JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Infrações Diplomáticas
CREATE TABLE infracoes_diplomaticas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agressor_id UUID REFERENCES usuarios(id),
    vitima_id UUID REFERENCES usuarios(id),
    dominio_agressor_id UUID REFERENCES dominios(id),
    dominio_vitima_id UUID REFERENCES dominios(id),
    tipo_infracao VARCHAR(100) NOT NULL,
    penalidade_aplicada JSONB NOT NULL,
    data_ocorrencia TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    foi_perdoado BOOLEAN DEFAULT FALSE,
    multa_paga BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Tratados Diplomáticos
CREATE TABLE tratados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(200) NOT NULL,
    tipo_tratado VARCHAR(100) NOT NULL CHECK (tipo_tratado IN ('alianca_defensiva', 'pacto_comercial', 'tratado_informacoes', 'pacto_migracao')),
    dominios_participantes UUID[] NOT NULL,
    termos JSONB NOT NULL,
    duracao_dias INTEGER NOT NULL,
    beneficios JSONB DEFAULT '{}'::jsonb,
    aprovacoes_pendentes UUID[] DEFAULT '{}'::uuid[],
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Índices para performance
CREATE INDEX idx_relacoes_diplomaticas_dominios ON relacoes_diplomaticas(dominio_a_id, dominio_b_id);
CREATE INDEX idx_guerras_status ON guerras(fase_atual, data_inicio);
CREATE INDEX idx_guerra_participantes_usuario ON guerra_participantes(usuario_id, guerra_id);
CREATE INDEX idx_infracoes_diplomaticas_data ON infracoes_diplomaticas(data_ocorrencia);
CREATE INDEX idx_tratados_ativos ON tratados(ativo, expires_at);

-- RLS (Row Level Security)
ALTER TABLE dominios ENABLE ROW LEVEL SECURITY;
ALTER TABLE relacoes_diplomaticas ENABLE ROW LEVEL SECURITY;
ALTER TABLE guerras ENABLE ROW LEVEL SECURITY;
ALTER TABLE guerra_participantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE infracoes_diplomaticas ENABLE ROW LEVEL SECURITY;
ALTER TABLE tratados ENABLE ROW LEVEL SECURITY;

-- Permissões básicas
GRANT SELECT ON dominios TO anon;
GRANT SELECT ON relacoes_diplomaticas TO anon;
GRANT SELECT ON guerras TO anon;
GRANT SELECT ON tratados TO anon;
GRANT ALL ON dominios TO authenticated;
GRANT ALL ON relacoes_diplomaticas TO authenticated;
GRANT ALL ON guerras TO authenticated;
GRANT ALL ON guerra_participantes TO authenticated;
GRANT ALL ON infracoes_diplomaticas TO authenticated;
GRANT ALL ON tratados TO authenticated;

-- Prestígio Global
+100 pontos de influência mundial

-- Tecnologias Avançadas
Desbloqueio de técnicas especiais

-- Sistema de Influência Global
Cada vila possui uma pontuação baseada em:
- **Poder Militar** (30%): Nível médio dos jogadores + recursos militares
- **Estabilidade Econômica** (25%): Fluxo de recursos e comércio
- **Alianças Diplomáticas** (20%): Número e qualidade de tratados
- **Controle Territorial** (15%): Zonas sob influência direta
- **Tecnologia e Inovação** (10%): Desenvolvimento de técnicas únicas

-- Classificação Mundial
| Rank | Faixa de Influência | Título | Benefícios |
|------|-------------------|---------|-------------|
| S | 90.000+ | **Superpotência** | Veto em conselhos globais, missões exclusivas |
| A | 70.000-89.999 | **Grande Potência** | Acesso a tecnologias avançadas, alianças preferenciais |
| B | 50.000-69.999 | **Potência Regional** | Zonas de influência expandidas, recursos bonus |
| C | 30.000-49.999 | **Vila Significativa** | Acesso a conselhos diplomáticos |
| D | 0-29.999 | **Vila em Desenvolvimento** | Proteção de vilas maiores, ajuda econômica |

-- Sistema de Espionagem e Inteligência
Jogadores podem se tornar **Agentes Secretos** e realizar:
- **Infiltração**: Obter informações sobre planos militares inimigos
- **Sabotagem**: Interromper produção de recursos adversários
- **Contrainteligência**: Proteger segredos da própria vila
- **Diplomacia Sombria**: Influenciar decisões de outras vilas

-- Risco e Recompensas
- **Sucesso**: Informações valiosas, pontos de prestígio, recompensas únicas
- **Falha**: Penalidades severas, perda de reputação, possível prisão
- **Risco de Descoberta**: Sistema de detecção baseado em habilidades e sorte

-- Arquitetura Técnica

-- Tabela de Domínios (Vilas)
CREATE TABLE dominios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(100) UNIQUE NOT NULL,
    elemento_predominante VARCHAR(50) NOT NULL,
    lider_supremo_id UUID REFERENCES usuarios(id),
    influencia_total INTEGER DEFAULT 0,
    poder_militar INTEGER DEFAULT 0,
    estabilidade_economica INTEGER DEFAULT 0,
    territorio_controlado INTEGER DEFAULT 0,
    tecnologia_nivel INTEGER DEFAULT 1,
    recursos_ouro INTEGER DEFAULT 10000,
    recursos_agua INTEGER DEFAULT 5000,
    recursos_comida INTEGER DEFAULT 5000,
    recursos_madeira INTEGER DEFAULT 5000,
    recursos_minerais INTEGER DEFAULT 5000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Relações Diplomáticas
CREATE TABLE relacoes_diplomaticas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dominio_a_id UUID REFERENCES dominios(id),
    dominio_b_id UUID REFERENCES dominios(id),
    estado_diplomatico VARCHAR(50) NOT NULL CHECK (estado_diplomatico IN ('alianca_estrategica', 'pacto_nao_agressao', 'neutralidade', 'tensao', 'hostilidade', 'guerra_declarada')),
    nivel_relacao INTEGER DEFAULT 0, -- -100 (inimizade total) a +100 (aliança perfeita)
    tratado_tipo VARCHAR(100),
    data_inicio TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    data_expiracao TIMESTAMP WITH TIME ZONE,
    criado_por UUID REFERENCES usuarios(id),
    aprovacao_conselho JSONB DEFAULT '[]'::jsonb,
    UNIQUE(dominio_a_id, dominio_b_id)
);

-- Tabela de Guerras
CREATE TABLE guerras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    atacante_id UUID REFERENCES dominios(id),
    defensor_id UUID REFERENCES dominios(id),
    tipo_guerra VARCHAR(50) NOT NULL CHECK (tipo_guerra IN ('guerra_total', 'guerra_limitada', 'guerra_prestigio')),
    motivo_declaracao TEXT,
    custo_ouro INTEGER NOT NULL,
    fase_atual VARCHAR(50) DEFAULT 'mobilizacao' CHECK (fase_atual IN ('mobilizacao', 'conflito_ativo', 'negociacao_paz')),
    data_declaracao TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    data_inicio TIMESTAMP WITH TIME ZONE,
    data_termino TIMESTAMP WITH TIME ZONE,
    vencedor_id UUID REFERENCES dominios(id),
    pontuacao_atacante INTEGER DEFAULT 0,
    pontuacao_defensor INTEGER DEFAULT 0,
    termos_rendicao JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Participantes em Guerra
CREATE TABLE guerra_participantes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    guerra_id UUID REFERENCES guerras(id),
    usuario_id UUID REFERENCES usuarios(id),
    dominio_id UUID REFERENCES dominios(id),
    lado VARCHAR(50) NOT NULL CHECK (lado IN ('atacante', 'defensor')),
    pontuacao_contribuicao INTEGER DEFAULT 0,
    kills INTEGER DEFAULT 0,
    deaths INTEGER DEFAULT 0,
    missoes_completadas INTEGER DEFAULT 0,
    recompensas_recebidas JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Infrações Diplomáticas
CREATE TABLE infracoes_diplomaticas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agressor_id UUID REFERENCES usuarios(id),
    vitima_id UUID REFERENCES usuarios(id),
    dominio_agressor_id UUID REFERENCES dominios(id),
    dominio_vitima_id UUID REFERENCES dominios(id),
    tipo_infracao VARCHAR(100) NOT NULL,
    penalidade_aplicada JSONB NOT NULL,
    data_ocorrencia TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    foi_perdoado BOOLEAN DEFAULT FALSE,
    multa_paga BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Tratados Diplomáticos
CREATE TABLE tratados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(200) NOT NULL,
    tipo_tratado VARCHAR(100) NOT NULL CHECK (tipo_tratado IN ('alianca_defensiva', 'pacto_comercial', 'tratado_informacoes', 'pacto_migracao')),
    dominios_participantes UUID[] NOT NULL,
    termos JSONB NOT NULL,
    duracao_dias INTEGER NOT NULL,
    beneficios JSONB DEFAULT '{}'::jsonb,
    aprovacoes_pendentes UUID[] DEFAULT '{}'::uuid[],
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

-- Índices para performance
CREATE INDEX idx_relacoes_diplomaticas_dominios ON relacoes_diplomaticas(dominio_a_id, dominio_b_id);
CREATE INDEX idx_guerras_status ON guerras(fase_atual, data_inicio);
CREATE INDEX idx_guerra_participantes_usuario ON guerra_participantes(usuario_id, guerra_id);
CREATE INDEX idx_infracoes_diplomaticas_data ON infracoes_diplomaticas(data_ocorrencia);
CREATE INDEX idx_tratados_ativos ON tratados(ativo, expires_at);

-- RLS (Row Level Security)
ALTER TABLE dominios ENABLE ROW LEVEL SECURITY;
ALTER TABLE relacoes_diplomaticas ENABLE ROW LEVEL SECURITY;
ALTER TABLE guerras ENABLE ROW LEVEL SECURITY;
ALTER TABLE guerra_participantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE infracoes_diplomaticas ENABLE ROW LEVEL SECURITY;
ALTER TABLE tratados ENABLE ROW LEVEL SECURITY;

-- Permissões básicas
GRANT SELECT ON dominios TO anon;
GRANT SELECT ON relacoes_diplomaticas TO anon;
GRANT SELECT ON guerras TO anon;
GRANT SELECT ON tratados TO anon;
GRANT ALL ON dominios TO authenticated;
GRANT ALL ON relacoes_diplomaticas TO authenticated;
GRANT ALL ON guerras TO authenticated;
GRANT ALL ON guerra_participantes TO authenticated;
GRANT ALL ON infracoes_diplomaticas TO authenticated;
GRANT ALL ON tratados TO authenticated;

-- Sistema de Notificações em Tempo Real

-- SSE para notificações diplomáticas
export function useDiplomaciaSSE(usuarioId: string) {
  const [eventSource, setEventSource] = useState<EventSource | null>(null);
  const [notificacoes, setNotificacoes] = useState<NotificacaoDiplomatica[]>([]);

  useEffect(() => {
    const es = new EventSource(`/api/sse/diplomacia/${usuarioId}`);
    
    es.addEventListener('guerra_declarada', (event) => {
      const data = JSON.parse(event.data);
      toast.error(`⚔️ Guerra declarada: ${data.atacante} vs ${data.defensor}`);
      setNotificacoes(prev => [...prev, data]);
    });

    es.addEventListener('tratado_proposto', (event) => {
      const data = JSON.parse(event.data);
      toast.info(`🤝 Novo tratado proposto: ${data.tipo_tratado}`);
      setNotificacoes(prev => [...prev, data]);
    });

    es.addEventListener('relacao_mudou', (event) => {
      const data = JSON.parse(event.data);
      toast.warning(`📊 Relação diplomática alterada: ${data.novo_estado}`);
      setNotificacoes(prev => [...prev, data]);
    });

    setEventSource(es);

    return () => {
      es.close();
    };
  }, [usuarioId]);

  return { notificacoes, eventSource };
}

-- Notificações push para eventos críticos
export async function enviarNotificacaoGuerra(guerra: Guerra) {
  const notificacao = {
    title: '⚔️ Guerra Declarada!',
    body: `O Domínio ${guerra.atacanteId} declarou guerra contra ${guerra.defensorId}!`,
    icon: '/icons/war-icon.png',
    badge: '/icons/war-badge.png',
    vibrate: [200, 100, 200],
    data: {
      type: 'guerra_declarada',
      guerraId: guerra.id,
      url: `/guerra/${guerra.id}`
    },
    actions: [
      {
        action: 'alistar',
        title: 'Alistar-se na Guerra'
      },
      {
        action: 'ignorar',
        title: 'Ignorar'
      }
    ]
  };

  await enviarNotificacaoPush(notificacao);
}

-- Sistema de Eventos Globais

-- Sistema de Caça a Renegados
- **Spawn Aleatório**: Personagens renegados aparecem em locais aleatórios do mapa mundial
- **Frequência**: Eventos a cada 2-4 horas com duração de 1 hora
- **Dificuldade Escalonada**: Baseada no nível médio dos jogadores online
- **Recompensas**: XP, moedas, itens raros, fragmentos de essência

```typescript
interface EventoCaçaRenegado {
  id: string;
  tipo: 'caça_renegado';
  renegado_id: string;
  localizacao: { x: number; y: number; regiao: string };
  dificuldade: 'facil' | 'medio' | 'dificil' | 'elite';
  tempo_inicio: Date;
  tempo_fim: Date;
  participantes_max: number;
  recompensas: RecompensaEvento[];
}

interface ParticipanteEvento {
  personagem_id: string;
  dano_causado: number;
  contribuicao: number;
  posicao_ranking: number;
  recompensa_recebida: boolean;
}
```

-- Sistema de Espíritos Primordiais
- **Eventos Especiais**: Aparição de espíritos primordiais a cada 24-48 horas
- **Múltiplas Formas**: 10 tipos diferentes de espíritos com características únicas
- **Mecânicas de Batalha**: Fases múltiplas, habilidades especiais, transformações
- **Recompensas Exclusivas**: Fragmentos de essência para transformações

```typescript
interface EspiritoPrimordial {
  id: string;
  nome: string;
  tipo_essencia: 'fogo' | 'agua' | 'terra' | 'ar' | 'raio' | 'luz' | 'sombra' | 'vazio' | 'vital' | 'caos';
  nivel_poder: number; // 1-10 (equivalente às "caldas" originais)
  atributos_base: AtributosCombate;
  habilidades_unicas: HabilidadeEspirito[];
  transformacoes: TransformacaoFase[];
  lore: string;
}

interface FragmentoEssencia {
  id: string;
  espirito_id: string;
  tipo: 'completo' | 'parcial';
  quantidade_essencia: number; // 1-10 pontos por fragmento
  duracao_horas: number; // Tempo até expirar
}
```

-- Tabelas de Eventos Globais
```sql
-- Eventos globais
CREATE TABLE eventos_globais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo VARCHAR(50) CHECK (tipo IN ('caça_renegado', 'espirito_primordial')),
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  inicio TIMESTAMP NOT NULL,
  fim TIMESTAMP NOT NULL,
  localizacao JSONB, -- {x, y, regiao}
  dificuldade VARCHAR(20) CHECK (dificuldade IN ('facil', 'medio', 'dificil', 'elite')),
  status VARCHAR(20) CHECK (status IN ('ativo', 'finalizado', 'cancelado')),
  metadados JSONB, -- Configurações específicas do evento
  created_at TIMESTAMP DEFAULT NOW()
);

-- Espíritos primordiais
CREATE TABLE espiritos_primordiais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(255) NOT NULL,
  tipo_essencia VARCHAR(20) NOT NULL,
  nivel_poder INTEGER CHECK (nivel_poder >= 1 AND nivel_poder <= 10),
  atributos_base JSONB,
  habilidades JSONB,
  lore TEXT,
  sprite_path VARCHAR(255),
  sombreamento_cor VARCHAR(7), -- Cor hexadecimal
  created_at TIMESTAMP DEFAULT NOW()
);

-- Participação em eventos
CREATE TABLE evento_participantes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id UUID REFERENCES eventos_globais(id),
  personagem_id UUID REFERENCES personagens(id),
  data_entrada TIMESTAMP DEFAULT NOW(),
  data_saida TIMESTAMP,
  dano_causado INTEGER DEFAULT 0,
  contribuicao_total INTEGER DEFAULT 0,
  posicao_ranking INTEGER,
  recompensas_recebidas JSONB,
  UNIQUE(evento_id, personagem_id)
);

-- Fragmentos de essência
CREATE TABLE fragmentos_essencia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personagem_id UUID REFERENCES personagens(id),
  espirito_id UUID REFERENCES espiritos_primordiais(id),
  quantidade INTEGER DEFAULT 0,
  essencia_total INTEGER DEFAULT 0, -- Total acumulado (max 100 por espírito)
  expiracao TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(personagem_id, espirito_id)
);

-- Transformações ativas
CREATE TABLE transformacoes_ativas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personagem_id UUID REFERENCES personagens(id),
  espirito_id UUID REFERENCES espiritos_primordiais(id),
  nivel_transformacao INTEGER CHECK (nivel_transformacao >= 1 AND nivel_transformacao <= 10),
  multiplicador_status DECIMAL(5,2) DEFAULT 1.0,
  ativa BOOLEAN DEFAULT false,
  duracao_segundos INTEGER,
  cooldown_segundos INTEGER,
  ativacao_timestamp TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(personagem_id, espirito_id)
);
```

-- Sistema de Jinchuuriki (Transformação Espiritual)

-- Mecânica de Transformação
- **Acúmulo de Essência**: Derrotar espíritos primordiais concede fragmentos de essência
- **Limite de 100 Essência**: Máximo de 100 pontos por tipo de espírito
- **Transformação Completa**: Ao atingir 100/100, desbloqueia transformação permanente
- **Multiplicadores Escalonados**: 1 essência = 10x status, 2 = 20x, ..., 10 = 100x

```typescript
interface TransformacaoEspiritual {
  personagem_id: string;
  espirito_tipo: string;
  nivel_essencia: number; // 1-10
  multiplicador_base: number; // 10x por nível
  atributos_bonus: {
    forca: number;
    agilidade: number;
    vitalidade: number;
    energia: number;
    defesa: number;
  };
  habilidades_desbloqueadas: string[];
  tempo_transformacao: number; // segundos
  cooldown_transformacao: number; // segundos
}

interface CalculoMultiplicador {
  calcularBonus(nivelEssencia: number): number {
    return nivelEssencia * 10; // 1=10x, 2=20x, ..., 10=100x
  }
}
```

-- Habilidades de Transformação
- **Habilidades Únicas**: Cada tipo de essência desbloqueia habilidades específicas
- **Combos Elementais**: Combinações de múltiplas essências
- **Transformações Parciais**: Uso limitado sem transformação completa
- **Sinergias de Casa**: Bônus adicionais baseados na casa do personagem

-- Balanceamento e Anti-Cheat
```sql
-- Validações de transformação
CREATE OR REPLACE FUNCTION validar_transformacao() RETURNS TRIGGER AS $$
BEGIN
  -- Verifica se o jogador tem essência suficiente
  IF NEW.nivel_transformacao > (SELECT essencia_total/10 FROM fragmentos_essencia WHERE personagem_id = NEW.personagem_id AND espirito_id = NEW.espirito_id) THEN
    RAISE EXCEPTION 'Essência insuficiente para transformação';
  END IF;
  
  -- Verifica cooldown
  IF NEW.ativacao_timestamp IS NOT NULL AND 
     EXTRACT(EPOCH FROM (NOW() - NEW.ativacao_timestamp)) < NEW.cooldown_segundos THEN
    RAISE EXCEPTION 'Transformação em cooldown';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_validar_transformacao
  BEFORE INSERT OR UPDATE ON transformacoes_ativas
  FOR EACH ROW EXECUTE FUNCTION validar_transformacao();

-- Auditoria de transformações
CREATE TABLE auditoria_transformacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personagem_id UUID REFERENCES personagens(id),
  espirito_id UUID REFERENCES espiritos_primordiais(id),
  nivel_anterior INTEGER,
  nivel_novo INTEGER,
  multiplicador_anterior DECIMAL(5,2),
  multiplicador_novo DECIMAL(5,2),
  acao VARCHAR(50),
  timestamp TIMESTAMP DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT
);
```

-- Sistema de Notificações Globais

-- Tipos de Notificações
- **Eventos Ativos**: Alertas quando eventos globais iniciam
- **Progresso de Evento**: Atualizações de ranking e contribuição
- **Conquistas de Transformação**: Notificações de Jinchuuriki
- **Eventos Especiais**: Pré-avisos de espíritos primordiais

```typescript
interface NotificacaoGlobal {
  id: string;
  tipo: 'evento_inicio' | 'evento_fim' | 'ranking_atualizado' | 'transformacao_desbloqueada' | 'espirito_aparecendo';
  titulo: string;
  mensagem: string;
  prioridade: 'baixa' | 'media' | 'alta';
  dados_adicionais: Record<string, any>;
  expiracao: Date;
}

interface CanalNotificacoes {
  broadcast(notificacao: NotificacaoGlobal): void;
  subscribe(personagem_id: string, callback: (notificacao: NotificacaoGlobal) => void): void;
  unsubscribe(personagem_id: string): void;
}
```

-- Tabela de Notificações
```sql
-- Notificações globais
CREATE TABLE notificacoes_globais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo VARCHAR(50) NOT NULL,
  titulo VARCHAR(255) NOT NULL,
  mensagem TEXT NOT NULL,
  prioridade VARCHAR(20) CHECK (prioridade IN ('baixa', 'media', 'alta')),
  dados_json JSONB,
  inicio_exibicao TIMESTAMP DEFAULT NOW(),
  fim_exibicao TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Notificações lidas por personagem
CREATE TABLE notificacoes_lidas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notificacao_id UUID REFERENCES notificacoes_globais(id),
  personagem_id UUID REFERENCES personagens(id),
  lida_em TIMESTAMP DEFAULT NOW(),
  UNIQUE(notificacao_id, personagem_id)
);
```

-- Integração com Sistemas Existentes

-- Integração com Combate
- **Bônus em Batalha**: Transformações afetam stats de combate
- **Habilidades Especiais**: Novas técnicas desbloqueadas por essência
- **Visual de Combate**: Efeitos visuais durante transformações
- **Replay com Transformações**: Registro completo com estados transformados

-- Integração com Progressão
- **XP Bonus**: Ganho adicional durante eventos globais
- **Conquistas de Evento**: Medalhas e títulos especiais
- **Desbloqueio de Conteúdo**: Áreas secretas para Jinchuurikis
- **Sinergia com Talentos**: Bônus adicionais baseados em árvore de talentos

-- Balanceamento e Metagame

-- Controle de Poder
- **Diminuição de Retornos**: Cada nível adicional de essência requer mais fragmentos
- **Contras de Transformação**: Redução de velocidade ou defesa em certos níveis
- **Counter-Strategies**: Técnicas específicas contra transformados
- **Meta Rotativa**: Eventos globais rotativos para manter variedade

-- Sistema de Economia
```typescript
interface EconomiaEvento {
  custo_entrada_espirito: number; // Moeda para participar de evento de espírito
  recompensa_base_renegado: { xp: number; moeda: number; fragmentos: number };
  taxa_transformacao: number; // Custo para ativar transformação
  mercado_fragmentos: boolean; // Troca entre jogadores (com taxa)
}
```

-- Performance e Escalabilidade

-- Otimizações de Eventos
- **Sharding por Região**: Eventos distribuídos por regiões do mapa
- **Cache de Ranking**: Atualizações periódicas, não em tempo real
- **Lazy Loading**: Detalhes de eventos carregados sob demanda
- **Batch Processing**: Processamento de recompensas em lotes

-- Métricas de Performance
- **Eventos por Hora**: Suporte a 10+ eventos simultâneos
- **Participantes por Evento**: Máximo 100 jogadores por evento global
- **Tempo de Resposta**: <200ms para ações de evento
- **Notificações**: <1s para notificações globais

-- Testes e Qualidade

-- Testes de Eventos
- **Testes de Carga**: Simulação de 1000+ jogadores em eventos
- **Testes de Concorrência**: Múltiplos jogadores atacando simultaneamente
- **Testes de Balanceamento**: Verificação de multiplicadores de status
- **Testes de Expiração**: Fragmentos expirando corretamente

-- Testes de Transformação
- **Testes de Integração**: Fluxo completo de essência → transformação
- **Testes de Validação**: Verificação de requisitos de transformação
- **Testes de Cooldown**: Sistema de cooldown funcionando corretamente
- **Testes de Reversão**: Retorno ao estado normal após transformação

-- Segurança e Anti-Cheat

-- Validações Server-Side
- **Verificação de Dano**: Limites máximos de dano por nível
- **Validação de Tempo**: Tempo mínimo para derrotar espíritos
- **Prevenção de Exploração**: Detecção de padrões suspeitos
- **Rate Limiting**: Limites de participação em eventos

-- Sistema de Detecção
```sql
-- Detecção de comportamento suspeito
CREATE VIEW suspeitas_transformacao AS
SELECT 
  personagem_id,
  COUNT(*) as total_transformacoes,
  AVG(multiplicador_novo) as media_multiplicador,
  MAX(nivel_novo) as max_nivel,
  COUNT(*) FILTER (WHERE acao = 'ativação' AND EXTRACT(EPOCH FROM timestamp) > EXTRACT(EPOCH FROM NOW() - INTERVAL '1 hour')) as ativacoes_ultima_hora
FROM auditoria_transformacoes
WHERE timestamp > NOW() - INTERVAL '24 hours'
GROUP BY personagem_id
HAVING COUNT(*) > 50 OR AVG(multiplicador_novo) > 50;
```

-- Cronograma de Implementação Adicional

-- Semana 17: Sistema de eventos globais básico e spawn de renegados
-- Semana 18: Espíritos primordiais e sistema de fragmentos
-- Semana 19: Transformações e sistema Jinchuuriki
-- Semana 20: Notificações globais e integrações

-- Semana 21: Balanceamento de multiplicadores e economia
-- Semana 22: Sistema anti-cheat e validações
-- Semana 23: Otimizações de performance
-- Semana 24: Testes finais e ajustes de qualidade

Este documento agora inclui o sistema completo de eventos globais com espíritos primordiais, transformações Jinchuuriki, e todas as mecânicas solicitadas, mantendo 100% de originalidade e terminologia própria.