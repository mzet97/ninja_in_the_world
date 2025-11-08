import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { initializeObservability } from '../src/lib/observability/config.ts';
import { createTracingMiddleware } from '../src/lib/observability/middleware/tracing.ts';
import { createProblemDetailsMiddleware, ValidationError } from '../src/lib/observability/middleware/problem-details.ts';
import { performanceMetrics as httpMetrics } from '../src/lib/observability/metrics/performance-metrics.ts';
import { DatabaseInstrumentation, withDatabaseInstrumentation } from '../src/lib/observability/instrumentation/database-instrumentation.ts';
import { HttpInstrumentation } from '../src/lib/observability/instrumentation/http-instrumentation.ts';
import { recordBusinessMetric, performanceMetrics as coreMetrics } from '../src/lib/observability/telemetry.ts';
import { MonitoringDashboard, SLOAlerts } from '../src/lib/observability/dashboard/monitoring-dashboard.ts';

// Configurações
const PORT = Number(process.env.PORT || 3001);
const SERVICE_NAME = 'ninja-rpg-api';

async function main() {
  await initializeObservability({
    serviceName: SERVICE_NAME,
    environment: process.env.NODE_ENV || 'development',
    enableMetrics: true,
    enableLogs: true,
  });

  const app = express();
  app.use(express.json());

  // Tracing e métricas de performance
  app.use(createTracingMiddleware());
  app.use(httpMetrics.createMiddleware());

  // Instrumentação de HTTP client para chamadas entre serviços
  const httpInstr = new HttpInstrumentation({ serviceName: SERVICE_NAME });
  const instrumentedFetch = httpInstr.createInstrumentedFetch();

  // Instrumentação de banco de dados (simulada)
  const db = new DatabaseInstrumentation({ serviceName: `${SERVICE_NAME}-db` });

  // Endpoint de health com contexto de tracing
  app.get('/v1/health', (req: Request, res: Response) => {
    const traceparent = (req as any).tracingContext
      ? `00-${(req as any).tracingContext.traceId}-${(req as any).tracingContext.spanId}-01`
      : undefined;

    if (traceparent) {
      res.setHeader('traceparent', traceparent);
    }

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      traceId: (req as any).tracingContext?.traceId,
    });
  });

  // Missões: iniciar missão
  app.post('/v1/missions/start', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { missionId, userId } = req.body || {};
      if (!missionId || !userId) {
        throw new ValidationError('missionId and userId are required');
      }

      // Query: buscar missão
      const missionQuery = { sql: 'SELECT * FROM missoes WHERE id = ?', params: [missionId], database: 'ninja', table: 'missoes', operation: 'SELECT' };
      const mission = await withDatabaseInstrumentation(async () => {
        // Simulação de resultado do banco
        await new Promise(r => setTimeout(r, 50));
        return { id: missionId, nome: 'Missão de Treino', nivel_minimo: 1 };
      }, missionQuery, { serviceName: `${SERVICE_NAME}-db` });

      // Query: criar progresso de missão
      const progressQuery = { sql: 'INSERT INTO progresso_missoes (...) VALUES (...)', params: [userId, missionId], database: 'ninja', table: 'progresso_missoes', operation: 'INSERT' };
      const progress = await withDatabaseInstrumentation(async () => {
        await new Promise(r => setTimeout(r, 30));
        return { id: 'progress-123', jogador_id: userId, missao_id: missionId, status: 'em_progresso', data_inicio: new Date().toISOString() };
      }, progressQuery, { serviceName: `${SERVICE_NAME}-db` });

      // Métrica de negócio: missão iniciada
      recordBusinessMetric('missions_started', 1, { mission_id: String(missionId) });
      coreMetrics.missionStartedCounter.add(1, { mission_id: String(missionId) });

      // Chamada entre serviços (notificações) com tracing propagado
      const notifyResp = await instrumentedFetch(`http://localhost:${PORT}/v1/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' } as any,
        body: JSON.stringify({
          type: 'mission_started',
          userId,
          missionId,
          progressId: (progress as any).id,
        }),
      });
      const notifyData = await notifyResp.json();

      res.status(201).json({
        success: true,
        data: {
          mission,
          progress,
          notification: notifyData,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Torneios: entrar
  app.post('/v1/tournaments/join', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tournamentId, userId } = req.body || {};
      if (!tournamentId || !userId) {
        throw new ValidationError('tournamentId and userId are required');
      }

      const tournamentQuery = { sql: 'SELECT * FROM torneios WHERE id = ?', params: [tournamentId], database: 'ninja', table: 'torneios', operation: 'SELECT' };
      const tournament = await withDatabaseInstrumentation(async () => {
        await new Promise(r => setTimeout(r, 40));
        return { id: tournamentId, nome: 'Copa Ninja', status: 'aberto', nivel_minimo: 1 };
      }, tournamentQuery, { serviceName: `${SERVICE_NAME}-db` });

      const participantQuery = { sql: 'INSERT INTO participantes_torneio (...) VALUES (...)', params: [tournamentId, userId], database: 'ninja', table: 'participantes_torneio', operation: 'INSERT' };
      const participant = await withDatabaseInstrumentation(async () => {
        await new Promise(r => setTimeout(r, 25));
        return { id: 'participant-456', torneio_id: tournamentId, jogador_id: userId, data_inscricao: new Date().toISOString() };
      }, participantQuery, { serviceName: `${SERVICE_NAME}-db` });

      recordBusinessMetric('tournaments_joined', 1, { tournament_id: String(tournamentId) });
      coreMetrics.tournamentJoinedCounter.add(1, { tournament_id: String(tournamentId) });

      res.status(201).json({ success: true, data: { tournament, participant } });
    } catch (err) {
      next(err);
    }
  });

  // Transformações: ativar/desativar
  app.post('/v1/transformations/activate', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { transformationId, userId, action } = req.body || {};
      if (!transformationId || !userId || !action) {
        throw new ValidationError('transformationId, userId and action are required');
      }

      const transformQuery = { sql: 'SELECT * FROM transformacoes WHERE id = ?', params: [transformationId], database: 'ninja', table: 'transformacoes', operation: 'SELECT' };
      const transformation = await withDatabaseInstrumentation(async () => {
        await new Promise(r => setTimeout(r, 35));
        return { id: transformationId, nome: 'Modo Sennin', nivel_minimo: 10 };
      }, transformQuery, { serviceName: `${SERVICE_NAME}-db` });

      recordBusinessMetric('transformations_activated', 1, { transformation_id: String(transformationId), action });
      coreMetrics.transformationActivatedCounter.add(1, { transformation_id: String(transformationId), action });

      res.status(200).json({ success: true, data: { transformation, action, userId, timestamp: new Date().toISOString() } });
    } catch (err) {
      next(err);
    }
  });

  // Serviço de notificação (simulado)
  app.post('/v1/notify', async (req: Request, res: Response) => {
    res.json({ ok: true, received: req.body, processedAt: new Date().toISOString() });
  });

  // Problem Details como middleware de erro
  app.use(createProblemDetailsMiddleware({ includeExceptionDetails: process.env.NODE_ENV !== 'production' }));

  // Iniciar Dashboard Prometheus
  const dashboard = new MonitoringDashboard({ port: 9090, endpoint: '/metrics', collectInterval: 10000 });
  await dashboard.start();

  const slo = new SLOAlerts();
  slo.configureDefaultHTTPAlerts(SERVICE_NAME);
  slo.configureDatabaseAlerts(SERVICE_NAME);
  console.log('🔔 SLO Alert Rules (Prometheus):\n', slo.generatePrometheusAlertRules());

  const server = app.listen(PORT, () => {
    console.log(`🚀 RPG Observability Demo running at http://localhost:${PORT}`);
    console.log(`📊 Metrics available at http://localhost:9090/metrics`);
    console.log('🔍 Try endpoints:');
    console.log(`   GET  http://localhost:${PORT}/v1/health`);
    console.log(`   POST http://localhost:${PORT}/v1/missions/start { missionId, userId }`);
    console.log(`   POST http://localhost:${PORT}/v1/tournaments/join { tournamentId, userId }`);
    console.log(`   POST http://localhost:${PORT}/v1/transformations/activate { transformationId, userId, action }`);
  });

  // Graceful shutdown
  const shutdown = async () => {
    console.log('🛑 Shutting down demo...');
    server.close(() => console.log('HTTP server closed'));
    await dashboard.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch(err => {
  console.error('Failed to start observability demo', err);
  process.exit(1);
});