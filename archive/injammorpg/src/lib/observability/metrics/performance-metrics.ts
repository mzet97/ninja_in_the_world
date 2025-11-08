import { metrics } from '@opentelemetry/api';
import type { Histogram, Counter, UpDownCounter, Meter } from '@opentelemetry/api';
import { SemanticAttributes } from '@opentelemetry/semantic-conventions';

export interface PerformanceMetricsConfig {
  meterName?: string;
  meterVersion?: string;
  histogramBuckets?: number[];
}

export class PerformanceMetrics {
  private meter: Meter;
  private requestDuration: Histogram;
  private requestCounter: Counter;
  private errorCounter: Counter;
  private activeRequests: UpDownCounter;
  private throughputCounter: Counter;

  constructor(config: PerformanceMetricsConfig = {}) {
    const {
      meterName = 'http-server-metrics',
      meterVersion = '1.0.0',
      histogramBuckets = [0.1, 0.5, 1, 2, 5, 10, 30, 60] // segundos
    } = config;

    this.meter = metrics.getMeter(meterName, meterVersion);

    // Métrica de duração das requisições (para calcular P95/P99)
    this.requestDuration = this.meter.createHistogram('http.server.request.duration', {
      description: 'Duration of HTTP requests in seconds',
      unit: 's',
      advice: {
        explicitBucketBoundaries: histogramBuckets
      }
    });

    // Contador de requisições por status
    this.requestCounter = this.meter.createCounter('http.server.requests.total', {
      description: 'Total number of HTTP requests',
      unit: 'requests'
    });

    // Contador de erros
    this.errorCounter = this.meter.createCounter('http.server.errors.total', {
      description: 'Total number of HTTP errors',
      unit: 'errors'
    });

    // Contador de requisições ativas (para monitorar saturação)
    this.activeRequests = this.meter.createUpDownCounter('http.server.active_requests', {
      description: 'Number of active HTTP requests',
      unit: 'requests'
    });

    // Contador de throughput
    this.throughputCounter = this.meter.createCounter('http.server.throughput', {
      description: 'HTTP request throughput',
      unit: 'requests/s'
    });
  }

  /**
   * Registra uma requisição HTTP completada
   */
  recordRequest(
    method: string,
    route: string,
    statusCode: number,
    duration: number, // em segundos
    userAgent?: string,
    remoteAddress?: string
  ): void {
    const labels = {
      [SemanticAttributes.HTTP_METHOD]: method,
      [SemanticAttributes.HTTP_ROUTE]: route,
      [SemanticAttributes.HTTP_STATUS_CODE]: statusCode,
      'http.user_agent': userAgent || 'unknown',
      'http.client.address': remoteAddress || 'unknown'
    };

    // Registrar duração para cálculo de percentis
    this.requestDuration.record(duration, labels);

    // Contar requisição total
    this.requestCounter.add(1, labels);

    // Contar erros (4xx e 5xx)
    if (statusCode >= 400) {
      this.errorCounter.add(1, {
        ...labels,
        'error.type': statusCode >= 500 ? 'server_error' : 'client_error',
        'error.code': statusCode
      });
    }

    // Registrar throughput
    this.throughputCounter.add(1, {
      [SemanticAttributes.HTTP_METHOD]: method,
      [SemanticAttributes.HTTP_ROUTE]: route
    });
  }

  /**
   * Incrementa o contador de requisições ativas
   */
  incrementActiveRequests(method: string, route: string): void {
    this.activeRequests.add(1, {
      [SemanticAttributes.HTTP_METHOD]: method,
      [SemanticAttributes.HTTP_ROUTE]: route
    });
  }

  /**
   * Decrementa o contador de requisições ativas
   */
  decrementActiveRequests(method: string, route: string): void {
    this.activeRequests.add(-1, {
      [SemanticAttributes.HTTP_METHOD]: method,
      [SemanticAttributes.HTTP_ROUTE]: route
    });
  }

  /**
   * Calcula taxa de erro (percentual)
   */
  getErrorRate(totalRequests: number, totalErrors: number): number {
    return totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;
  }

  /**
   * Cria middleware Express para coleta automática de métricas
   */
  createMiddleware() {
    return (req: any, res: any, next: any) => {
      const startTime = process.hrtime.bigint();
      const method = req.method;
      const route = req.route?.path || req.path;
      const userAgent = req.get('user-agent');
      const remoteAddress = req.ip || req.connection?.remoteAddress;

      // Incrementar requisições ativas
      this.incrementActiveRequests(method, route);

      // Interceptar response para coletar métricas
      const originalSend = res.send;
      res.send = (body: any) => {
        const endTime = process.hrtime.bigint();
        const duration = Number(endTime - startTime) / 1e9; // converter para segundos
        const statusCode = res.statusCode;

        // Registrar métricas
        this.recordRequest(method, route, statusCode, duration, userAgent, remoteAddress);

        // Decrementar requisições ativas
        this.decrementActiveRequests(method, route);

        return originalSend.call(res, body);
      };

      next();
    };
  }
}

// Exportar instância singleton
export const performanceMetrics = new PerformanceMetrics();

/**
 * Métricas de sistema adicionais
 */
export class SystemMetrics {
  private meter: Meter;
  private cpuUsage: Histogram;
  private memoryUsage: Histogram;
  private eventLoopLag: Histogram;

  constructor() {
    this.meter = metrics.getMeter('system-metrics', '1.0.0');

    this.cpuUsage = this.meter.createHistogram('system.cpu.usage', {
      description: 'CPU usage percentage',
      unit: 'percent',
      advice: {
        explicitBucketBoundaries: [0, 25, 50, 75, 90, 95, 99, 100]
      }
    });

    this.memoryUsage = this.meter.createHistogram('system.memory.usage', {
      description: 'Memory usage in bytes',
      unit: 'bytes'
    });

    this.eventLoopLag = this.meter.createHistogram('nodejs.event_loop.lag', {
      description: 'Event loop lag in milliseconds',
      unit: 'ms'
    });
  }

  recordCPUUsage(usage: number): void {
    this.cpuUsage.record(usage);
  }

  recordMemoryUsage(usage: number): void {
    this.memoryUsage.record(usage);
  }

  recordEventLoopLag(lag: number): void {
    this.eventLoopLag.record(lag);
  }

  /**
   * Inicia coleta periódica de métricas de sistema
   */
  startCollection(intervalMs: number = 10000): NodeJS.Timeout {
    return setInterval(() => {
      // CPU usage
      const cpuUsage = process.cpuUsage();
      const totalCpuUsage = (cpuUsage.user + cpuUsage.system) / 1000000; // converter para segundos
      this.recordCPUUsage(Math.min(totalCpuUsage * 10, 100)); // estimativa simplificada

      // Memory usage
      const memoryUsage = process.memoryUsage();
      this.recordMemoryUsage(memoryUsage.heapUsed);

      // Event loop lag
      const start = process.hrtime.bigint();
      setImmediate(() => {
        const lag = Number(process.hrtime.bigint() - start) / 1e6; // ms
        this.recordEventLoopLag(lag);
      });
    }, intervalMs);
  }
}