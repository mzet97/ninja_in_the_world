import { trace, context, SpanStatusCode, SpanKind } from '@opentelemetry/api';
import type { Span } from '@opentelemetry/api';
import { SemanticAttributes } from '@opentelemetry/semantic-conventions';
import { randomUUID } from 'crypto';
import type { Request, Response } from 'express';

export interface HttpInstrumentationConfig {
  serviceName?: string;
  captureHeaders?: string[];
  captureRequestBody?: boolean;
  captureResponseBody?: boolean;
  maxBodySize?: number;
}

export class HttpInstrumentation {
  private config: Required<HttpInstrumentationConfig>;

  constructor(config: HttpInstrumentationConfig = {}) {
    this.config = {
      serviceName: config.serviceName || 'http-client',
      captureHeaders: config.captureHeaders || ['content-type', 'user-agent', 'authorization'],
      captureRequestBody: config.captureRequestBody || false,
      captureResponseBody: config.captureResponseBody || false,
      maxBodySize: config.maxBodySize || 1024 // 1KB
    };
  }

  /**
   * Instrumenta uma requisição HTTP para tracing distribuído
   */
  instrumentRequest(
    method: string,
    url: string,
    headers: Record<string, string> = {},
    requestData?: any
  ): { span: Span; headers: Record<string, string> } {
    const tracer = trace.getTracer(this.config.serviceName);
    const span = tracer.startSpan(
      `HTTP ${method}`,
      {
        kind: SpanKind.CLIENT,
        attributes: {
          [SemanticAttributes.HTTP_METHOD]: method,
          [SemanticAttributes.HTTP_URL]: url,
          [SemanticAttributes.HTTP_TARGET]: new URL(url).pathname,
          [SemanticAttributes.HTTP_HOST]: new URL(url).host,
          [SemanticAttributes.HTTP_SCHEME]: new URL(url).protocol.replace(':', ''),
          'http.request.id': randomUUID(),
          'http.request.body.size': requestData ? JSON.stringify(requestData).length : 0
        }
      }
    );

    // Capturar headers relevantes
    this.captureHeaders(span, headers, 'request');

    // Capturar body da requisição se configurado
    if (this.config.captureRequestBody && requestData) {
      this.captureBody(span, requestData, 'request');
    }

    // Adicionar headers de propagação W3C Trace Context
    const traceparent = `00-${span.spanContext().traceId}-${span.spanContext().spanId}-01`;
    const propagatedHeaders = {
      ...headers,
      'traceparent': traceparent,
      'X-Request-Id': randomUUID()
    };

    return { span, headers: propagatedHeaders };
  }

  /**
   * Instrumenta uma resposta HTTP
   */
  instrumentResponse(
    span: Span,
    statusCode: number,
    headers: Record<string, string> = {},
    responseData?: any
  ): void {
    span.setAttributes({
      [SemanticAttributes.HTTP_STATUS_CODE]: statusCode,
      'http.response.body.size': responseData ? JSON.stringify(responseData).length : 0
    });

    // Capturar headers de resposta
    this.captureHeaders(span, headers, 'response');

    // Capturar body da resposta se configurado
    if (this.config.captureResponseBody && responseData) {
      this.captureBody(span, responseData, 'response');
    }

    // Definir status do span
    if (statusCode >= 400) {
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: `HTTP ${statusCode}`
      });
    } else {
      span.setStatus({ code: SpanStatusCode.OK });
    }

    span.end();
  }

  /**
   * Instrumenta erro de requisição
   */
  instrumentError(span: Span, error: Error): void {
    span.recordException(error);
    span.setStatus({
      code: SpanStatusCode.ERROR,
      message: error.message
    });
    span.end();
  }

  /**
   * Captura headers relevantes no span
   */
  private captureHeaders(
    span: Span,
    headers: Record<string, string>,
    type: 'request' | 'response'
  ): void {
    this.config.captureHeaders.forEach(headerName => {
      const value = headers[headerName] || headers[headerName.toLowerCase()];
      if (value) {
        span.setAttribute(
          `http.${type}.headers.${headerName.toLowerCase()}`,
          headerName.toLowerCase().includes('authorization') ? '[REDACTED]' : value
        );
      }
    });
  }

  /**
   * Captura body no span (com limitação de tamanho)
   */
  private captureBody(span: Span, data: any, type: 'request' | 'response'): void {
    try {
      const bodyStr = typeof data === 'string' ? data : JSON.stringify(data);
      if (bodyStr.length <= this.config.maxBodySize) {
        span.setAttribute(`http.${type}.body`, bodyStr);
      } else {
        span.setAttribute(`http.${type}.body`, bodyStr.substring(0, this.config.maxBodySize) + '...[TRUNCATED]');
      }
    } catch (error) {
      span.setAttribute(`http.${type}.body.error`, 'Failed to capture body');
    }
  }

  /**
   * Cria um fetch instrumentado com tracing automático
   */
  createInstrumentedFetch() {
    const originalFetch = globalThis.fetch;
    
    return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const method = init?.method || 'GET';
      const headers = init?.headers ? new Headers(init.headers) : new Headers();
      
      // Instrumentar requisição
      const { span, headers: propagatedHeaders } = this.instrumentRequest(
        method,
        url,
        Object.fromEntries(headers.entries()),
        init?.body
      );

      // Criar nova requisição com headers propagados
      const instrumentedInit = {
        ...init,
        headers: new Headers({
          ...Object.fromEntries(headers.entries()),
          ...propagatedHeaders
        })
      };

      try {
        const response = await originalFetch(input, instrumentedInit);
        
        // Instrumentar resposta
        this.instrumentResponse(
          span,
          response.status,
          Object.fromEntries(response.headers.entries())
        );

        return response;
      } catch (error) {
        // Instrumentar erro
        this.instrumentError(span, error as Error);
        throw error;
      }
    };
  }
}

/**
 * Helper para instrumentar requisições HTTP com async/await
 */
export async function withHttpInstrumentation<T>(
  operation: () => Promise<T>,
  config: {
    method: string;
    url: string;
    headers?: Record<string, string>;
    requestData?: any;
    serviceName?: string;
  }
): Promise<T> {
  const instrumentation = new HttpInstrumentation({
    serviceName: config.serviceName
  });

  const { span } = instrumentation.instrumentRequest(
    config.method,
    config.url,
    config.headers,
    config.requestData
  );

  try {
    const result = await context.with(trace.setSpan(context.active(), span), operation);
    
    // Se o resultado tiver informações de resposta, instrumentar
    if (result && typeof result === 'object' && 'statusCode' in result) {
      instrumentation.instrumentResponse(
        span,
        (result as any).statusCode,
        (result as any).headers,
        (result as any).data
      );
    } else {
      span.setStatus({ code: SpanStatusCode.OK });
      span.end();
    }

    return result;
  } catch (error) {
    instrumentation.instrumentError(span, error as Error);
    throw error;
  }
}