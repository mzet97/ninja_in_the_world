import { randomUUID } from 'crypto';
import { context, trace } from '@opentelemetry/api';
import type { Span } from '@opentelemetry/api';

/**
 * Gerar ID de request único
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${randomUUID().substring(0, 8)}`;
}

/**
 * Obter trace ID atual do contexto
 */
export function getCurrentTraceId(): string {
  const span = trace.getSpan(context.active());
  return span?.spanContext().traceId || 'no-trace-id';
}

/**
 * Obter span ID atual do contexto
 */
export function getCurrentSpanId(): string {
  const span = trace.getSpan(context.active());
  return span?.spanContext().spanId || 'no-span-id';
}

/**
 * Criar traceparent header para propagação W3C
 */
export function createTraceparentHeader(traceId: string, spanId: string, flags: string = '01'): string {
  return `00-${traceId}-${spanId}-${flags}`;
}

/**
 * Parse traceparent header
 */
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

/**
 * Adicionar atributos de tracing a um erro (para Problem Details)
 */
export function addTracingToError(error: any): any {
  return {
    ...error,
    traceId: getCurrentTraceId(),
    spanId: getCurrentSpanId(),
    requestId: generateRequestId(), // Gerar novo para cada erro
  };
}

/**
 * Helper para extrair informações de tracing de um request
 */
export function extractTracingInfo(req: Request): {
  traceId: string;
  spanId: string;
  requestId: string;
  traceparent?: string;
} {
  const requestId = req.headers.get('x-request-id') || generateRequestId();
  const traceparent = req.headers.get('traceparent');
  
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

/**
 * Formatar duração para logs (ms)
 */
export function formatDuration(startTime: number): string {
  const duration = Date.now() - startTime;
  return `${duration}ms`;
}

/**
 * Criar objeto de log estruturado com informações de tracing
 */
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
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    traceId: span?.spanContext().traceId || getCurrentTraceId(),
    spanId: span?.spanContext().spanId || getCurrentSpanId(),
    ...data,
  };

  return log;
}