# Ninja RPG (Projeto Consolidado)

Este repositório contém o projeto Next.js consolidado, com observabilidade básica (OpenTelemetry) e middleware seguro para Edge. Também inclui um endpoint de transformações com idempotência e um health check.

## Estrutura
- `src/app/api/v1/health/route.ts`: Health check (`GET /api/v1/health`).
- `src/app/api/transformations/route.ts`: Endpoint de transformações (`POST /api/transformations`) com idempotência.
- `src/lib/idempotency`: Serviço e middleware de idempotência.
- `src/lib/observabilidade`: Edge logger/telemetry seguros.
- `middleware.ts`: Middleware de proxy/observabilidade (Next.js 16).
- `scripts/verify-obs.mjs` e `scripts/demo-obs.mjs`: verificação e demonstração de observabilidade.

## Desenvolvimento
1. Instale dependências: `npm install`
2. Suba o servidor: `npm run dev`
3. Health: `http://localhost:3000/api/v1/health`
4. Transformations:
   - POST `http://localhost:3000/api/transformations`
   - Body: `{ "transformationId": "abc123", "action": "enhance" }`
   - Header: `Idempotency-Key: <guid>` (opcional, recomendado)

## Observabilidade
- Scripts:
  - `npm run verify:obs`: Faz uma chamada com `x-request-id` e valida logs.
  - `npm run demo:obs`: Gera algumas chamadas para inspecionar logs/headers.

## Convenções
- Segue Clean Architecture por feature (Vertical Slice) onde aplicável.
- Problem Details em erros de API.
- Idempotência via header `Idempotency-Key`.
- Logs estruturados; sem `console.log` cru em produção.

## Próximos passos
- Migrar recursos úteis (Supabase/autenticação, testes) conforme necessidade.
- Atualizar `middleware` para padrão `proxy` do Next.js 16 (se aplicável).

## Autenticação (Supabase)
- Configure `.env` com:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Registro: `/auth/register` (email/senha/username)
- Login: `/auth/login` (email/senha)
- As páginas usam React Hook Form + Zod para validação.