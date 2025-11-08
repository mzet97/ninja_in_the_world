import { NextRequest, NextResponse } from 'next/server';
import { tracedLogger, dashboard, recordBusinessMetric } from '@/lib/observability';
import { tracingMiddleware } from '@/lib/observability/middleware';

/**
 * Endpoint de alertas para SLOs
 */
export const GET = tracingMiddleware(async (request: NextRequest) => {
  try {
    tracedLogger.info('Alerts endpoint requested', {
      url: request.url,
      method: request.method,
    });
    
    // Verificar SLOs
    const slos = {
      availability: dashboard.checkSLO('api', { availability: 0.99 }),
      latency: dashboard.checkSLO('api', { latencyP95: 500, latencyP99: 1000 }),
      errorRate: dashboard.checkSLO('api', { errorRate: 0.01 }),
    };
    
    // Gerar alertas se necessário
    const alerts = [];
    
    if (!slos.availability) {
      alerts.push(dashboard.generateSLOAlert('api', 'availability', 0.95, 0.99));
    }
    
    if (!slos.latency) {
      alerts.push(dashboard.generateSLOAlert('api', 'latency_p95', 800, 500));
    }
    
    if (!slos.errorRate) {
      alerts.push(dashboard.generateSLOAlert('api', 'error_rate', 0.05, 0.01));
    }
    
    recordBusinessMetric('alerts_checked_total', 1);
    recordBusinessMetric('alerts_generated_total', alerts.length);
    
    tracedLogger.info('Alerts check completed', {
      slos,
      alertsGenerated: alerts.length,
    });
    
    return NextResponse.json({
      timestamp: new Date().toISOString(),
      slos,
      alerts,
      status: alerts.length === 0 ? 'ok' : 'alerts_generated',
    });
    
  } catch (error) {
    tracedLogger.error('Alerts check failed', error as Error, {
      url: request.url,
    });
    
    recordBusinessMetric('alerts_errors_total', 1);
    
    return NextResponse.json({
      error: 'Failed to check alerts',
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
});

/**
 * Endpoint para testar geração de alertas
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { service, metric, value, threshold, severity } = body;
    
    tracedLogger.info('Test alert generation requested', {
      service,
      metric,
      value,
      threshold,
      severity,
    });
    
    const alert = dashboard.generateSLOAlert(service, metric, value, threshold);
    
    // Adicionar severidade customizada se fornecida
    if (severity) {
      alert.severity = severity;
    }
    
    recordBusinessMetric('test_alerts_generated_total', 1);
    
    tracedLogger.info('Test alert generated', { alert });
    
    return NextResponse.json({
      alert,
      timestamp: new Date().toISOString(),
      message: 'Test alert generated successfully',
    });
    
  } catch (error) {
    tracedLogger.error('Test alert generation failed', error as Error, {
      url: request.url,
    });
    
    return NextResponse.json({
      error: 'Failed to generate test alert',
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
}