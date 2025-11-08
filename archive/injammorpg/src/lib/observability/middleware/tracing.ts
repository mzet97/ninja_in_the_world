import { trace, context, SpanStatusCode, SpanKind } from '@opentelemetry/api';
import { SemanticAttributes } from '@opentelemetry/semantic-conventions';
import { randomUUID } from 'crypto';
import type { Request, Response, NextFunction } from 'express';

export interface TracingContext {
  traceId: string;
  spanId: string;
  requestId: string;
}

export function extractTracingContext(req: Request): TracingContext | null {
  const traceparent = req.headers.traceparent as string;
  const tracestate = req.headers.tracestate as string;
  const requestId = req.headers['x-request-id'] as string || randomUUID();

  if (traceparent) {
    const parts = traceparent.split('-');
    if (parts.length >= 4) {
      return {
        traceId: parts[1],
        spanId: parts[2],
        requestId
      };
    }
  }

  return {
    traceId: randomUUID().replace(/-/g, ''),
    spanId: randomUUID().replace(/-/g, '').substring(0, 16),
    requestId
  };
}

export function createTracingMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    const tracingContext = extractTracingContext(req);
    const tracer = trace.getTracer('http-server');

    const span = tracer.startSpan(
      `${req.method} ${req.path}`,
      {
        kind: SpanKind.SERVER,
        attributes: {
          [SemanticAttributes.HTTP_METHOD]: req.method,
          [SemanticAttributes.HTTP_TARGET]: req.originalUrl,
          [SemanticAttributes.HTTP_SCHEME]: req.protocol,
          [SemanticAttributes.HTTP_HOST]: req.get('host'),
          [SemanticAttributes.HTTP_USER_AGENT]: req.get('user-agent') || '',
          [SemanticAttributes.HTTP_REQUEST_CONTENT_LENGTH]: req.get('content-length'),
          'http.request.id': tracingContext.requestId,
          'http.request.body.size': req.get('content-length') || 0,
        }
      }
    );

    // Adicionar X-Request-Id ao response
    res.setHeader('X-Request-Id', tracingContext.requestId);

    // Propagar contexto para spans filhos
    const ctx = trace.setSpan(context.active(), span);

    // Adicionar traceparent header ao response
    const traceparent = `00-${tracingContext.traceId}-${span.spanContext().spanId}-01`;
    res.setHeader('traceparent', traceparent);

    // Instrumentar response
    const originalSend = res.send;
    res.send = function(body) {
      span.setAttributes({
        [SemanticAttributes.HTTP_STATUS_CODE]: res.statusCode,
        [SemanticAttributes.HTTP_RESPONSE_CONTENT_LENGTH]: res.get('content-length'),
        'http.response.body.size': res.get('content-length') || 0,
      });

      if (res.statusCode >= 400) {
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: `HTTP ${res.statusCode}`
        });
      } else {
        span.setStatus({ code: SpanStatusCode.OK });
      }

      span.end();
      return originalSend.call(this, body);
    };

    // Handle errors
    res.on('error', (error) => {
      span.recordException(error);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: error.message
      });
      span.end();
    });

    // Store tracing context in request for later use
    (req as any).tracingContext = tracingContext;
    (req as any).span = span;

    // Run next middleware within the span context
    context.with(ctx, () => {
      next();
    });
  };
}

export function getTracingContext(req: Request): TracingContext | null {
  return (req as any).tracingContext || null;
}

export function getSpan(req: Request) {
  return (req as any).span || null;
}