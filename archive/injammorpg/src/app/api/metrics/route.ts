import { NextRequest, NextResponse } from 'next/server';
import { tracedLogger, dashboard, recordBusinessMetric, recordPerformanceMetric } from '@/lib/observability';
import { tracingMiddleware } from '@/lib/observability/middleware';

/**
 * Endpoint de métricas para monitoramento
 */
export const GET = tracingMiddleware(async (request: NextRequest) => {
  const startTime = Date.now();
  
  try {
    tracedLogger.info('Metrics endpoint requested', {
      url: request.url,
      method: request.method,
    });
    
    // Coletar métricas básicas
    const metrics = {
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      node_version: process.version,
    };
    
    // Registrar métricas de performance
    const duration = Date.now() - startTime;
    recordPerformanceMetric('metrics_collection_duration', duration);
    recordBusinessMetric('metrics_requests_total', 1);
    
    // Registrar métricas de sistema
    recordBusinessMetric('memory_usage_rss', metrics.memory.rss);
    recordBusinessMetric('memory_usage_heap_used', metrics.memory.heapUsed);
    recordBusinessMetric('memory_usage_heap_total', metrics.memory.heapTotal);
    recordBusinessMetric('memory_usage_external', metrics.memory.external);
    
    tracedLogger.info('Metrics collected', {
      duration,
      memory: {
        rss: metrics.memory.rss,
        heapUsed: metrics.memory.heapUsed,
        heapTotal: metrics.memory.heapTotal,
      },
    });
    
    return NextResponse.json(metrics, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
      },
    });
    
  } catch (error) {
    const duration = Date.now() - startTime;
    
    tracedLogger.error('Metrics collection failed', error as Error, {
      duration,
      url: request.url,
    });
    
    recordBusinessMetric('metrics_errors_total', 1);
    recordPerformanceMetric('metrics_error_duration', duration);
    
    return NextResponse.json({
      error: 'Failed to collect metrics',
      timestamp: new Date().toISOString(),
    }, { status: 500 });
  }
});