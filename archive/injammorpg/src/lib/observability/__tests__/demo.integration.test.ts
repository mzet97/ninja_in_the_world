import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import express, { type Request, type Response, type NextFunction } from 'express';
import request from 'supertest';
import { initializeObservability } from '../config';
import { createTracingMiddleware } from '../middleware/tracing';
import { createProblemDetailsMiddleware, ValidationError } from '../middleware/problem-details';
import { performanceMetrics as httpMetrics } from '../metrics/performance-metrics';
import { DatabaseInstrumentation, withDatabaseInstrumentation } from '../instrumentation/database-instrumentation';
import { HttpInstrumentation } from '../instrumentation/http-instrumentation';
import { recordBusinessMetric, performanceMetrics as coreMetrics } from '../telemetry';

/**
 * Integração end-to-end dos endpoints do demo com OpenTelemetry.
 * Valida: propagação de trace, Problem Details (RFC 9457), métricas de negócio,
 * instrumentação HTTP/DB e coleta de performance.
 */

describe('RPG Observability Demo Integration', () => {
  let app: express.Express;
  let server: any;

  beforeAll(async () => {
    await initializeObservability({
      serviceName: 'ninja-rpg-api-test',
      environment: 'test',
      enableMetrics: true,
      enableLogs: true,
    });

    vi.stubGlobal('fetch', async () => ({
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ ok: true })
    }) as any);

    app = express();
    app.use(express.json());
    app.use(createTracingMiddleware());
    app.use(httpMetrics.createMiddleware());

    const httpInstr = new HttpInstrumentation({ serviceName: 'ninja-rpg-api-test' });
    const instrumentedFetch = httpInstr.createInstrumentedFetch();
    const db = new DatabaseInstrumentation({ serviceName: 'ninja-rpg-api-test-db' });

    app.get('/v1/health', (req: Request, res: Response) => {
      const traceparent = (req as any).tracingContext
        ? `00-${(req as any).tracingContext.traceId}-${(req as any).tracingContext.spanId}-01`
        : undefined;
      if (traceparent) res.setHeader('traceparent', traceparent);
      res.json({ ok: true, traceId: (req as any).tracingContext?.traceId });
    });

    app.post('/v1/missions/start', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { missionId, userId } = req.body || {};
        if (!missionId || !userId) throw new ValidationError('missionId and userId are required');

        const missionQuery = { sql: 'SELECT * FROM missoes WHERE id = ?', params: [missionId], database: 'ninja', table: 'missoes', operation: 'SELECT' };
        const mission = await withDatabaseInstrumentation(async () => {
          await new Promise(r => setTimeout(r, 5));
          return { id: missionId };
        }, missionQuery, { serviceName: 'ninja-rpg-api-test-db' });

        const progressQuery = { sql: 'INSERT INTO progresso_missoes (...) VALUES (...)', params: [userId, missionId], database: 'ninja', table: 'progresso_missoes', operation: 'INSERT' };
        const progress = await withDatabaseInstrumentation(async () => {
          await new Promise(r => setTimeout(r, 5));
          return { id: 'progress-123' };
        }, progressQuery, { serviceName: 'ninja-rpg-api-test-db' });

        recordBusinessMetric('missions_started', 1, { mission_id: String(missionId) });
        coreMetrics.missionStartedCounter.add(1, { mission_id: String(missionId) });

        const notifyResp = await instrumentedFetch('http://localhost/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' } as any,
          body: JSON.stringify({ type: 'mission_started', userId, missionId, progressId: (progress as any).id }),
        } as any);
        const notifyData = await (notifyResp as any).json();

        res.status(201).json({ success: true, data: { mission, progress, notification: notifyData } });
      } catch (err) { next(err as Error); }
    });

    app.post('/v1/tournaments/join', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { tournamentId, userId } = req.body || {};
        if (!tournamentId || !userId) throw new ValidationError('tournamentId and userId are required');
        recordBusinessMetric('tournaments_joined', 1, { tournament_id: String(tournamentId) });
        coreMetrics.tournamentJoinedCounter.add(1, { tournament_id: String(tournamentId) });
        res.status(201).json({ success: true });
      } catch (err) { next(err as Error); }
    });

    app.post('/v1/transformations/activate', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { transformationId, userId, action } = req.body || {};
        if (!transformationId || !userId || !action) throw new ValidationError('transformationId, userId and action are required');
        recordBusinessMetric('transformations_activated', 1, { transformation_id: String(transformationId), action });
        coreMetrics.transformationActivatedCounter.add(1, { transformation_id: String(transformationId), action });
        res.status(200).json({ success: true });
      } catch (err) { next(err as Error); }
    });

    app.use(createProblemDetailsMiddleware({ includeExceptionDetails: true }));

    server = app.listen();
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    vi.unstubAllGlobals();
  });

  it('propaga traceparent e X-Request-Id em /v1/health', async () => {
    const res = await request(app)
      .get('/v1/health')
      .set('traceparent', '00-0af7651916cd43dd8448eb211c80319c-b9c7c989f97918e1-01');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.headers['traceparent']).toMatch(/^00-[a-f0-9]{32}-[a-f0-9]{16}-01$/);
    expect(res.body.ok).toBe(true);
    expect(res.body.traceId).toBeDefined();
  });

  it('retorna Problem Details para payload inválido em missions/start', async () => {
    const res = await request(app).post('/v1/missions/start').send({});
    expect(res.status).toBe(400);
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.headers['traceparent']).toMatch(/^00-[a-f0-9]{32}-[a-f0-9]{16}-01$/);
    expect(res.body.title).toBe('Bad Request');
    expect(res.body.type).toContain('rfc7231');
    expect(res.body.detail).toContain('required');
    expect(res.body.requestId).toBeDefined();
    expect(res.body.traceId).toBeDefined();
    expect(res.body.spanId).toBeDefined();
  });

  it('registra métricas e counters de negócio em missions/start válido', async () => {
    const addMissionSpy = vi.spyOn(coreMetrics.missionStartedCounter, 'add');
    const res = await request(app).post('/v1/missions/start').send({ missionId: 'm1', userId: 'u1' });
    expect(res.status).toBe(201);
    expect(addMissionSpy).toHaveBeenCalledWith(1, { mission_id: 'm1' });
  });

  it('tracing distribuído: fetch instrumentado propaga traceparent', async () => {
    const httpInstr = new HttpInstrumentation({ serviceName: 'ninja-rpg-api-test' });
    const { span, headers } = httpInstr.instrumentRequest('POST', 'http://localhost/notify', { 'content-type': 'application/json' }, { a: 1 });
    expect(headers['traceparent']).toMatch(/^00-[a-f0-9]{32}-[a-f0-9]{16}-01$/);
    httpInstr.instrumentResponse(span, 200, { 'content-type': 'application/json' }, { ok: true });
  });

  it('instrumentação de DB: sanitiza queries e atributos', async () => {
    const instrumentation = new DatabaseInstrumentation({ serviceName: 'ninja-rpg-api-test-db', sanitizeQueries: true });
    const { span, sanitizedQuery } = instrumentation.instrumentQuery({
      sql: "SELECT * FROM users WHERE password = 'secret' AND email = 'user@example.com'",
      params: ['secret', 'user@example.com'],
      database: 'ninja',
      table: 'users',
      operation: 'SELECT'
    });
    expect(sanitizedQuery.sql).toContain('?');
    expect((span as any).attributes['db.param.0']).toBe('[REDACTED]');
    expect((span as any).attributes['db.param.1']).toBe('user@example.com');
    span.end();
  });

  it('métricas de performance via middleware capturam duração e contadores', async () => {
    const recordSpy = vi.spyOn(httpMetrics, 'recordRequest');
    const res = await request(app).get('/v1/health');
    expect(res.status).toBe(200);
    expect(recordSpy).toHaveBeenCalled();
  });
});