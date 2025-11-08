import { NextRequest, NextResponse } from 'next/server';
import { getTracer } from './lib/observability/edge-telemetry';
import { generateRequestId, createTraceparentHeader } from './lib/observability/utils';
import { tracedLoggerEdge as tracedLogger } from './lib/observability/edge-logger';

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

export async function middleware(req: NextRequest) {
  const tracer = getTracer('edge-middleware');
  const start = Date.now();
  const span = tracer.startSpan('edge.middleware', {
    attributes: {
      'http.method': req.method,
      'http.url': req.url,
      'http.target': req.nextUrl.pathname,
    },
  });

  try {
    const requestId = req.headers.get('x-request-id') ?? generateRequestId();
    const traceparent = req.headers.get('traceparent');
    const response = NextResponse.next();

    response.headers.set('X-Request-Id', requestId);
    if (traceparent) {
      response.headers.set('traceparent', traceparent);
    } else {
      response.headers.set('traceparent', createTraceparentHeader(span.spanContext().traceId, span.spanContext().spanId));
    }

    tracedLogger.http({
      method: req.method,
      path: req.nextUrl.pathname,
      status: 200,
      durationMs: Date.now() - start,
      requestId,
    });
    span.end();
    return response;
  } catch (err) {
    span.recordException(err as Error);
    span.end();
    return NextResponse.next();
  }
}