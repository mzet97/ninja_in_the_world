import { metrics } from '@opentelemetry/api';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
import { MeterProvider as OtelMeterProvider, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';

export interface DashboardConfig {
  port?: number;
  endpoint?: string;
  collectInterval?: number;
}

export class MonitoringDashboard {
  private exporter: PrometheusExporter;
  private meterProvider: OtelMeterProvider;
  private collectInterval: number;

  constructor(config: DashboardConfig = {}) {
    const {
      port = 9090,
      endpoint = '/metrics',
      collectInterval = 10000
    } = config;

    this.collectInterval = collectInterval;

    // Configurar exportador Prometheus
    this.exporter = new PrometheusExporter({
      port,
      endpoint,
      preventServerStart: false
    });

    // Configurar provedor de métricas
    const meterProvider = new OtelMeterProvider({
      readers: [
        new PeriodicExportingMetricReader({
          exporter: this.exporter,
          exportIntervalMillis: collectInterval
        })
      ]
    });

    this.meterProvider = meterProvider;
    metrics.setGlobalMeterProvider(meterProvider);
  }

  /**
   * Inicia o servidor de métricas
   */
  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.exporter.startServer((err) => {
        if (err) {
          reject(err);
        } else {
          console.log(`📊 Dashboard de monitoramento iniciado em http://localhost:${this.exporter.port}${this.exporter.endpoint}`);
          resolve();
        }
      });
    });
  }

  /**
   * Para o servidor de métricas
   */
  async stop(): Promise<void> {
    return new Promise((resolve) => {
      this.exporter.stopServer(() => {
        resolve();
      });
    });
  }

  /**
   * Obtém as métricas em formato Prometheus
   */
  async getMetrics(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.exporter.export({}, (result) => {
        if (result.error) {
          reject(result.error);
        } else {
          resolve(result.resources);
        }
      });
    });
  }
}

/**
 * Configuração de alertas baseada em SLOs
 */
export interface SLOAlert {
  name: string;
  condition: string;
  threshold: number;
  duration: string;
  severity: 'warning' | 'critical';
  description: string;
}

export class SLOAlerts {
  private alerts: SLOAlert[] = [];

  /**
   * Adiciona um alerta de SLO
   */
  addAlert(alert: SLOAlert): void {
    this.alerts.push(alert);
  }

  /**
   * Configura alertas padrão para APIs HTTP
   */
  configureDefaultHTTPAlerts(serviceName: string): void {
    this.alerts.push(
      {
        name: `${serviceName}_high_error_rate`,
        condition: 'rate(http_server_errors_total[5m]) > 0.05',
        threshold: 5, // 5% de taxa de erro
        duration: '5m',
        severity: 'warning',
        description: 'Taxa de erro acima de 5%'
      },
      {
        name: `${serviceName}_critical_error_rate`,
        condition: 'rate(http_server_errors_total[5m]) > 0.1',
        threshold: 10, // 10% de taxa de erro
        duration: '2m',
        severity: 'critical',
        description: 'Taxa de erro crítica acima de 10%'
      },
      {
        name: `${serviceName}_high_latency_p95`,
        condition: 'histogram_quantile(0.95, http_server_request_duration_bucket) > 1',
        threshold: 1000, // 1 segundo
        duration: '5m',
        severity: 'warning',
        description: 'Latência P95 acima de 1 segundo'
      },
      {
        name: `${serviceName}_critical_latency_p99`,
        condition: 'histogram_quantile(0.99, http_server_request_duration_bucket) > 2',
        threshold: 2000, // 2 segundos
        duration: '2m',
        severity: 'critical',
        description: 'Latência P99 crítica acima de 2 segundos'
      },
      {
        name: `${serviceName}_high_memory_usage`,
        condition: 'process_resident_memory_bytes / (1024 * 1024 * 1024) > 0.8',
        threshold: 0.8, // 80% de 1GB
        duration: '10m',
        severity: 'warning',
        description: 'Uso de memória acima de 80%'
      },
      {
        name: `${serviceName}_high_cpu_usage`,
        condition: 'rate(process_cpu_seconds_total[5m]) > 0.8',
        threshold: 80, // 80% de CPU
        duration: '5m',
        severity: 'warning',
        description: 'Uso de CPU acima de 80%'
      }
    );
  }

  /**
   * Configura alertas para banco de dados
   */
  configureDatabaseAlerts(serviceName: string): void {
    this.alerts.push(
      {
        name: `${serviceName}_db_slow_queries`,
        condition: 'histogram_quantile(0.95, db_query_duration_bucket) > 0.5',
        threshold: 500, // 500ms
        duration: '5m',
        severity: 'warning',
        description: 'Queries de banco de dados lentas (P95 > 500ms)'
      },
      {
        name: `${serviceName}_db_connection_errors`,
        condition: 'rate(db_errors_total[5m]) > 0.01',
        threshold: 1, // 1% de erros
        duration: '2m',
        severity: 'critical',
        description: 'Erros de conexão com banco de dados'
      }
    );
  }

  /**
   * Gera configuração de alertas em formato Prometheus
   */
  generatePrometheusAlertRules(): string {
    return this.alerts.map(alert => `
groups:
  - name: ${alert.name}
    rules:
      - alert: ${alert.name}
        expr: ${alert.condition}
        for: ${alert.duration}
        labels:
          severity: ${alert.severity}
        annotations:
          summary: "${alert.description}"
          description: "{{ $labels.instance }}: ${alert.description}. Valor atual: {{ $value }}"
`).join('');
  }

  /**
   * Exporta alertas para arquivo
   */
  exportToFile(): string {
    return this.generatePrometheusAlertRules();
  }
}

/**
 * Dashboard de métricas customizadas
 */
export class CustomMetricsDashboard {
  private dashboard: any = {
    dashboard: {
      title: 'Application Monitoring Dashboard',
      tags: ['application', 'monitoring'],
      timezone: 'browser',
      panels: []
    }
  };

  /**
   * Adiciona painel de métricas HTTP
   */
  addHTTPMetricsPanel(): void {
    this.dashboard.dashboard.panels.push({
      title: 'HTTP Metrics',
      type: 'graph',
      targets: [
        {
          expr: 'rate(http_server_requests_total[5m])',
          legendFormat: '{{method}} {{status}}'
        },
        {
          expr: 'histogram_quantile(0.95, http_server_request_duration_bucket)',
          legendFormat: 'P95 Latency'
        },
        {
          expr: 'histogram_quantile(0.99, http_server_request_duration_bucket)',
          legendFormat: 'P99 Latency'
        }
      ]
    });
  }

  /**
   * Adiciona painel de taxa de erro
   */
  addErrorRatePanel(): void {
    this.dashboard.dashboard.panels.push({
      title: 'Error Rate',
      type: 'graph',
      targets: [
        {
          expr: 'rate(http_server_errors_total[5m]) / rate(http_server_requests_total[5m]) * 100',
          legendFormat: 'Error Rate %'
        }
      ]
    });
  }

  /**
   * Adiciona painel de throughput
   */
  addThroughputPanel(): void {
    this.dashboard.dashboard.panels.push({
      title: 'Request Throughput',
      type: 'graph',
      targets: [
        {
          expr: 'rate(http_server_throughput[1m])',
          legendFormat: 'Requests/sec'
        }
      ]
    });
  }

  /**
   * Adiciona painel de recursos do sistema
   */
  addSystemResourcesPanel(): void {
    this.dashboard.dashboard.panels.push({
      title: 'System Resources',
      type: 'graph',
      targets: [
        {
          expr: 'process_resident_memory_bytes / (1024 * 1024)',
          legendFormat: 'Memory Usage (MB)'
        },
        {
          expr: 'rate(process_cpu_seconds_total[5m]) * 100',
          legendFormat: 'CPU Usage %'
        }
      ]
    });
  }

  /**
   * Exporta dashboard para JSON
   */
  exportToJSON(): string {
    return JSON.stringify(this.dashboard, null, 2);
  }
}