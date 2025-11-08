import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { trace, metrics, context, SpanStatusCode, SpanKind, propagation } from '@opentelemetry/api';
import { MeterProvider, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { tracedLogger } from './logger';

// Next.js roda tanto no Node (servidor) quanto no navegador (RSC/cliente).
// Inicializamos propagação W3C sempre e métricas apenas quando disponível.
propagation.setGlobalPropagator(new W3CTraceContextPropagator());

export function initializeTelemetry() {
  // Configura métricas via OTLP apenas no servidor Node
  if (typeof window === 'undefined') {
    const metricReader = new PeriodicExportingMetricReader({
      exporter: new OTLPMetricExporter({
        url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/metrics',
      }),
      exportIntervalMillis: 60000,
    });

    const meterProvider = new MeterProvider({ readers: [metricReader] });
    metrics.setGlobalMeterProvider(meterProvider);
    tracedLogger.info('OpenTelemetry metrics initialized (server)');
  }
}

export function getTracer(name = 'ninja-rpg-mmorg') {
  return trace.getTracer(name);
}

export function getMeter(name = 'ninja-rpg-mmorg') {
  return metrics.getMeter(name);
}

export function createSpan(name: string, attributes?: Record<string, any>) {
  const tracer = getTracer();
  const span = tracer.startSpan(name, {
    kind: SpanKind.INTERNAL,
    attributes: {
      'service.name': 'ninja-rpg-mmorg',
      'service.version': process.env.npm_package_version || '1.0.0',
      ...attributes,
    },
  });
  tracedLogger.info('Span created', { spanName: name, attributes });
  return span;
}

export function recordError(span: any, error: Error) {
  span.recordException(error);
  span.setStatus({ code: SpanStatusCode.ERROR });
  tracedLogger.error('Error recorded in span', error, { spanName: span.name });
}

export function recordRequestMetrics(
  method: string,
  route: string,
  statusCode: number,
  duration: number,
  requestId?: string
) {
  const meter = getMeter();

  const requestCounter = meter.createCounter('http_requests_total', {
    description: 'Total number of HTTP requests',
  });
  requestCounter.add(1, {
    method: method.toLowerCase(),
    route,
    status_code: statusCode.toString(),
    request_id: requestId,
  });

  const durationHistogram = meter.createHistogram('http_request_duration_ms', {
    description: 'HTTP request duration in milliseconds',
    unit: 'ms',
  });
  durationHistogram.record(duration, {
    method: method.toLowerCase(),
    route,
    status_code: statusCode.toString(),
  });

  if (statusCode >= 400) {
    const errorCounter = meter.createCounter('http_request_errors_total', {
      description: 'Total number of HTTP errors',
    });
    errorCounter.add(1, {
      method: method.toLowerCase(),
      route,
      status_code: statusCode.toString(),
      error_type: statusCode >= 500 ? 'server_error' : 'client_error',
    });
  }
}

export { trace, metrics, context, SpanStatusCode, SpanKind };