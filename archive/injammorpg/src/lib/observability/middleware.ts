import { NextRequest, NextResponse } from 'next/server';
import { trace, context, SpanStatusCode, SpanKind } from '@opentelemetry/api';
import { SemanticAttributes } from '@opentelemetry/semantic-conventions';
import { getTracer, getMeter, recordMetric } from './telemetry.ts';
import { generateRequestId, getCurrentTraceId, getCurrentSpanId, addTracingToError, extractTracingInfo, formatDuration } from './utils.ts';
import { tracedLogger } from './logger.ts';

/**
 * Middleware de tracing para Next.js com logging integrado
 */
export function tracingMiddleware(handler: (req: NextRequest) => Promise<NextResponse>) {
  return async (req: NextRequest) => {
    const tracingInfo = extractTracingInfo(req);
    const startTime = Date.now();
    
    tracedLogger.info('HTTP Request started', {
      method: req.method,
      url: req.url,
      path: req.nextUrl.pathname,
      userAgent: req.headers.get('user-agent'),
      ip: req.ip || req.headers.get('x-forwarded-for'),
      ...tracingInfo,
    });
    
    // Criar span para o request
    const span = createInternalSpan('http.request', {
      'http.method': req.method,
      'http.url': req.url,
      'http.target': req.nextUrl.pathname,
      'http.host': req.nextUrl.host,
      'http.scheme': req.nextUrl.protocol.replace(':', ''),
      'http.user_agent': req.headers.get('user-agent') || '',
      'net.peer.ip': req.ip || req.headers.get('x-forwarded-for') || '',
      'http.request_id': tracingInfo.requestId,
    });

    try {
      // Adicionar X-Request-Id ao request para propagação
      const modifiedReq = req.clone();
      modifiedReq.headers.set('x-request-id', tracingInfo.requestId);
      
      // Executar handler
      const response = await handler(modifiedReq);
      
      const duration = formatDuration(startTime);
      
      // Adicionar headers de tracing na resposta
      const modifiedResponse = response.clone();
      modifiedResponse.headers.set('x-request-id', tracingInfo.requestId);
      modifiedResponse.headers.set('traceparent', createTraceparentHeader(
        getCurrentTraceId(),
        getCurrentSpanId()
      ));
      
      // Registrar métricas
      recordRequestMetrics(req.method, req.nextUrl.pathname, response.status, Date.now() - startTime);
      
      // Atualizar span
      span.setStatus({ code: SpanStatusCode.OK });
      span.setAttributes({
        'http.status_code': response.status,
        'http.response_size': response.headers.get('content-length') || 0,
        'duration_ms': Date.now() - startTime,
      });
      
      tracedLogger.http(req.method, req.nextUrl.pathname, response.status, Date.now() - startTime, tracingInfo.requestId);
      
      return modifiedResponse;
    } catch (error) {
      const duration = formatDuration(startTime);
      
      span.setStatus({ code: SpanStatusCode.ERROR });
      span.recordException(error as Error);
      
      // Registrar métricas de erro
      recordRequestMetrics(req.method, req.nextUrl.pathname, 500, Date.now() - startTime);
      
      tracedLogger.error('HTTP Request failed', error as Error, {
        method: req.method,
        url: req.url,
        path: req.nextUrl.pathname,
        duration,
        requestId: tracingInfo.requestId,
      });
      
      throw error;
    } finally {
      span.end();
    }
  };
}

/**
 * Criar span interno para tracing de operações
 */
/**
 * Criar span interno para tracing de operações
 */
export function createInternalSpan(name: string, attributes?: Record<string, any>): any {
  const tracer = getTracer();
  const span = tracer.startSpan(name, {
    kind: SpanKind.INTERNAL,
    attributes: {
      'service.name': 'ninja-rpg-mmorg',
      'service.version': process.env.npm_package_version || '1.0.0',
      ...attributes,
    },
  });
  tracedLogger.info('Internal span created', { spanName: name, attributes });
  return span;
}

/**
 * Executar função dentro de um contexto traced
 */
export async function withTracing<T>(
  spanName: string,
  fn: () => Promise<T>,
  attributes?: Record<string, any>
): Promise<T> {
  const span = createInternalSpan(spanName, attributes);
  const startTime = Date.now();
  
  try {
    tracedLogger.info('Starting traced operation', { spanName, attributes });
    const result = await fn();
    
    const duration = formatDuration(startTime);
    span.setStatus({ code: SpanStatusCode.OK });
    span.setAttribute('duration', duration);
    
    tracedLogger.info('Traced operation completed', { 
      spanName, 
      duration,
      status: 'success'
    });
    
    return result;
  } catch (error) {
    const duration = formatDuration(startTime);
    span.setStatus({ code: SpanStatusCode.ERROR });
    span.recordException(error as Error);
    
    tracedLogger.error('Traced operation failed', error as Error, {
      spanName,
      duration,
      status: 'error'
    });
    
    throw error;
  } finally {
    span.end();
  }
}

/**
 * Executar função com tracing
 */
export async function withSpan<T>(
  name: string,
  fn: () => Promise<T>,
  attributes?: Record<string, any>
): Promise<T> {
  const span = createInternalSpan(name, attributes);
  
  try {
    const result = await context.with(trace.setSpan(context.active(), span), fn);
    span.setStatus({ code: SpanStatusCode.OK });
    return result;
  } catch (error) {
    span.setStatus({
      code: SpanStatusCode.ERROR,
      message: error instanceof Error ? error.message : 'Unknown error',
    });
    
    if (error instanceof Error) {
      span.setAttributes({
        'error.type': error.name,
        'error.message': error.message,
        'error.stack': error.stack,
      });
    }
    
    throw error;
  } finally {
    span.end();
  }
}