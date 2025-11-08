# Portal Administrativo - Ninja RPG
## Documentação Técnica Completa

### 1. Visão Geral do Sistema Admin

O portal administrativo do Ninja RPG é uma aplicação web completa construída com Next.js 14 e Supabase, projetada para fornecer controle total sobre todos os aspectos do jogo. O sistema implementa autenticação segura, autorização baseada em papéis (RBAC) e oferece interfaces intuitivas para gerenciamento de dados do jogo.

#### 1.1 Objetivos do Sistema
- Gerenciamento completo de todos os recursos do jogo
- Monitoramento em tempo real de métricas e estatísticas
- Auditoria completa de todas as ações administrativas
- Interface responsiva e intuitiva para administradores
- Segurança reforçada com múltiplas camadas de proteção

#### 1.2 Tecnologias Utilizadas
- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Authentication, Real-time)
- **Estado**: Context API, React Query
- **UI Components**: Headless UI, Lucide React Icons
- **Validação**: Zod Schema Validation
- **Observabilidade**: OpenTelemetry, Structured Logging

### 2. Estrutura de Autenticação e Autorização (RBAC)

#### 2.1 Hierarquia de Papéis

| Papel | Nível | Permissões |
|-------|--------|------------|
| Super Admin | 100 | Acesso total a todos os sistemas |
| Admin Sênior | 90 | Gerenciamento completo exceto configurações de sistema |
| Admin | 70 | Gerenciamento de jogadores, missões, itens |
| Moderador | 50 | Gerenciamento de chat, denúncias, eventos |
| Suporte | 30 | Visualização de dados, suporte a jogadores |

#### 2.2 Sistema de Permissões Granulares

```typescript
interface Permission {
  resource: string;           // 'players' | 'items' | 'quests' | 'tournaments'
  actions: string[];         // ['read', 'write', 'delete', 'moderate']
  conditions?: {            // Condições adicionais
    field: string;
    operator: 'eq' | 'gt' | 'lt' | 'in';
    value: any;
  }[];
}
```

#### 2.3 Fluxo de Autenticação

```mermaid
graph TD
    A[Login Admin] --> B{Verificar Credenciais}
    B -->|Válidas| C[Verificar Role]
    B -->|Inválidas| D[Negar Acesso]
    C --> E{Role >= 30?}
    E -->|Sim| F[Gerar JWT + Session]
    E -->|Não| D
    F --> G[Carregar Permissões]
    G --> H[Redirecionar para Dashboard]
    D --> I[Mostrar Erro]
```

### 3. CRUDs do Sistema Administrativo

#### 3.1 Gerenciamento de Usuários/Jogadores

**Campos Gerenciáveis:**
- Informações básicas (nome, email, data de registro)
- Status da conta (ativo, suspenso, banido)
- Nível e experiência do personagem
- Moedas e recursos (ryo, gemas, pontos)
- Estatísticas de jogo (vitórias, derrotas, missões completadas)
- Inventário e equipamentos
- Histórico de ações e punições

**Operações:**
- **Create**: Criar novos usuários com personagens iniciais
- **Read**: Visualizar perfis completos com filtros avançados
- **Update**: Editar qualquer campo, aplicar buffs/debuffs
- **Delete**: Soft delete com auditoria completa
- **Moderate**: Suspender, banir, restringir funcionalidades

#### 3.2 Gerenciamento de Personagens

**Campos:**
- Atributos base (força, agilidade, inteligência, resistência)
- Nível e pontos de experiência
- Vida e chakra máximos/atuais
- Especializações (Genjutsu, Ninjutsu, Taijutsu, Shinjutsu)
- Técnicas e habilidades aprendidas
- Clã e alinhamento (vila, organização)

#### 3.3 Gerenciamento de Missões/Quests

**Tipos de Missões:**
- História principal
- Missões diárias
- Eventos especiais
- Missões de clã/guilda
- Desafios PvP

**Campos:**
- Título, descrição, narrativa
- Requisitos (nível, itens, habilidades)
- Recompensas (exp, ryo, itens)
- Dificuldade e tempo limite
- Localização no mapa
- NPCs envolvidos

#### 3.4 Gerenciamento de Itens

**Categorias:**
- Armas (katana, kunai, shuriken)
- Armaduras e acessórios
- Consumíveis (poções, comidas)
- Materiais de crafting
- Itens cosméticos
- Itens premium

**Atributos:**
- Estatísticas de bônus
- Requisitos de uso
- Raridade (comum, raro, épico, lendário)
- Preço e disponibilidade
- Efeitos especiais

#### 3.5 Gerenciamento de Habilidades/Técnicas

**Sistema de Técnicas:**
- Técnicas elementais (fogo, água, terra, vento, raio)
- Técnicas de clã (Sharingan, Byakugan, etc.)
- Técnicas proibidas
- Técnicas de suporte
- Técnicas de invocação

**Campos:**
- Nome, descrição, elemento
- Custo de chakra
- Dano e efeitos
- Tempo de cooldown
- Requisitos de nível e especialização
- Animações e efeitos visuais

#### 3.6 Gerenciamento de Torneios/Eventos

**Tipos de Eventos:**
- Torneios PvP classificatórios
- Eventos sazonais
- Guerras entre vilas
- Desafios de clã
- Eventos de crafting

**Configurações:**
- Período de inscrição
- Regras e formato
- Prêmios por colocação
- Restrições de participação
- Sistema de pontuação

### 4. Dashboard Administrativo

#### 4.1 Métricas em Tempo Real

**Painel Principal:**
- Jogadores online agora
- Registros nas últimas 24h
- Taxa de retenção diária/semanal
- Receita e conversão
- Tickets de suporte abertos
- Incidentes críticos

**Gráficos Interativos:**
- Crescimento de usuários
- Distribuição de níveis
- Atividade por horário
- Performance de missões
- Economia do jogo
- PvP activity heatmap

#### 4.2 Sistema de Alertas

**Tipos de Alertas:**
- Spike de novos registros
- Queda abrupta de jogadores online
- Exploração detectada
- Erros críticos no servidor
- Estoque de itens premium baixo
- Anomalias econômicas

**Canais de Notificação:**
- Dashboard em tempo real
- Email para admins
- Notificações push
- Integração com Discord/Slack

### 5. Sistema de Logs e Auditoria

#### 5.1 Tipos de Logs

**Logs de Auditoria:**
- Todas as ações administrativas
- Mudanças em configurações
- Ações de moderação
- Acessos ao sistema
- Tentativas de acesso não autorizado

**Logs de Sistema:**
- Erros e exceções
- Performance queries
- Atividade de jogadores
- Transações econômicas
- Combate e PvP

#### 5.2 Estrutura de Logs

```typescript
interface AuditLog {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  resource: string;
  resourceId?: string;
  changes: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
}
```

#### 5.3 Retenção e Arquivamento

- Logs críticos: 2 anos
- Logs de auditoria: 1 ano
- Logs de sistema: 6 meses
- Logs de performance: 3 meses
- Backup automático para cold storage

### 6. Estrutura Técnica

#### 6.1 Arquitetura do Sistema

```mermaid
graph TB
    subgraph "Frontend Admin"
        A[Next.js Admin]
        B[React Components]
        C[Context API]
    end
    
    subgraph "API Layer"
        D[API Routes]
        E[Middleware Auth]
        F[Validation Layer]
    end
    
    subgraph "Business Logic"
        G[Services]
        H[Repositories]
        I[Domain Models]
    end
    
    subgraph "Data Layer"
        J[Supabase PostgreSQL]
        K[Row Level Security]
        L[Realtime Subscriptions]
    end
    
    A --> B --> C
    C --> D --> E
    E --> F --> G
    G --> H --> I
    H --> J
    J --> K
    L --> A
```

#### 6.2 Rotas da API Administrativa

```
/api/admin/
├── auth/
│   ├── login
│   ├── logout
│   ├── refresh
│   └── profile
├── users/
│   ├── list
│   ├── create
│   ├── [id]/
│   │   ├── get
│   │   ├── update
│   │   ├── delete
│   │   └── moderate
├── characters/
│   ├── list
│   ├── create
│   ├── [id]/
│   │   ├── get
│   │   ├── update
│   │   └── delete
├── quests/
│   ├── list
│   ├── create
│   ├── [id]/
│   │   ├── get
│   │   ├── update
│   │   └── delete
├── items/
│   ├── list
│   ├── create
│   ├── [id]/
│   │   ├── get
│   │   ├── update
│   │   └── delete
├── skills/
│   ├── list
│   ├── create
│   ├── [id]/
│   │   ├── get
│   │   ├── update
│   │   └── delete
├── tournaments/
│   ├── list
│   ├── create
│   ├── [id]/
│   │   ├── get
│   │   ├── update
│   │   └── delete
├── analytics/
│   ├── dashboard
│   ├── players
│   ├── economy
│   └── performance
└── logs/
    ├── audit
    ├── system
    └── export
```

#### 6.3 Estrutura de Pastas

```
src/app/admin/
├── (auth)/
│   ├── login/
│   │   └── page.tsx
│   └── logout/
├── (dashboard)/
│   ├── page.tsx
│   ├── users/
│   │   ├── page.tsx
│   │   ├── [id]/
│   │   │   └── page.tsx
│   │   └── new/
│   │       └── page.tsx
│   ├── characters/
│   ├── quests/
│   ├── items/
│   ├── skills/
│   ├── tournaments/
│   ├── analytics/
│   └── logs/
├── components/
│   ├── layout/
│   ├── forms/
│   ├── tables/
│   ├── charts/
│   └── ui/
├── hooks/
├── lib/
├── types/
└── utils/
```

### 7. Segurança e Validações

#### 7.1 Segurança em Múltiplas Camadas

**Autenticação:**
- JWT com refresh tokens
- Sessões com timeout automático
- Rate limiting por IP e usuário
- 2FA opcional para admins

**Autorização:**
- RBAC com níveis hierárquicos
- Verificação de permissões em cada endpoint
- Row Level Security no banco de dados
- Auditoria de todas as ações

**Validação de Dados:**
- Schema validation com Zod
- Sanitização de inputs
- Proteção contra SQL injection
- XSS protection

#### 7.2 Headers de Segurança

```typescript
const securityHeaders = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'",
  'Referrer-Policy': 'strict-origin-when-cross-origin'
};
```

#### 7.3 Rate Limiting

```typescript
const rateLimitConfig = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP',
  standardHeaders: true,
  legacyHeaders: false
};
```

### 8. Performance e Escalabilidade

#### 8.1 Otimizações

**Frontend:**
- Code splitting por rotas
- Lazy loading de componentes
- Memoização com React.memo
- Virtualização de listas grandes

**Backend:**
- Paginação em todas as listagens
- Índices otimizados no banco
- Cache de queries frequentes
- Connection pooling

**Banco de Dados:**
- Índices em campos de busca
- Particionamento de tabelas grandes
- Vacuum automático
- Backup incremental

#### 8.2 Monitoramento de Performance

**Métricas Monitoradas:**
- Tempo de resposta da API
- Queries lentas do banco
- Uso de memória e CPU
- Taxa de erros
- Tempo de carregamento das páginas

### 9. Manutenção e Deploy

#### 9.1 CI/CD Pipeline

```yaml
name: Deploy Admin Portal
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: npm ci
      - name: Run tests
        run: npm test
      - name: Run lint
        run: npm run lint
      - name: Run type check
        run: npm run type-check

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel
        run: vercel --prod --token=${{ secrets.VERCEL_TOKEN }}
```

#### 9.2 Rollback Strategy

- Deploys versionados
- Backup automático antes de deploys
- Rollback automático em caso de falha
- Testes de smoke pós-deploy

### 10. Requisitos de Infraestrutura

#### 10.1 Recursos Mínimos

**Frontend:**
- Next.js com SSR/SSG
- CDN para assets estáticos
- Cache de página com ISR

**Backend:**
- Supabase com RLS ativado
- Realtime para notificações
- Storage para uploads

**Monitoramento:**
- OpenTelemetry para traces
- Logs estruturados em JSON
- Métricas customizadas

#### 10.2 Escalabilidade

- Horizontal scaling com Vercel
- Banco de dados com read replicas
- Cache distribuído com Redis
- Load balancing automático

### 11. Considerações de Compliance

#### 11.1 LGPD/GDPR

- Consentimento para coleta de dados
- Direito ao esquecimento
- Portabilidade de dados
- Auditoria de acessos

#### 11.2 Regulamentações de Jogos

- Prevenção de jogo para menores
- Sistemas de autoexclusão
- Limites de gastos
- Fair play e anti-fraude

### 12. Roadmap de Implementação

#### Fase 1 - MVP (2 semanas)
- [ ] Sistema de autenticação
- [ ] Dashboard básico
- [ ] CRUD de usuários
- [ ] Logs de auditoria

#### Fase 2 - Funcionalidades Core (3 semanas)
- [ ] CRUD de personagens
- [ ] CRUD de missões
- [ ] CRUD de itens
- [ ] Sistema de busca e filtros

#### Fase 3 - Avançado (2 semanas)
- [ ] CRUD de habilidades
- [ ] CRUD de torneios
- [ ] Analytics completo
- [ ] Exportação de dados

#### Fase 4 - Otimização (1 semana)
- [ ] Performance tuning
- [ ] Testes completos
- [ ] Documentação
- [ ] Deploy e monitoramento

### 13. Conclusão

O portal administrativo do Ninja RPG fornece uma solução completa e robusta para gerenciamento do jogo. Com arquitetura moderna, segurança reforçada e interface intuitiva, o sistema permite que a equipe administrativa gerencie todos os aspectos do jogo de forma eficiente e segura.

A implementação segue as melhores práticas de desenvolvimento, com foco em escalabilidade, manutenibilidade e experiência do usuário. O sistema está pronto para crescer junto com o jogo e adaptar-se às necessidades futuras.