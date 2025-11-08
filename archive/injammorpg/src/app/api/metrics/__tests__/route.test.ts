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
      recordThroughput: vi.fn(),
      recordLatency: vi.fn()
    }))
  }
}));

// Importar o handler após os mocks
const { GET } = require('../route');

describe('API de Métricas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/metrics', () => {
    it('should return system metrics', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('uptime');
      expect(data).toHaveProperty('memory');
      expect(data).toHaveProperty('cpu');
      expect(data).toHaveProperty('version');
      expect(data).toHaveProperty('environment');
      expect(data).toHaveProperty('nodeVersion');
      expect(data).toHaveProperty('timestamp');
    });

    it('should include uptime information', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('uptime');
      expect(typeof data.uptime).toBe('number');
      expect(data.uptime).toBeGreaterThanOrEqual(0);
    });

    it('should include memory usage', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('memory');
      expect(data.memory).toHaveProperty('rss');
      expect(data.memory).toHaveProperty('heapUsed');
      expect(data.memory).toHaveProperty('heapTotal');
      expect(data.memory).toHaveProperty('external');
      
      expect(typeof data.memory.rss).toBe('number');
      expect(typeof data.memory.heapUsed).toBe('number');
      expect(typeof data.memory.heapTotal).toBe('number');
      expect(typeof data.memory.external).toBe('number');
    });

    it('should include CPU usage', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('cpu');
      expect(data.cpu).toHaveProperty('user');
      expect(data.cpu).toHaveProperty('system');
      expect(typeof data.cpu.user).toBe('number');
      expect(typeof data.cpu.system).toBe('number');
    });

    it('should include version information', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('version');
      expect(typeof data.version).toBe('string');
      expect(data.version).toMatch(/^\d+\.\d+\.\d+/);
    });

    it('should include environment information', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('environment');
      expect(typeof data.environment).toBe('string');
    });

    it('should include Node.js version', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('nodeVersion');
      expect(typeof data.nodeVersion).toBe('string');
      expect(data.nodeVersion).toMatch(/^v\d+\.\d+\.\d+/);
    });

    it('should include timestamp', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('timestamp');
      expect(typeof data.timestamp).toBe('string');
      expect(new Date(data.timestamp).getTime()).toBeGreaterThan(0);
    });

    it('should log metrics requests', async () => {
      const { tracedLogger } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      await GET(mockRequest);
      
      expect(tracedLogger.info).toHaveBeenCalled();
    });

    it('should record business metrics', async () => {
      const { recordBusinessMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      await GET(mockRequest);
      
      expect(recordBusinessMetric).toHaveBeenCalledWith('metrics_requests_total', 1, {
        status: 'success'
      });
    });

    it('should record memory usage metrics', async () => {
      const { recordBusinessMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      await GET(mockRequest);
      
      expect(recordBusinessMetric).toHaveBeenCalledWith('memory_usage_rss', expect.any(Number));
      expect(recordBusinessMetric).toHaveBeenCalledWith('memory_usage_heap_used', expect.any(Number));
      expect(recordBusinessMetric).toHaveBeenCalledWith('memory_usage_heap_total', expect.any(Number));
      expect(recordBusinessMetric).toHaveBeenCalledWith('memory_usage_external', expect.any(Number));
    });

    it('should record performance metrics', async () => {
      const { recordPerformanceMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      await GET(mockRequest);
      
      expect(recordPerformanceMetric).toHaveBeenCalledWith(
        'metrics_collection_duration',
        expect.any(Number),
        { status: 'success' }
      );
    });
  });

  describe('Integration with Observability', () => {
    it('should record request metrics', async () => {
      const { recordRequestMetrics } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      await GET(mockRequest);
      
      expect(recordRequestMetrics).toHaveBeenCalledWith(
        'GET',
        '/api/metrics',
        200,
        expect.any(Number),
        expect.any(String)
      );
    });

    it('should handle requests with X-Request-Id header', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics', {
        headers: {
          'X-Request-Id': 'test-request-id-123'
        }
      });
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(200);
    });

    it('should handle requests with traceparent header', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics', {
        headers: {
          'traceparent': '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01'
        }
      });
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(200);
    });
  });

  describe('Error Handling', () => {
    it('should handle metrics collection errors', async () => {
      // Simular erro ao acessar process.memoryUsage
      const originalMemoryUsage = process.memoryUsage;
      process.memoryUsage = vi.fn(() => {
        throw new Error('Memory access denied');
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(500);
      
      // Restaurar função original
      process.memoryUsage = originalMemoryUsage;
    });

    it('should record error metrics on failure', async () => {
      const { recordBusinessMetric } = require('@/lib/observability');
      
      // Simular erro
      const originalMemoryUsage = process.memoryUsage;
      process.memoryUsage = vi.fn(() => {
        throw new Error('Memory access denied');
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      await GET(mockRequest);
      
      expect(recordBusinessMetric).toHaveBeenCalledWith('metrics_errors_total', 1, {
        error: 'Memory access denied'
      });
      
      // Restaurar função original
      process.memoryUsage = originalMemoryUsage;
    });

    it('should record error performance metrics on failure', async () => {
      const { recordPerformanceMetric } = require('@/lib/observability');
      
      // Simular erro
      const originalMemoryUsage = process.memoryUsage;
      process.memoryUsage = vi.fn(() => {
        throw new Error('Memory access denied');
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      await GET(mockRequest);
      
      expect(recordPerformanceMetric).toHaveBeenCalledWith(
        'metrics_error_duration',
        expect.any(Number),
        { error: 'Memory access denied' }
      );
      
      // Restaurar função original
      process.memoryUsage = originalMemoryUsage;
    });

    it('should log errors appropriately', async () => {
      const { tracedLogger } = require('@/lib/observability');
      
      // Simular erro
      const originalMemoryUsage = process.memoryUsage;
      process.memoryUsage = vi.fn(() => {
        throw new Error('Memory access denied');
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/metrics');
      await GET(mockRequest);
      
      expect(tracedLogger.error).toHaveBeenCalled();
      
      // Restaurar função original
      process.memoryUsage = originalMemoryUsage;
    });
  });
});