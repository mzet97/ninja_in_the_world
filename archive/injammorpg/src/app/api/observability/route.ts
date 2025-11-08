import { NextRequest, NextResponse } from 'next/server';
import { initializeTelemetry, tracedLogger, dashboard } from '@/lib/observability';
import { tracingMiddleware } from '@/lib/observability/middleware';

/**
 * Inicializar OpenTelemetry e serviços de observabilidade
 */
function initializeServices() {
  try {
    // Inicializar OpenTelemetry
    initializeTelemetry();
    
    tracedLogger.info('Observability services initialized successfully');
    
    // Registrar métricas de inicialização
    dashboard.recordBusinessMetric('service_startup_total', 1);
    dashboard.recordAvailability('observability', true);
    
  } catch (error) {
    console.error('Failed to initialize observability services:', error);
    throw error;
  }
}

/**
 * Middleware de inicialização para garantir que os serviços estejam prontos
 */
let initialized = false;

function ensureInitialized() {
  if (!initialized) {
    initializeServices();
    initialized = true;
  }
}

/**
 * Health check com observabilidade completa
 */
export const GET = tracingMiddleware(async (request: NextRequest) => {
  ensureInitialized();
  
  const startTime = Date.now();
  
  try {
    tracedLogger.info('Health check with observability requested', {
      url: request.url,
      method: request.method,
    });
    
    // Coletar métricas de observabilidade
    const observabilityMetrics = {
      telemetry_initialized: initialized,
      logger_configured: !!tracedLogger,
      dashboard_available: !!dashboard,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString(),
    };
    
    // Executar health check completo
    const health = await dashboard.healthCheck();
    
    // Registrar métricas de performance
    const duration = Date.now() - startTime;
    dashboard.recordLatency('observability', 'health_check', duration);
    dashboard.recordThroughput('observability', 'health_check', 1);
    
    // Verificar SLOs de observabilidade
    const sloStatus = dashboard.checkSLO('observability', {
      availability: 0.99,
      latencyP95: 100,
      latencyP99: 200,
      errorRate: 0.001,
    });
    
    tracedLogger.info('Observability health check completed', {
      status: health.status,
      duration,
      sloStatus,
      metrics: observabilityMetrics,
    });
    
    return NextResponse.json({
      status: health.status,
      observability: {
        initialized: true,
        metrics: observabilityMetrics,
        slo: {
          status: sloStatus ? 'within_slo' : 'slo_violation',
          checked: true,
        },
      },
      health: {
        checks: health.checks,
        timestamp: health.timestamp,
      },
      system: {
        uptime: process.uptime(),
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        node_version: process.version,
        platform: process.platform,
        arch: process.arch,
      },
    }, {
      status: health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'X-Observability-Status': 'enabled',
      },
    });
    
  } catch (error) {
    const duration = Date.now() - startTime;
    
    tracedLogger.error('Observability health check failed', error as Error, {
      duration,
      url: request.url,
    });
    
    dashboard.recordErrorRate('observability', 'health_check', true);
    
    return NextResponse.json({
      status: 'unhealthy',
      error: 'Observability health check failed',
      observability: {
        initialized: initialized,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      timestamp: new Date().toISOString(),
    }, { 
      status: 503,
      headers: {
        'Content-Type': 'application/json',
        'X-Observability-Status': 'error',
      },
    });
});
}

/**
 * Endpoint para testar todos os componentes de observabilidade
 */
export const POST = tracingMiddleware(async (request: NextRequest) => {
  ensureInitialized();
  
  const startTime = Date.now();
  
  try {
    tracedLogger.info('Observability test requested', {
      url: request.url,
      method: request.method,
    });
    
    const body = await request.json();
    const { test_type = 'full' } = body;
    
    const testResults: Record<string, any> = {};
    
    // Testar logger
    try {
      tracedLogger.info('Testing logger');
      tracedLogger.warn('Test warning');
      tracedLogger.debug('Test debug');
      testResults.logger = { status: 'ok' };
    } catch (error) {
      testResults.logger = { status: 'error', error: error instanceof Error ? error.message : 'Unknown error' };
    }
    
    // Testar dashboard
    try {
      dashboard.recordBusinessMetric('test_metric', 1, { test: 'observability' });
      dashboard.recordPerformanceMetric('test_latency', 100, { test: 'observability' });
      testResults.dashboard = { status: 'ok' };
    } catch (error) {
      testResults.dashboard = { status: 'error', error: error instanceof Error ? error.message : 'Unknown error' };
    }
    
    // Testar geração de alertas
    try {
      const testAlert = dashboard.generateSLOAlert('test_service', 'test_metric', 0.5, 0.9);
      testResults.alerts = { status: 'ok', alert: testAlert };
    } catch (error) {
      testResults.alerts = { status: 'error', error: error instanceof Error ? error.message : 'Unknown error' };
    }
    
    const duration = Date.now() - startTime;
    
    tracedLogger.info('Observability test completed', {
      test_type,
      duration,
      results: testResults,
    });
    
    return NextResponse.json({
      test_type,
      results: testResults,
      duration,
      timestamp: new Date().toISOString(),
      status: 'completed',
    }, {
      headers: {
        'Content-Type': 'application/json',
        'X-Observability-Test': 'completed',
      },
    });
    
  } catch (error) {
    const duration = Date.now() - startTime;
    
    tracedLogger.error('Observability test failed', error as Error, {
      duration,
      url: request.url,
    });
    
    return NextResponse.json({
      error: 'Observability test failed',
      duration,
      timestamp: new Date().toISOString(),
    }, { 
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'X-Observability-Test': 'failed',
      },
    });
});
}