import { tracedLogger, recordBusinessMetric, recordPerformanceMetric } from '@/lib/observability';

/**
 * Dashboard de monitoramento básico com métricas de SLO
 */
export class MonitoringDashboard {
  private static instance: MonitoringDashboard;
  
  private constructor() {}
  
  static getInstance(): MonitoringDashboard {
    if (!MonitoringDashboard.instance) {
      MonitoringDashboard.instance = new MonitoringDashboard();
    }
    return MonitoringDashboard.instance;
  }
  
  /**
   * Registrar métrica de disponibilidade (SLO)
   */
  recordAvailability(service: string, available: boolean) {
    const value = available ? 1 : 0;
    recordBusinessMetric('availability', value, { service });
    tracedLogger.info('Availability recorded', { service, available, value });
  }
  
  /**
   * Registrar métrica de latência (SLO)
   */
  recordLatency(service: string, operation: string, duration: number) {
    recordPerformanceMetric('latency', duration, { service, operation });
    tracedLogger.info('Latency recorded', { service, operation, duration });
  }
  
  /**
   * Registrar métrica de taxa de erro (SLO)
   */
  recordErrorRate(service: string, operation: string, error: boolean) {
    const value = error ? 1 : 0;
    recordBusinessMetric('error_rate', value, { service, operation });
    tracedLogger.info('Error rate recorded', { service, operation, error, value });
  }
  
  /**
   * Registrar throughput (SLO)
   */
  recordThroughput(service: string, operation: string, count: number) {
    recordBusinessMetric('throughput', count, { service, operation });
    tracedLogger.info('Throughput recorded', { service, operation, count });
  }
  
  /**
   * Verificar se SLO está sendo atendido
   */
  checkSLO(service: string, slo: {
    availability?: number; // Percentual (0-1)
    latencyP95?: number; // ms
    latencyP99?: number; // ms
    errorRate?: number; // Percentual (0-1)
  }): boolean {
    tracedLogger.info('Checking SLO', { service, slo });
    
    // Implementação simplificada - em produção, consultaria time-series database
    const isHealthy = true; // Placeholder
    
    if (!isHealthy) {
      tracedLogger.warn('SLO violation detected', { service, slo });
    }
    
    return isHealthy;
  }
  
  /**
   * Gerar alerta de SLO
   */
  generateSLOAlert(service: string, metric: string, value: number, threshold: number) {
    const alert = {
      service,
      metric,
      value,
      threshold,
      severity: value > threshold * 1.5 ? 'critical' : 'warning',
      timestamp: new Date().toISOString(),
    };
    
    tracedLogger.error('SLO Alert generated', new Error('SLO threshold exceeded'), alert);
    
    // Em produção, enviaria para sistema de alertas (PagerDuty, OpsGenie, etc.)
    return alert;
  }
  
  /**
   * Métricas de negócio específicas do jogo
   */
  recordGameMetrics(metrics: {
    activePlayers?: number;
    missionsCompleted?: number;
    tournamentsJoined?: number;
    eventsParticipated?: number;
    combatActions?: number;
  }) {
    if (metrics.activePlayers !== undefined) {
      recordBusinessMetric('active_players', metrics.activePlayers);
    }
    
    if (metrics.missionsCompleted !== undefined) {
      recordBusinessMetric('missions_completed', metrics.missionsCompleted);
    }
    
    if (metrics.tournamentsJoined !== undefined) {
      recordBusinessMetric('tournaments_joined', metrics.tournamentsJoined);
    }
    
    if (metrics.eventsParticipated !== undefined) {
      recordBusinessMetric('events_participated', metrics.eventsParticipated);
    }
    
    if (metrics.combatActions !== undefined) {
      recordBusinessMetric('combat_actions', metrics.combatActions);
    }
    
    tracedLogger.info('Game metrics recorded', metrics);
  }
  
  /**
   * Health check com métricas
   */
  async healthCheck(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    checks: Record<string, {
      status: 'up' | 'down';
      latency?: number;
      error?: string;
    }>;
    timestamp: string;
  }> {
    const startTime = Date.now();
    
    const checks: Record<string, any> = {
      database: { status: 'up' as const },
      cache: { status: 'up' as const },
      external_services: { status: 'up' as const },
    };
    
    // Simular health checks
    const allHealthy = Object.values(checks).every(check => check.status === 'up');
    const status = allHealthy ? 'healthy' : 'degraded';
    
    const health = {
      status,
      checks,
      timestamp: new Date().toISOString(),
    };
    
    const duration = Date.now() - startTime;
    this.recordLatency('health_check', 'overall', duration);
    this.recordAvailability('health_check', status !== 'unhealthy');
    
    tracedLogger.info('Health check completed', { health, duration });
    
    return health;
  }
}

// Exportar singleton
export const dashboard = MonitoringDashboard.getInstance();