import { NextResponse } from 'next/server';
import { getTracer } from '@/lib/observability/telemetry';
import { tracedLogger } from '@/lib/observability/logger';

export async function GET() {
  const tracer = getTracer('api');
  const span = tracer.startSpan('health.check');
  const start = Date.now();
  try {
    const res = NextResponse.json({ ok: true });
    tracedLogger.http('GET', '/v1/health', 200, Date.now() - start);
    return res;
  } catch (err) {
    span.recordException(err as Error);
    return NextResponse.json({ ok: false }, { status: 500 });
  } finally {
    span.end();
  }
}