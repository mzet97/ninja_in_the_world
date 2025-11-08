# PLANO DE AÇÃO - NINJA RPG MMORPG
# Data: 2024-01-15
# Status: Proposed → Accepted
# Autor: Análise de Implementação Pendente

## CONTEXTO
Projeto Ninja RPG MMORPG com arquitetura Next.js + Supabase identificou múltiplas pendências críticas que impedem funcionamento correto. Análise baseada em documentação técnica e código existente.

## DECISÃO
Executar correção estrutural em 3 fases prioritárias, seguindo Clean Architecture e DDD, com foco em estabilidade e segurança.

---

## FASE 1 - CRÍTICOS (BLOQUEANTES) 🚨
**Prazo:** 3-5 dias | **Responsável:** Backend Team

### 1.1 Correção de Nomenclatura DB
- [x] Renomear tabela `vilarejos` → `dominios` (padronizar com código)
- [x] Atualizar todas as referências: `personagens.dominio_id` (atual `vilarejo`)
- [x] Ajustar APIs: `GET /api/public/villages` → `GET /api/public/dominios`

### 1.2 Correção de IDs de Usuário
- [x] Substituir `usuarios.auth_id` por `usuarios.id` em todas as queries
- [x] Atualizar `auth_store.ts` para usar `id` ao invés de `auth_id`
- [x] Verificar endpoints afetados: `transformations`, `events`, `missions`

### 1.3 Criação de Tabelas Ausentes
```sql
-- participacoes_evento (referenciada por events/route.ts)
CREATE TABLE participacoes_evento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  evento_id UUID REFERENCES eventos(id) ON DELETE CASCADE,
  data_participacao TIMESTAMP DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'ativo',
  UNIQUE(usuario_id, evento_id)
);

-- transformacoes (referenciada por transformations/route.ts)
CREATE TABLE transformacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(100) NOT NULL,
  descricao TEXT,
  nivel_minimo INTEGER NOT NULL,
  requisitos JSONB DEFAULT '{}',
  efeitos JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

-- transformacoes_desbloqueadas (referenciada por transformations/route.ts)
CREATE TABLE transformacoes_desbloqueadas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  transformacao_id UUID REFERENCES transformacoes(id) ON DELETE CASCADE,
  data_desbloqueio TIMESTAMP DEFAULT NOW(),
  UNIQUE(usuario_id, transformacao_id)
);

-- notificacoes_globais (documentação técnica)
CREATE TABLE notificacoes_globais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo VARCHAR(200) NOT NULL,
  mensagem TEXT NOT NULL,
  tipo VARCHAR(50) NOT NULL,
  prioridade VARCHAR(20) DEFAULT 'normal',
  data_criacao TIMESTAMP DEFAULT NOW(),
  data_expiracao TIMESTAMP,
  metadados JSONB DEFAULT '{}'
);

-- notificacoes_lidas (documentação técnica)
CREATE TABLE notificacoes_lidas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notificacao_id UUID REFERENCES notificacoes_globais(id) ON DELETE CASCADE,
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  data_leitura TIMESTAMP DEFAULT NOW(),
  UNIQUE(notificacao_id, usuario_id)
);

-- auditoria_transformacoes (documentação técnica)
CREATE TABLE auditoria_transformacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  transformacao_id UUID REFERENCES transformacoes(id) ON DELETE CASCADE,
  acao VARCHAR(20) NOT NULL, -- 'ativar', 'desativar'
  data_acao TIMESTAMP DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT,
  metadados JSONB DEFAULT '{}'
);

-- fragmentos_essencia (documentação técnica - Jinchuuriki)
CREATE TABLE fragmentos_essencia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo VARCHAR(50) NOT NULL, -- 'jinchuuriki', 'elemental', etc
  quantidade INTEGER DEFAULT 0,
  data_aquisicao TIMESTAMP DEFAULT NOW(),
  UNIQUE(usuario_id, tipo)
);
```

### 1.4 Permissões Supabase
```sql
-- Grant permissions for new tables
GRANT SELECT ON participacoes_evento TO anon, authenticated;
GRANT INSERT, DELETE ON participacoes_evento TO authenticated;

GRANT SELECT ON transformacoes TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON transformacoes_desbloqueadas TO authenticated;

GRANT SELECT ON notificacoes_globais TO anon, authenticated;
GRANT SELECT, INSERT ON notificacoes_lidas TO authenticated;

GRANT SELECT, INSERT ON auditoria_transformacoes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON fragmentos_essencia TO authenticated;
```

---

## FASE 2 - ESSENCIAL (ESTABILIDADE) ⚡
**Prazo:** 5-7 dias | **Responsável:** Full Stack Team

### 2.1 Padronização de Erros (Problem Details)
- [ ] Implementar RFC 9457 em TODOS os endpoints
- [ ] Adicionar `traceId` e `spanId` em todos os erros
- [ ] Criar middleware global para tratamento de exceções
- [ ] Exemplo de estrutura:
```json
{
  "type": "/errors/validation-failed",
  "title": "Validation Failed",
  "status": 400,
  "detail": "The request body contains invalid parameters",
  "instance": "/api/v1/transformations",
  "traceId": "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01",
  "errors": {
    "transformacao_id": ["Transformation not unlocked by user"]
  }
}
```

### 2.2 Sistema de Notificações em Tempo Real (SSE)
- [ ] Implementar endpoint SSE: `GET /api/notifications/stream`
- [ ] Adicionar auth via query param token (seguro para SSE)
- [ ] Criar serviço de notificações com Redis pub/sub
- [ ] Integrar com Supabase Realtime como fallback
- [ ] Frontend: hook `useNotificationStream()`

### 2.3 Paginação e Ordenação Padronizada
- [ ] Adicionar parâmetros: `?page=1&pageSize=20&sort=-createdAt,name`
- [ ] Headers de resposta: `X-Total-Count`, `X-Total-Pages`
- [ ] Aplicar em: `/tournaments`, `/missions`, `/events`, `/marketplace`
- [ ] Validação de parâmetros (máx 100 itens por página)

### 2.4 Idempotência em POSTs Sensíveis ✅ IMPLEMENTADO
- [x] Adicionar header `Idempotency-Key` obrigatório em:
  - `POST /api/combat/attack` ✅
  - `POST /api/missions/start` ✅
  - `POST /api/tournaments/join` ✅
  - `POST /api/events/join` ✅
- [x] Criar tabela `idempotency_keys` para armazenar respostas
- [x] Implementar middleware `withIdempotency` para detecção e reutilização de respostas
- [x] Usar Problem Details (RFC 9457) para erros de idempotência
- [x] Implementar limpeza de chaves antigas com TTL
- [x] Adicionar testes automatizados para garantir comportamento idempotente
- [x] Criar endpoint de limpeza manual: `POST /api/cleanup/idempotency`

---

## FASE 3 - QUALIDADE & SEGURANÇA 🛡️
**Prazo:** 7-10 dias | **Responsável:** DevOps & Security Team

### 3.1 Observabilidade (OpenTelemetry)
- [ ] Adicionar tracing em todas as APIs
- [ ] Métricas customizadas: contador de transformações, tempo de missão
- [ ] Logs estruturados JSON com correlação
- [ ] Exportar para Jaeger/Tempo + Prometheus
- [ ] Dashboards Grafana básicos

### 3.2 Rate Limiting e Security Headers
- [ ] Implementar rate limit por IP e usuário
- [ ] Headers de segurança obrigatórios:
```
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
```

### 3.3 Testes Automatizados
- [ ] **Unit Tests**: domínio, validações, transformações (>=70% cobertura)
- [ ] **Integration Tests**: APIs com Testcontainers + Supabase local
- [ ] **E2E Tests**: fluxos críticos (login, transformação, missão)
- [ ] **Contract Tests**: validar schemas OpenAPI

### 3.4 Documentação e Monitoramento
- [ ] Atualizar OpenAPI/Swagger com todos endpoints
- [ ] Criar ADRs para decisões arquiteturais
- [ ] Documentar fluxos de erro e retry
- [ ] Configurar alertas para erros 5xx e latência >1s

---

## CRONOGRAMA VISUAL
```
Dia 1-3:  ████████ Fase 1 (Críticos)
Dia 4-7:  ████████ Fase 2 (Essencial)  
Dia 8-10: ████████ Fase 3 (Qualidade)
```

---

## DEFINIÇÃO DE PRONTO (DoD)
- [ ] Todas as tabelas criadas e populadas com dados de teste
- [ ] APIs retornando 200/201 com dados válidos
- [ ] Error handling padronizado com Problem Details
- [ ] Testes automatizados passando (mínimo 70% cobertura)
- [ ] Documentação OpenAPI atualizada
- [ ] Observabilidade implementada e dashboards criados
- [ ] Security scan sem vulnerabilidades críticas
- [ ] Performance: endpoints < 200ms (p95)

---

## RISCOS E MITIGAÇÃO
| Risco | Impacto | Mitigação |
|-------|---------|-----------|
| Migração de dados falha | Alto | Backup completo antes de executar, rollback automático |
| Quebra de APIs existentes | Alto | Versionamento v1 → v2, período de depreciação |
| Performance degradada | Médio | Cache Redis, índices otimizados, paginação |
| Falta de testes | Alto | Implementar TDD a partir da Fase 2 |

---

## PRÓXIMOS PASSOS
1. **Aprovação** deste plano pela equipe
2. **Setup** de ambiente de staging para testes
3. **Execução** da Fase 1 com pair programming
4. **Review** diário de progresso e ajustes
5. **Deploy** em produção com feature flags

---

**Status:** Aguardando aprovação ⏳
**Última atualização:** 2024-01-15
**Próxima revisão:** Após Fase 1