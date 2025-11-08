import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { trace, metrics, context, SpanStatusCode, SpanKind, DiagConsoleLogger, DiagLogLevel, diag, propagation } from '@opentelemetry/api';
import { MeterProvider, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { BatchSpanProcessor, ConsoleSpanExporter, NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import { WinstonInstrumentation } from '@opentelemetry/instrumentation-winston';
import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { tracedLogger } from './logger.ts';

// Configurar logger de diagnóstico para debugging
if (process.env.NODE_ENV === 'development') {
  diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
}

// Configurar propagação W3C Trace Context
propagation.setGlobalPropagator(new W3CTraceContextPropagator());

// Criar recurso com informações da aplicação (compatível com ESM)
const resource = resourceFromAttributes({
  [SemanticResourceAttributes.SERVICE_NAME]: 'ninja-rpg-mmorg',
  [SemanticResourceAttributes.SERVICE_VERSION]: process.env.npm_package_version || '1.0.0',
  [SemanticResourceAttributes.SERVICE_NAMESPACE]: 'ninja-rpg',
  [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV || 'development',
  [SemanticResourceAttributes.SERVICE_INSTANCE_ID]: process.env.HOSTNAME || 'localhost',
});

// Configurar exportador de traces
const traceExporter = new OTLPTraceExporter({
  url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/traces',
  headers: {},
});

// Configurar exportador de métricas
const metricExporter = new OTLPMetricExporter({
  url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/metrics',
  headers: {},
});

// Configurar provedor de métricas
const meterProvider = new MeterProvider({
  resource,
  readers: [
    new PeriodicExportingMetricReader({
      exporter: metricExporter,
      exportIntervalMillis: 60000, // Exportar a cada 60 segundos
    }),
  ],
});

// Configurar SDK do OpenTelemetry
let sdk: NodeSDK | null = null;

export function initializeTelemetry() {
  if (sdk) return; // Já inicializado

  tracedLogger.info('Initializing OpenTelemetry');

  // Configurar trace provider
  const traceProvider = new NodeTracerProvider({
    resource,
  });

  // Adicionar exportadores de trace
  const otlpTraceExporter = new OTLPTraceExporter({
    url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/traces',
    headers: process.env.OTEL_EXPORTER_OTLP_HEADERS ? 
      Object.fromEntries(process.env.OTEL_EXPORTER_OTLP_HEADERS.split(',').map(h => h.split('='))) : {},
  });

  traceProvider.addSpanProcessor(new BatchSpanProcessor(otlpTraceExporter));
  
  // Adicionar console exporter em desenvolvimento
  if (process.env.NODE_ENV === 'development') {
    traceProvider.addSpanProcessor(new BatchSpanProcessor(new ConsoleSpanExporter()));
    tracedLogger.info('Console span exporter enabled for development');
  }

  traceProvider.register();

  // Configurar metric provider
  const metricReader = new PeriodicExportingMetricReader({
    exporter: new OTLPMetricExporter({
      url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/metrics',
      headers: process.env.OTEL_EXPORTER_OTLP_HEADERS ? 
        Object.fromEntries(process.env.OTEL_EXPORTER_OTLP_HEADERS.split(',').map(h => h.split('='))) : {},
    }),
    exportIntervalMillis: 60000, // Exportar a cada 60 segundos
  });

  const meterProvider = new MeterProvider({
    resource,
    readers: [metricReader],
  });

  metrics.setGlobalMeterProvider(meterProvider);

  // Inicializar SDK com instrumentações automáticas
  sdk = new NodeSDK({
    resource,
    instrumentations: [
      getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-fs': { enabled: false }, // Desabilitar fs instrumentation
        '@opentelemetry/instrumentation-net': { enabled: true },
        '@opentelemetry/instrumentation-http': { enabled: true },
        '@opentelemetry/instrumentation-https': { enabled: true },
        '@opentelemetry/instrumentation-winston': { enabled: true },
      }),
      new WinstonInstrumentation(),
    ],
  });

  sdk.start();
  tracedLogger.info('OpenTelemetry initialized successfully');
}

// Gerar ID de request único
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}



// Encerrar OpenTelemetry gracefulmente
export async function shutdownTelemetry(): Promise<void> {
  try {
    await sdk.shutdown();
    console.log('🛑 OpenTelemetry shutdown successfully');
  } catch (error) {
    console.error('❌ Error during OpenTelemetry shutdown:', error);
  }
}

// Funções auxiliares para tracing
export function getTracer(name = 'ninja-rpg-mmorg') {
  return trace.getTracer(name);
}

export function getMeter(name = 'ninja-rpg-mmorg') {
  return metrics.getMeter(name);
}

// Criar span com informações de tracing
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

// Registrar erro no span
export function recordError(span: any, error: Error) {
  span.recordException(error);
  span.setStatus({ code: SpanStatusCode.ERROR });
  tracedLogger.error('Error recorded in span', error, {
    spanName: span.name,
  });
}

// Métricas de performance
export const performanceMetrics = {
  // Contadores
  requestCounter: getMeter('ninja-rpg-mmorg').createCounter('http_requests_total', {
    description: 'Total number of HTTP requests',
  }),
  
  errorCounter: getMeter('ninja-rpg-mmorg').createCounter('http_errors_total', {
    description: 'Total number of HTTP errors',
  }),

  // Histogramas de latência
  requestDuration: getMeter('ninja-rpg-mmorg').createHistogram('http_request_duration_seconds', {
    description: 'HTTP request duration in seconds',
    unit: 's',
  }),

  // Métricas de negócio
  missionStartedCounter: getMeter('ninja-rpg-mmorg').createCounter('missions_started_total', {
    description: 'Total number of missions started',
  }),

  tournamentJoinedCounter: getMeter('ninja-rpg-mmorg').createCounter('tournaments_joined_total', {
    description: 'Total number of tournaments joined',
  }),

  eventJoinedCounter: getMeter('ninja-rpg-mmorg').createCounter('events_joined_total', {
    description: 'Total number of events joined',
  }),

  transformationActivatedCounter: getMeter('ninja-rpg-mmorg').createCounter('transformations_activated_total', {
    description: 'Total number of transformations activated',
  }),
};

// Registrar métricas de request
export function recordRequestMetrics(
  method: string,
  route: string,
  statusCode: number,
  duration: number,
  requestId?: string
) {
  const meter = getMeter();
  
  tracedLogger.info('Recording request metrics', {
    method,
    route,
    statusCode,
    duration,
    requestId,
  });
  
  // Contador de requests
  const requestCounter = meter.createCounter('http_requests_total', {
    description: 'Total number of HTTP requests',
  });
  
  requestCounter.add(1, {
    method: method.toLowerCase(),
    route,
    status_code: statusCode.toString(),
    request_id: requestId,
  });
  
  // Histogram de duração
  const durationHistogram = meter.createHistogram('http_request_duration_ms', {
    description: 'HTTP request duration in milliseconds',
    unit: 'ms',
  });
  
  durationHistogram.record(duration, {
    method: method.toLowerCase(),
    route,
    status_code: statusCode.toString(),
  });
  
  // Contador de erros (4xx e 5xx)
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

// Registrar métrica genérica
export function recordMetric(name: string, value: number, attributes?: Record<string, any>) {
  const meter = getMeter();
  tracedLogger.info('Recording metric', { name, value, attributes });
  const counter = meter.createCounter(name, {
    description: `Counter for ${name}`,
  });
  counter.add(value, attributes);
}

// Registrar métricas de negócio
export function recordBusinessMetric(
  metricName: string,
  value: number,
  labels: Record<string, string> = {}
) {
  const meter = getMeter();
  
  tracedLogger.info('Recording business metric', {
    metricName,
    value,
    labels,
  });
  
  const counter = meter.createCounter(`business_${metricName}_total`, {
    description: `Business metric: ${metricName}`,
  });
  
  counter.add(value, labels);
}

// Registrar métricas de performance (P95/P99)
export function recordPerformanceMetric(
  metricName: string,
  value: number,
  labels: Record<string, string> = {}
) {
  const meter = getMeter();
  
  const histogram = meter.createHistogram(`performance_${metricName}_ms`, {
    description: `Performance metric: ${metricName} in milliseconds`,
    unit: 'ms',
  });
  
  histogram.record(value, labels);
}

export {
  trace,
  metrics,
  context,
  SpanStatusCode,
  SpanKind,
};