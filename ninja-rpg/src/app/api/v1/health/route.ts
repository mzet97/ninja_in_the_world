import { NextResponse } from 'next/server';
import { getTracer } from '@/lib/observability/telemetry';
import { generateRequestId, createTraceparentHeader } from '@/lib/observability/utils';
import { tracedLogger } from '@/lib/observability/logger';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const tracer = getTracer('api-health');
  const start = Date.now();
  const span = tracer.startSpan('api.health', {
    attributes: {
      'http.method': 'GET',
      'http.target': '/api/v1/health',
    },
  });

  try {
    const requestId = req.headers.get('x-request-id') ?? generateRequestId();
    const traceId = span.spanContext().traceId;
    const spanId = span.spanContext().spanId;
    const traceparent = req.headers.get('traceparent') ?? createTraceparentHeader(traceId, spanId);

    const body = {
      ok: true,
      service: 'ninja-world-mmorpg',
      ts: Date.now(),
      traceId,
      spanId,
      requestId,
    };

    tracedLogger.http('GET', '/api/v1/health', 200, Date.now() - start, requestId);
    span.end();
    return NextResponse.json(body, {
      status: 200,
      headers: {
        'X-Request-Id': requestId,
        traceparent,
      },
    });
  } catch (err) {
    span.recordException(err as Error);
    span.end();
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}