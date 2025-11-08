import { NextRequest, NextResponse } from 'next/server';
import { tracedLogger, dashboard, recordBusinessMetric, recordPerformanceMetric } from '@/lib/observability';
import { tracingMiddleware } from '@/lib/observability/middleware';

/**
 * Endpoint de health check com métricas
 */
export const GET = tracingMiddleware(async (request: NextRequest) => {
  const startTime = Date.now();
  
  try {
    tracedLogger.info('Health check requested', {
      url: request.url,
      method: request.method,
    });
    
    // Executar health check com dashboard
    const health = await dashboard.healthCheck();
    
    // Registrar métricas de performance
    const duration = Date.now() - startTime;
    recordPerformanceMetric('health_check_duration', duration);
    recordBusinessMetric('health_checks_total', 1, { status: health.status });
    
    tracedLogger.info('Health check completed', {
      status: health.status,
      duration,
      checks: Object.keys(health.checks),
    });
    
    return NextResponse.json({
      status: health.status,
      checks: health.checks,
      timestamp: health.timestamp,
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
    }, {
      status: health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503,
    });
    
  } catch (error) {
    const duration = Date.now() - startTime;
    
    tracedLogger.error('Health check failed', error as Error, {
      duration,
      url: request.url,
    });
    
    recordBusinessMetric('health_check_errors_total', 1);
    recordPerformanceMetric('health_check_error_duration', duration);
    
    return NextResponse.json({
      status: 'unhealthy',
      error: 'Health check failed',
      timestamp: new Date().toISOString(),
    }, { status: 503 });
  }
});