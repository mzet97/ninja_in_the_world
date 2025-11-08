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
      generateAlerts: vi.fn().mockReturnValue([
        {
          type: 'latency',
          severity: 'warning',
          message: 'P95 latency above threshold',
          threshold: 1000,
          current: 1200
        }
      ]),
      checkSLOs: vi.fn().mockReturnValue({
        availability: { 
          current: 0.99, 
          threshold: 0.95, 
          breached: false 
        },
        latency: { 
          p95: 1200, 
          p99: 2000, 
          threshold: 1000, 
          breached: true 
        },
        errorRate: { 
          current: 0.01, 
          threshold: 0.05, 
          breached: false 
        }
      })
    }))
  }
}));

// Importar os handlers após os mocks
const { GET, POST } = require('../route');

describe('API de Alertas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/alerts', () => {
    it('should return SLO status and alerts', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('slos');
      expect(data).toHaveProperty('alerts');
      expect(data).toHaveProperty('timestamp');
    });

    it('should include availability SLO', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data.slos).toHaveProperty('availability');
      expect(data.slos.availability).toHaveProperty('current');
      expect(data.slos.availability).toHaveProperty('threshold');
      expect(data.slos.availability).toHaveProperty('breached');
    });

    it('should include latency SLO', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data.slos).toHaveProperty('latency');
      expect(data.slos.latency).toHaveProperty('p95');
      expect(data.slos.latency).toHaveProperty('p99');
      expect(data.slos.latency).toHaveProperty('threshold');
      expect(data.slos.latency).toHaveProperty('breached');
    });

    it('should include error rate SLO', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data.slos).toHaveProperty('errorRate');
      expect(data.slos.errorRate).toHaveProperty('current');
      expect(data.slos.errorRate).toHaveProperty('threshold');
      expect(data.slos.errorRate).toHaveProperty('breached');
    });

    it('should include generated alerts', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(Array.isArray(data.alerts)).toBe(true);
      expect(data.alerts.length).toBeGreaterThan(0);
    });

    it('should include alert details', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      const alert = data.alerts[0];
      expect(alert).toHaveProperty('type');
      expect(alert).toHaveProperty('severity');
      expect(alert).toHaveProperty('message');
      expect(alert).toHaveProperty('threshold');
      expect(alert).toHaveProperty('current');
    });

    it('should include timestamp', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data).toHaveProperty('timestamp');
      expect(typeof data.timestamp).toBe('string');
      expect(new Date(data.timestamp).getTime()).toBeGreaterThan(0);
    });

    it('should log alert requests', async () => {
      const { tracedLogger } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      await GET(mockRequest);
      
      expect(tracedLogger.info).toHaveBeenCalled();
    });

    it('should record business metrics', async () => {
      const { recordBusinessMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      await GET(mockRequest);
      
      expect(recordBusinessMetric).toHaveBeenCalledWith('alerts_requests_total', 1, {
        status: 'success'
      });
    });

    it('should record performance metrics', async () => {
      const { recordPerformanceMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      await GET(mockRequest);
      
      expect(recordPerformanceMetric).toHaveBeenCalledWith(
        'alerts_check_duration',
        expect.any(Number),
        { status: 'success' }
      );
    });
  });

  describe('POST /api/alerts', () => {
    it('should generate test alerts', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          testAlert: true,
          severity: 'critical',
          message: 'Test critical alert'
        })
      });
      
      const response = await POST(mockRequest);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('alerts');
      expect(data).toHaveProperty('timestamp');
    });

    it('should accept custom thresholds', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          thresholds: {
            availability: 0.99,
            latencyP95: 500,
            errorRate: 0.01
          }
        })
      });
      
      const response = await POST(mockRequest);
      
      expect(response.status).toBe(200);
    });

    it('should handle empty body', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts', {
        method: 'POST'
      });
      
      const response = await POST(mockRequest);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('alerts');
    });

    it('should record business metrics for test alerts', async () => {
      const { recordBusinessMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          testAlert: true
        })
      });
      
      await POST(mockRequest);
      
      expect(recordBusinessMetric).toHaveBeenCalledWith('test_alerts_generated', 1, {
        type: 'test'
      });
    });

    it('should record performance metrics', async () => {
      const { recordPerformanceMetric } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          testAlert: true
        })
      });
      
      await POST(mockRequest);
      
      expect(recordPerformanceMetric).toHaveBeenCalledWith(
        'alerts_generation_duration',
        expect.any(Number),
        { status: 'success' }
      );
    });
  });

  describe('Integration with Observability', () => {
    it('should record request metrics', async () => {
      const { recordRequestMetrics } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      await GET(mockRequest);
      
      expect(recordRequestMetrics).toHaveBeenCalledWith(
        'GET',
        '/api/alerts',
        200,
        expect.any(Number),
        expect.any(String)
      );
    });

    it('should handle requests with X-Request-Id header', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts', {
        headers: {
          'X-Request-Id': 'test-request-id-123'
        }
      });
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(200);
    });

    it('should handle requests with traceparent header', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts', {
        headers: {
          'traceparent': '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01'
        }
      });
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(200);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid JSON body', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts', {
        method: 'POST',
        body: 'invalid json'
      });
      
      const response = await POST(mockRequest);
      
      expect(response.status).toBe(400);
    });

    it('should handle dashboard errors', async () => {
      const { MonitoringDashboard } = require('@/lib/observability/dashboard');
      MonitoringDashboard.getInstance.mockReturnValue({
        checkSLOs: vi.fn().mockRejectedValue(new Error('Dashboard error'))
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(500);
    });

    it('should record error metrics on failure', async () => {
      const { recordBusinessMetric } = require('@/lib/observability');
      const { MonitoringDashboard } = require('@/lib/observability/dashboard');
      
      MonitoringDashboard.getInstance.mockReturnValue({
        checkSLOs: vi.fn().mockRejectedValue(new Error('Dashboard error'))
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/alerts');
      await GET(mockRequest);
      
      expect(recordBusinessMetric).toHaveBeenCalledWith('alerts_requests_total', 1, {
        status: 'error',
        error: 'Dashboard error'
      });
    });
  });
});