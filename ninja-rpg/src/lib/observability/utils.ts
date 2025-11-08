import { context, trace } from '@opentelemetry/api';
import type { Span } from '@opentelemetry/api';

export function generateRequestId(): string {
  const webUUID = (globalThis as any)?.crypto?.randomUUID?.();
  return webUUID || `req_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
}

export function getCurrentTraceId(): string {
  const span = trace.getSpan(context.active());
  return span?.spanContext().traceId || 'no-trace-id';
}

export function getCurrentSpanId(): string {
  const span = trace.getSpan(context.active());
  return span?.spanContext().spanId || 'no-span-id';
}

export function createTraceparentHeader(traceId: string, spanId: string, flags: string = '01'): string {
  return `00-${traceId}-${spanId}-${flags}`;
}

export function parseTraceparentHeader(traceparent: string): {
  version: string;
  traceId: string;
  spanId: string;
  flags: string;
} | null {
  const parts = traceparent.split('-');
  if (parts.length !== 4) return null;
  const [version, traceId, spanId, flags] = parts;
  return { version, traceId, spanId, flags };
}

export function addTracingToError(error: any): any {
  return {
    ...error,
    traceId: getCurrentTraceId(),
    spanId: getCurrentSpanId(),
    requestId: generateRequestId(),
  };
}

export function extractTracingInfo(req: Request | { headers: Headers }): {
  traceId: string;
  spanId: string;
  requestId: string;
  traceparent?: string;
} {
  const headers = (req as any).headers as Headers;
  const requestId = headers.get('x-request-id') || generateRequestId();
  const traceparent = headers.get('traceparent') ?? undefined;

  let traceId = 'no-trace-id';
  let spanId = 'no-span-id';

  if (traceparent) {
    const parsed = parseTraceparentHeader(traceparent);
    if (parsed) {
      traceId = parsed.traceId;
      spanId = parsed.spanId;
    }
  }

  return {
    traceId,
    spanId,
    requestId,
    traceparent,
  };
}

export function formatDuration(startTime: number): string {
  const duration = Date.now() - startTime;
  return `${duration}ms`;
}

export function createStructuredLog(
  level: string,
  message: string,
  data?: any,
  span?: Span
): any {
  const log = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    message,
    service: 'ninja-rpg-mmorg',
    version: process.env.npm_package_version || '0.1.0',
    environment: process.env.NODE_ENV || 'development',
    traceId: span?.spanContext().traceId || getCurrentTraceId(),
    spanId: span?.spanContext().spanId || getCurrentSpanId(),
    ...data,
  };

  return log;
}