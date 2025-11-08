# Documentação Técnica - Sistema de Expansão RPG

## 1. Visão Geral dos Novos Sistemas

### 1.1 Sistema de Diplomacia e Guerras
O sistema de diplomacia permite que vilas (domínios) estabeleçam relações complexas entre si, incluindo alianças estratégicas, pactos de não-agressão, neutralidade, tensão, hostilidade e guerra declarada. O sistema utiliza um modelo de pontuação que varia de -100 (inimizade total) a +100 (aliança perfeita).

**Características principais:**
- **Relações Diplomáticas**: 6 estados possíveis com níveis de relacionamento
- **Tratados**: 4 tipos diferentes (aliança defensiva, pacto comercial, tratado de informações, pacto de migração)
- **Guerras**: 3 tipos (guerra total, guerra limitada, guerra de prestígio) com sistema de fases
- **Sistema de Influência Global**: Ranking mundial baseado em múltiplos fatores

### 1.2 Sistema de Eventos Globais
Eventos dinâmicos que ocorrem no mundo do jogo, incluindo caça a renegados e aparição de espíritos primordiais.

**Tipos de Eventos:**
- **Caça a Renegados**: Eventos a cada 2-4 horas com duração de 1 hora
- **Espíritos Primordiais**: Eventos especiais a cada 24-48 horas
- **Sistema de Participação**: Ranking baseado em contribuição e dano causado
- **Recompensas**: XP, moedas, itens raros e fragmentos de essência

### 1.3 Sistema de Transformações Espirituais
Sistema de Jinchuuriki inspirado em Naruto, onde jogadores podem coletar essência de espíritos primordiais para desbloquear transformações poderosas.

**Mecânicas principais:**
- **Fragmentos de Essência**: Coletados ao derrotar espíritos primordiais
- **Limite de 100 Essência**: Máximo por tipo de espírito
- **Multiplicadores Escalonados**: 1 essência = 10x status, até 100x com 10 essências
- **Transformações Permanentes**: Ao atingir 100/100 de essência

### 1.4 Sistema de Espionagem e Inteligência
Jogadores podem se tornar agentes secretos para realizar operações clandestinas.

**Tipos de Operações:**
- **Infiltração**: Obter informações sobre planos militares
- **Sabotagem**: Interromper produção de recursos
- **Contrainteligência**: Proteger segredos da própria vila
- **Diplomacia Sombria**: Influenciar decisões de outras vilas

## 2. Arquitetura Técnica

### 2.1 Diagrama de Arquitetura Geral
```mermaid
graph TD
    A[Frontend - Next.js] --> B[API Routes]
    B --> C[Supabase Client]
    C --> D[Supabase Database]
    B --> E[SSE Service]
    E --> F[Redis Cache]
    B --> G[Background Jobs]
    
    subgraph "Core Systems"
        H[Diplomacia Service]
        I[Guerra Service]
        J[Eventos Service]
        K[Transformações Service]
        L[Espionagem Service]
    end
    
    B --> H
    B --> I
    B --> J
    B --> K
    B --> L
    
    subgraph "External Services"
        M[Push Notifications]
        N[WebSocket Server]
    end
    
    E --> M
    E --> N
```

### 2.2 Diagrama de Fluxo de Dados
```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Database
    participant SSE
    participant Cache
    
    User->>Frontend: Ação diplomática
    Frontend->>API: POST /api/diplomacy/action
    API->>Database: Validar e salvar
    API->>Cache: Atualizar cache
    API->>SSE: Notificar usuários
    SSE->>Frontend: Evento em tempo real
    Frontend->>User: Atualizar interface
```

## 3. Modelos de Dados

### 3.1 Entidades Principais
```mermaid
erDiagram
    DOMINIOS ||--o{ RELACOES_DIPLOMATICAS : possui
    DOMINIOS ||--o{ GUERRAS : participa
    DOMINIOS ||--o{ TRATADOS : assina
    USUARIOS ||--o{ GUERRA_PARTICIPANTES : participa
    GUERRAS ||--o{ GUERRA_PARTICIPANTES : possui
    EVENTOS_GLOBAIS ||--o{ EVENTO_PARTICIPANTES : tem
    ESPIRITOS_PRIMORDIAIS ||--o{ FRAGMENTOS_ESSENCIA : concede
    PERSONAGENS ||--o{ FRAGMENTOS_ESSENCIA : coleta
    PERSONAGENS ||--o{ TRANSFORMACOES_ATIVAS : possui
    
    DOMINIOS {
        UUID id PK
        string nome
        string elemento_predominante
        UUID lider_supremo_id FK
        int influencia_total
        int poder_militar
        int estabilidade_economica
        int territorio_controlado
        int tecnologia_nivel
        json recursos
    }
    
    RELACOES_DIPLOMATICAS {
        UUID id PK
        UUID dominio_a_id FK
        UUID dominio_b_id FK
        string estado_diplomatico
        int nivel_relacao
        timestamp data_inicio
        timestamp data_expiracao
    }
    
    GUERRAS {
        UUID id PK
        UUID atacante_id FK
        UUID defensor_id FK
        string tipo_guerra
        string fase_atual
        int custo_ouro
        timestamp data_declaracao
        UUID vencedor_id FK
    }
    
    ESPIRITOS_PRIMORDIAIS {
        UUID id PK
        string nome
        string tipo_essencia
        int nivel_poder
        json atributos_base
        json habilidades
        string lore
    }
```

### 3.2 Tabelas de Eventos e Transformações
```sql
-- Eventos globais
CREATE TABLE eventos_globais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo VARCHAR(50) CHECK (tipo IN ('caça_renegado', 'espirito_primordial')),
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  inicio TIMESTAMP NOT NULL,
  fim TIMESTAMP NOT NULL,
  localizacao JSONB,
  dificuldade VARCHAR(20) CHECK (dificuldade IN ('facil', 'medio', 'dificil', 'elite')),
  status VARCHAR(20) CHECK (status IN ('ativo', 'finalizado', 'cancelado')),
  metadados JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Fragmentos de essência
CREATE TABLE fragmentos_essencia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personagem_id UUID REFERENCES personagens(id),
  espirito_id UUID REFERENCES espiritos_primordiais(id),
  quantidade INTEGER DEFAULT 0,
  essencia_total INTEGER DEFAULT 0,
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

## 4. APIs e Endpoints

### 4.1 API de Diplomacia
```typescript
// Declarar guerra
POST /api/diplomacy/declare-war
{
  "atacante_id": "uuid",
  "defensor_id": "uuid", 
  "tipo_guerra": "guerra_total|guerra_limitada|guerra_prestigio",
  "motivo": "string",
  "custo_ouro": number
}

// Estabelecer relação diplomática
POST /api/diplomacy/establish-relation
{
  "dominio_a_id": "uuid",
  "dominio_b_id": "uuid",
  "estado_diplomatico": "alianca_estrategica|pacto_nao_agressao|neutralidade|tensao|hostilidade",
  "tratado_tipo": "string"
}

// Propor tratado
POST /api/diplomacy/propose-treaty
{
  "nome": "string",
  "tipo_tratado": "alianca_defensiva|pacto_comercial|tratado_informacoes|pacto_migracao",
  "dominios_participantes": ["uuid"],
  "termos": {},
  "duracao_dias": number
}
```

### 4.2 API de Eventos Globais
```typescript
// Listar eventos ativos
GET /api/events/global
Response: {
  "eventos": [{
    "id": "uuid",
    "tipo": "caça_renegado|espirito_primordial",
    "titulo": "string",
    "descricao": "string",
    "inicio": "ISO8601",
    "fim": "ISO8601",
    "localizacao": {x: number, y: number, regiao: string},
    "dificuldade": "facil|medio|dificil|elite",
    "status": "ativo|finalizado|cancelado"
  }]
}

// Participar de evento
POST /api/events/join
{
  "evento_id": "uuid",
  "personagem_id": "uuid"
}

// Sair do evento
POST /api/events/leave
{
  "evento_id": "uuid",
  "personagem_id": "uuid"
}
```

### 4.3 API de Transformações
```typescript
// Ativar transformação
POST /api/transformations/activate
{
  "personagem_id": "uuid",
  "espirito_id": "uuid",
  "nivel_transformacao": number
}

// Desativar transformação
POST /api/transformations/deactivate
{
  "personagem_id": "uuid",
  "espirito_id": "uuid"
}

// Coletar fragmento de essência
POST /api/transformations/collect-essence
{
  "personagem_id": "uuid",
  "espirito_id": "uuid",
  "quantidade": number
}
```

### 4.4 API de Espionagem
```typescript
// Iniciar missão de espionagem
POST /api/espionage/start-mission
{
  "agente_id": "uuid",
  "tipo_missao": "infiltracao|sabotagem|contrainteligencia|diplomacia_sombria",
  "alvo_dominio_id": "uuid",
  "recursos_investidos": {
    "ouro": number,
    "equipamentos": string[]
  }
}

// Executar ação de espionagem
POST /api/espionage/execute-action
{
  "missao_id": "uuid",
  "acao": "string",
  "parametros": {}
}

// Verificar resultado da missão
GET /api/espionage/mission-result/:missao_id
```

## 5. Fluxos de Integração

### 5.1 Fluxo de Declaração de Guerra
```mermaid
flowchart TD
    A[Líder declara guerra] --> B{Validar recursos}
    B -->|Suficiente| C[Criar guerra]
    B -->|Insuficiente| D[Erro: Recursos insuficientes]
    C --> E[Notificar defensor]
    C --> F[Iniciar fase de mobilização]
    F --> G[Notificar participantes via SSE]
    G --> H[Atualizar rankings globais]
    
    E --> I[Enviar notificação push]
    I --> J[Atualizar UI em tempo real]
```

### 5.2 Fluxo de Evento Global
```mermaid
flowchart TD
    A[Sistema agenda evento] --> B[Criar evento global]
    B --> C[Definir localização e dificuldade]
    C --> D[Notificar jogadores online]
    D --> E[Jogadores se alistam]
    E --> F[Iniciar evento]
    F --> G[Processar participação]
    G --> H{Evento terminou?}
    H -->|Sim| I[Calcular recompensas]
    H -->|Não| G
    I --> J[Distribuir fragmentos de essência]
    J --> K[Atualizar rankings]
```

### 5.3 Fluxo de Transformação Espiritual
```mermaid
flowchart TD
    A[Jogador derrota espírito] --> B[Ganhar fragmentos de essência]
    B --> C{Essência >= 100?}
    C -->|Sim| D[Desbloquear transformação completa]
    C -->|Não| E[Armazenar fragmentos]
    D --> F[Ativar transformação]
    F --> G[Aplicar multiplicadores]
    G --> H[Atualizar status do personagem]
    H --> I[Notificar outros jogadores]
```

## 6. Regras de Negócio

### 6.1 Sistema de Influência Global
A influência de cada domínio é calculada baseada em:
- **Poder Militar (30%)**: Nível médio dos jogadores + recursos militares
- **Estabilidade Econômica (25%)**: Fluxo de recursos e comércio
- **Alianças Diplomáticas (20%)**: Número e qualidade de tratados
- **Controle Territorial (15%)**: Zonas sob influência direta
- **Tecnologia e Inovação (10%)**: Desenvolvimento de técnicas únicas

### 6.2 Classificação Mundial
| Rank | Faixa de Influência | Título | Benefícios |
|------|-------------------|---------|-------------|
| S | 90.000+ | **Superpotência** | Veto em conselhos globais, missões exclusivas |
| A | 70.000-89.999 | **Grande Potência** | Acesso a tecnologias avançadas, alianças preferenciais |
| B | 50.000-69.999 | **Potência Regional** | Zonas de influência expandidas, recursos bônus |
| C | 30.000-49.999 | **Vila Significativa** | Acesso a conselhos diplomáticos |
| D | 0-29.999 | **Vila em Desenvolvimento** | Proteção de vilas maiores, ajuda econômica |

### 6.3 Sistema de Espionagem
**Riscos e Recompensas:**
- **Sucesso**: Informações valiosas, pontos de prestígio, recompensas únicas
- **Falha**: Penalidades severas, perda de reputação, possível prisão
- **Risco de Descoberta**: Sistema de detecção baseado em habilidades e sorte

**Fatores de Sucesso:**
- Nível de espionagem do agente
- Recursos investidos na missão
- Relação diplomática entre vilas
- Tecnologia de contrainteligência do alvo

## 7. Implementação de Notificações SSE

### 7.1 Servidor SSE para Diplomacia
```typescript
// /api/sse/diplomacy/[userId]/route.ts
import { NextRequest } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  const userId = params.userId;
  
  const stream = new ReadableStream({
    start(controller) {
      // Enviar headers SSE
      const encoder = new TextEncoder();
      
      // Função para enviar eventos
      const sendEvent = (event: string, data: any) => {
        const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        controller.enqueue(encoder.encode(message));
      };
      
      // Inscrever no canal de eventos do usuário
      const unsubscribe = subscribeToUserChannel(userId, (event, data) => {
        sendEvent(event, data);
      });
      
      // Enviar evento de conexão estabelecida
      sendEvent('connected', { userId, timestamp: new Date().toISOString() });
      
      // Limpar ao desconectar
      request.signal.addEventListener('abort', () => {
        unsubscribe();
        controller.close();
      });
    }
  });
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

### 7.2 Client SSE Hook
```typescript
// hooks/useDiplomacySSE.ts
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useDiplomacySSE(userId: string) {
  const [eventSource, setEventSource] = useState<EventSource | null>(null);
  const [notificacoes, setNotificacoes] = useState<any[]>([]);

  useEffect(() => {
    if (!userId) return;

    const es = new EventSource(`/api/sse/diplomacy/${userId}`);
    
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
  }, [userId]);

  return { notificacoes, eventSource };
}
```

## 8. Considerações de Performance

### 8.1 Índices de Performance
```sql
-- Índices críticos para queries frequentes
CREATE INDEX idx_relacoes_diplomaticas_dominios ON relacoes_diplomaticas(dominio_a_id, dominio_b_id);
CREATE INDEX idx_guerras_status ON guerras(fase_atual, data_inicio);
CREATE INDEX idx_guerra_participantes_usuario ON guerra_participantes(usuario_id, guerra_id);
CREATE INDEX idx_eventos_globais_status ON eventos_globais(status, inicio);
CREATE INDEX idx_fragmentos_essencia_personagem ON fragmentos_essencia(personagem_id, espirito_id);
CREATE INDEX idx_transformacoes_ativas_personagem ON transformacoes_ativas(personagem_id, ativa);
```

### 8.2 Cache e Otimização
- **Redis Cache**: Armazenar rankings de influência e status de guerras
- **Materialized Views**: Views materializadas para estatísticas globais
- **Paginação**: Usar cursor-based pagination para listas grandes
- **Lazy Loading**: Carregar dados de transformações apenas quando necessário

### 8.3 Estratégias de Escalabilidade
- **Particionamento**: Particionar tabelas de eventos por data
- **Read Replicas**: Usar réplicas para consultas de estatísticas
- **CDN**: Cache de assets e dados estáticos
- **Rate Limiting**: Limitar requisições por usuário/IP

## 9. Considerações de Segurança

### 9.1 Row Level Security (RLS)
```sql
-- Exemplo de RLS para proteger dados sensíveis
ALTER TABLE relacoes_diplomaticas ENABLE ROW LEVEL SECURITY;

-- Permitir acesso apenas a relações que envolvem o domínio do usuário
CREATE POLICY relacoes_diplomaticas_policy ON relacoes_diplomaticas
FOR SELECT
USING (
  dominio_a_id IN (
    SELECT id FROM dominios WHERE lider_supremo_id = auth.uid()
  ) OR 
  dominio_b_id IN (
    SELECT id FROM dominios WHERE lider_supremo_id = auth.uid()
  )
);
```

### 9.2 Validações e Sanitização
- **Input Validation**: Validar todos os inputs no backend
- **SQL Injection**: Usar prepared statements e ORM
- **XSS Protection**: Escapar dados em templates e APIs
- **Rate Limiting**: Implementar rate limiting em endpoints críticos

### 9.3 Auditoria e Logs
```sql
-- Tabela de auditoria para ações diplomáticas
CREATE TABLE auditoria_diplomatica (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id),
  acao VARCHAR(100) NOT NULL,
  dados_anteriores JSONB,
  dados_novos JSONB,
  timestamp TIMESTAMP DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT
);

-- Trigger para registrar auditoria
CREATE OR REPLACE FUNCTION registrar_auditoria_diplomatica()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO auditoria_diplomatica (usuario_id, acao, dados_anteriores, dados_novos)
  VALUES (auth.uid(), TG_OP, OLD.*, NEW.*);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

## 10. Testes e Qualidade

### 10.1 Estratégia de Testes
- **Unit Tests**: Testar lógica de negócio isolada
- **Integration Tests**: Testar fluxos completos com banco de dados
- **E2E Tests**: Testar fluxos críticos como declaração de guerra
- **Load Tests**: Testar performance sob carga

### 10.2 Testes de Segurança
- **Penetration Testing**: Testar vulnerabilidades comuns
- **SQL Injection Tests**: Verificar proteção contra SQL injection
- **XSS Tests**: Testar proteção contra XSS
- **Authentication Tests**: Verificar fluxos de autenticação

## 11. Deployment e Operações

### 11.1 Estratégia de Deployment
- **Blue-Green Deployment**: Minimizar downtime
- **Database Migrations**: Versionar e testar migrations
- **Rollback Strategy**: Ter plano de rollback para mudanças críticas
- **Feature Flags**: Controlar lançamento de novas features

### 11.2 Monitoramento e Observabilidade
- **Application Monitoring**: Monitorar erros e performance
- **Database Monitoring**: Monitorar queries lentas e locks
- **Infrastructure Monitoring**: Monitorar recursos do servidor
- **User Analytics**: Rastrear comportamento do usuário

### 11.3 Manutenção e Suporte
- **Backup Strategy**: Backups regulares do banco de dados
- **Disaster Recovery**: Plano de recuperação de desastres
- **Documentation**: Manter documentação atualizada
- **Incident Response**: Procedimentos para lidar com incidentes