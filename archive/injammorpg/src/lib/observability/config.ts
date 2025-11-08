import { NodeTracerProvider, BatchSpanProcessor } from '@opentelemetry/sdk-trace-node';
import { MeterProvider, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { BatchLogRecordProcessor } from '@opentelemetry/sdk-logs';
import { LoggerProvider } from '@opentelemetry/sdk-logs';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { randomUUID } from 'crypto';

export interface ObservabilityConfig {
  serviceName: string;
  serviceVersion?: string;
  environment?: string;
  otlpEndpoint?: string;
  enableMetrics?: boolean;
  enableLogs?: boolean;
  enableConsoleExporter?: boolean;
}

export async function initializeObservability(config: ObservabilityConfig): Promise<void> {
  // Create resource with service information
  const resource = resourceFromAttributes({
    [SemanticResourceAttributes.SERVICE_NAME]: config.serviceName,
    [SemanticResourceAttributes.SERVICE_VERSION]: config.serviceVersion || '1.0.0',
    [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: config.environment || 'development',
  });

  // Configurar Tracing
  const traceExporter = new OTLPTraceExporter({
    url: config.otlpEndpoint ? `${config.otlpEndpoint}/v1/traces` : 'http://localhost:4318/v1/traces',
  });

  const traceProvider = new NodeTracerProvider({ 
    resource,
    spanProcessors: [new BatchSpanProcessor(traceExporter)]
  });
  
  traceProvider.register();

  // Configurar Metrics
  if (config.enableMetrics !== false) {
    const metricExporter = new OTLPMetricExporter({
      url: config.otlpEndpoint ? `${config.otlpEndpoint}/v1/metrics` : 'http://localhost:4318/v1/metrics',
    });

    const meterProvider = new MeterProvider({ 
      resource,
      readers: [new PeriodicExportingMetricReader({
        exporter: metricExporter,
        exportIntervalMillis: 10000,
      })]
    });
  }

  // Configurar Logs
  if (config.enableLogs !== false) {
    const logExporter = new OTLPLogExporter({
      url: config.otlpEndpoint ? `${config.otlpEndpoint}/v1/logs` : 'http://localhost:4318/v1/logs',
    });

    const loggerProvider = new LoggerProvider({ 
      resource,
      logRecordProcessors: [new BatchLogRecordProcessor(logExporter)]
    });
  }

  // Registrar instrumentações automáticas
  registerInstrumentations({
    instrumentations: [
      new HttpInstrumentation({
        requestHook: (span, request) => {
          span.setAttribute('http.request.id', generateRequestId());
          span.setAttribute('http.request.timestamp', new Date().toISOString());
        },
        responseHook: (span, response) => {
          span.setAttribute('http.response.id', generateRequestId());
          span.setAttribute('http.response.timestamp', new Date().toISOString());
        }
      }),
      new ExpressInstrumentation({
        requestHook: (span, request) => {
          span.setAttribute('express.request.id', generateRequestId());
        }
      }),
    ],
  });

  console.log('🔍 Observability initialized:', config.serviceName);
  console.log('📊 Metrics enabled:', config.enableMetrics !== false);
  console.log('📝 Logs enabled:', config.enableLogs !== false);
  console.log('🌐 OTLP Endpoint:', config.otlpEndpoint || 'http://localhost:4318');
}

function generateRequestId(): string {
  return randomUUID();
}