import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

// Mock das funções de observabilidade
vi.mock('@/lib/observability', () => ({
  tracedLogger: {
    info: vi.fn(),
    error: vi.fn(),
    http: vi.fn()
  },
  recordRequestMetrics: vi.fn(),
  recordPerformanceMetric: vi.fn(),
  recordBusinessMetric: vi.fn()
}));

// Mock do dashboard
vi.mock('@/lib/observability/dashboard', () => ({
  MonitoringDashboard: {
    getInstance: vi.fn(() => ({
      healthCheck: vi.fn().mockResolvedValue({
        status: 'healthy',
        checks: [
          { name: 'database', status: 'healthy', message: 'Database connection OK' },
          { name: 'redis', status: 'healthy', message: 'Redis connection OK' }
        ],
        timestamp: new Date().toISOString(),
        version: '1.0.0'
      }),
      recordAvailability: vi.fn(),
      recordLatency: vi.fn(),
      recordThroughput: vi.fn()
    }))
  }
}));

// Importar o handler após os mocks
const { GET } = require('../route');

describe('API de Health Check', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('status');
      expect(data).toHaveProperty('checks');
      expect(data).toHaveProperty('uptime');
      expect(data).toHaveProperty('version');
    });

    it('should include health checks', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(Array.isArray(data.checks)).toBe(true);
      expect(data.checks.length).toBeGreaterThan(0);
      expect(data.checks[0]).toHaveProperty('name');
      expect(data.checks[0]).toHaveProperty('status');
      expect(data.checks[0]).toHaveProperty('message');
    });

    it('should include uptime information', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('uptime');
      expect(typeof data.uptime).toBe('number');
      expect(data.uptime).toBeGreaterThanOrEqual(0);
    });

    it('should include version information', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('version');
      expect(typeof data.version).toBe('string');
      expect(data.version).toMatch(/^\d+\.\d+\.\d+/);
    });

    it('should include timestamp', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('timestamp');
      expect(typeof data.timestamp).toBe('string');
      expect(new Date(data.timestamp).getTime()).toBeGreaterThan(0);
    });

    it('should log health check requests', async () => {
      const { tracedLogger } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      await GET(mockRequest);
      
      expect(tracedLogger.info).toHaveBeenCalled();
    });

    it('should record business metrics', async () => {
      const { recordBusinessMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      await GET(mockRequest);
      
      expect(recordBusinessMetric).toHaveBeenCalledWith('health_checks_total', 1, {
        status: 'success'
      });
    });

    it('should record performance metrics', async () => {
      const { recordPerformanceMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      await GET(mockRequest);
      
      expect(recordPerformanceMetric).toHaveBeenCalledWith(
        'health_check_duration',
        expect.any(Number),
        { status: 'success' }
      );
    });

    it('should handle health check failures', async () => {
      const { MonitoringDashboard } = require('@/lib/observability/dashboard');
      MonitoringDashboard.getInstance.mockReturnValue({
        healthCheck: vi.fn().mockRejectedValue(new Error('Health check failed'))
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(503);
    });

    it('should record error metrics on failure', async () => {
      const { recordBusinessMetric } = require('@/lib/observability');
      const { MonitoringDashboard } = require('@/lib/observability/dashboard');
      
      MonitoringDashboard.getInstance.mockReturnValue({
        healthCheck: vi.fn().mockRejectedValue(new Error('Health check failed'))
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      await GET(mockRequest);
      
      expect(recordBusinessMetric).toHaveBeenCalledWith('health_check_errors_total', 1, {
        error: 'Health check failed'
      });
    });

    it('should record error performance metrics on failure', async () => {
      const { recordPerformanceMetric } = require('@/lib/observability');
      const { MonitoringDashboard } = require('@/lib/observability/dashboard');
      
      MonitoringDashboard.getInstance.mockReturnValue({
        healthCheck: vi.fn().mockRejectedValue(new Error('Health check failed'))
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      await GET(mockRequest);
      
      expect(recordPerformanceMetric).toHaveBeenCalledWith(
        'health_check_error_duration',
        expect.any(Number),
        { error: 'Health check failed' }
      );
    });
  });

  describe('Integration with Observability', () => {
    it('should include request metrics recording', async () => {
      const { recordRequestMetrics } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      await GET(mockRequest);
      
      expect(recordRequestMetrics).toHaveBeenCalledWith(
        'GET',
        '/api/health',
        200,
        expect.any(Number),
        expect.any(String)
      );
    });

    it('should handle requests with X-Request-Id header', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/health', {
        headers: {
          'X-Request-Id': 'test-request-id-123'
        }
      });
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(200);
    });

    it('should handle requests with traceparent header', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/health', {
        headers: {
          'traceparent': '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01'
        }
      });
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(200);
    });
  });

  describe('Error Handling', () => {
    it('should handle unexpected errors gracefully', async () => {
      const { MonitoringDashboard } = require('@/lib/observability/dashboard');
      MonitoringDashboard.getInstance.mockReturnValue({
        healthCheck: vi.fn().mockRejectedValue('Unexpected error')
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(503);
    });

    it('should log errors appropriately', async () => {
      const { tracedLogger } = require('@/lib/observability');
      const { MonitoringDashboard } = require('@/lib/observability/dashboard');
      
      MonitoringDashboard.getInstance.mockReturnValue({
        healthCheck: vi.fn().mockRejectedValue(new Error('Test error'))
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/health');
      await GET(mockRequest);
      
      expect(tracedLogger.error).toHaveBeenCalled();
    });
  });
});