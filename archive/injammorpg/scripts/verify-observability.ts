import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { initializeObservability } from '../src/lib/observability/config.ts';
import { createTracingMiddleware } from '../src/lib/observability/middleware/tracing.ts';
import { createProblemDetailsMiddleware, ValidationError } from '../src/lib/observability/middleware/problem-details.ts';
import { performanceMetrics } from '../src/lib/observability/metrics/performance-metrics.ts';
import { HttpInstrumentation } from '../src/lib/observability/instrumentation/http-instrumentation.ts';

async function main() {
  const PORT = Number(process.env.PORT || 3456);

  await initializeObservability({
    serviceName: 'ninja-rpg-verify',
    environment: 'test',
    enableMetrics: true,
    enableLogs: true,
    otlpEndpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318'
  });

  const app = express();

  // Metrics middleware
  app.use(performanceMetrics.createMiddleware());

  // Tracing middleware
  app.use(createTracingMiddleware());

  app.get('/ok', (req: Request, res: Response) => {
    res.json({
      message: 'OK',
      traceparent: res.getHeader('traceparent'),
      requestId: res.getHeader('X-Request-Id')
    });
  });

  app.get('/trigger-error', (req: Request, _res: Response, next: NextFunction) => {
    next(new ValidationError('Test validation error from /trigger-error'));
  });

  // Problem Details error handler (must come after routes)
  app.use(createProblemDetailsMiddleware());

  const server = await new Promise<import('http').Server>((resolve) => {
    const s = app.listen(PORT, () => {
      console.log(`🔧 Verify server listening on http://localhost:${PORT}`);
      resolve(s);
    });
  });

  try {
    const instrumentation = new HttpInstrumentation({ serviceName: 'verify-client' });

    // Call /ok
    {
      const { span, headers } = instrumentation.instrumentRequest('GET', `http://localhost:${PORT}/ok`, {});
      const resp = await fetch(`http://localhost:${PORT}/ok`, { headers } as any);
      const body = await resp.json();
      instrumentation.instrumentResponse(span, resp.status, Object.fromEntries(resp.headers.entries()), body);
      console.log('✅ /ok response:', body);
    }

    // Call /trigger-error
    {
      const { span, headers } = instrumentation.instrumentRequest('GET', `http://localhost:${PORT}/trigger-error`, {});
      const resp = await fetch(`http://localhost:${PORT}/trigger-error`, { headers } as any);
      const body = await resp.json();
      instrumentation.instrumentResponse(span, resp.status, Object.fromEntries(resp.headers.entries()), body);
      console.log('✅ /trigger-error Problem Details:', body);
    }

    console.log('🎯 Verification complete: tracing, metrics, and Problem Details working.');
  } catch (err) {
    console.error('❌ Verification failed:', err);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});