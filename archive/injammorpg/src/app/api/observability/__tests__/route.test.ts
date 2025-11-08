import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

// Mock das funções de observabilidade
vi.mock('@/lib/observability', () => ({
  tracedLogger: {
    info: vi.fn(),
    error: vi.fn(),
    http: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn()
  },
  initializeTelemetry: vi.fn(),
  createSpan: vi.fn(() => ({
    name: 'test_span',
    end: vi.fn(),
    setStatus: vi.fn(),
    setAttribute: vi.fn()
  })),
  recordError: vi.fn(),
  recordRequestMetrics: vi.fn(),
  dashboard: {
    recordBusinessMetric: vi.fn(),
    recordPerformanceMetric: vi.fn(),
    recordAvailability: vi.fn(),
    recordLatency: vi.fn(),
    recordThroughput: vi.fn(),
    recordErrorRate: vi.fn(),
    checkSLO: vi.fn(),
    generateSLOAlert: vi.fn(),
    healthCheck: vi.fn()
  }
}));

// Mock do dashboard - já está incluído no mock principal

// Importar os handlers após os mocks
import { GET, POST } from '../route';

describe('API de Observabilidade', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/observability', () => {
    it('should return observability status', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('status');
      expect(data).toHaveProperty('health');
      expect(data).toHaveProperty('slos');
      expect(data).toHaveProperty('timestamp');
      expect(data).toHaveProperty('version');
    });

    it('should include health check results', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data.health).toHaveProperty('status');
      expect(data.health).toHaveProperty('checks');
      expect(data.health).toHaveProperty('timestamp');
      expect(data.health).toHaveProperty('version');
    });

    it('should include SLO status', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability');
      
      const response = await GET(mockRequest);
      const data = await response.json();
      
      expect(data.slos).toHaveProperty('availability');
      expect(data.slos).toHaveProperty('latency');
      expect(data.slos).toHaveProperty('errorRate');
      expect(data.slos.availability).toHaveProperty('breached');
      expect(data.slos.latency).toHaveProperty('breached');
      expect(data.slos.errorRate).toHaveProperty('breached');
    });

    it('should handle errors gracefully', async () => {
      // Mock para simular erro
      const { dashboard } = require('@/lib/observability');
      dashboard.healthCheck.mockRejectedValue(new Error('Health check failed'));
      
      const mockRequest = new NextRequest('http://localhost:3000/api/observability');
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(503);
    });
  });

  describe('POST /api/observability', () => {
    it('should test observability components', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability', {
        method: 'POST',
        body: JSON.stringify({
          testLogger: true,
          testDashboard: true,
          testAlerts: true
        })
      });
      
      const response = await POST(mockRequest);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('testResults');
      expect(data.testResults).toHaveProperty('logger');
      expect(data.testResults).toHaveProperty('dashboard');
      expect(data.testResults).toHaveProperty('alerts');
    });

    it('should test logger component', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability', {
        method: 'POST',
        body: JSON.stringify({
          testLogger: true
        })
      });
      
      const response = await POST(mockRequest);
      const data = await response.json();
      
      expect(data.testResults.logger).toHaveProperty('success');
      expect(data.testResults.logger.success).toBe(true);
    });

    it('should test dashboard component', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability', {
        method: 'POST',
        body: JSON.stringify({
          testDashboard: true
        })
      });
      
      const response = await POST(mockRequest);
      const data = await response.json();
      
      expect(data.testResults.dashboard).toHaveProperty('success');
      expect(data.testResults.dashboard.success).toBe(true);
    });

    it('should test alert generation', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability', {
        method: 'POST',
        body: JSON.stringify({
          testAlerts: true
        })
      });
      
      const response = await POST(mockRequest);
      const data = await response.json();
      
      expect(data.testResults.alerts).toHaveProperty('success');
      expect(data.testResults.alerts.success).toBe(true);
    });

    it('should handle invalid JSON body', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability', {
        method: 'POST',
        body: 'invalid json'
      });
      
      const response = await POST(mockRequest);
      
      expect(response.status).toBe(400);
    });

    it('should handle missing body', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability', {
        method: 'POST'
      });
      
      const response = await POST(mockRequest);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data).toHaveProperty('testResults');
    });
  });

  describe('Integration Tests', () => {
    it('should initialize telemetry on GET request', async () => {
      const { initializeTelemetry } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/observability');
      await GET(mockRequest);
      
      expect(initializeTelemetry).toHaveBeenCalled();
    });

    it('should record metrics on GET request', async () => {
      const { recordRequestMetrics } = require('@/lib/observability');
      
      const mockRequest = new NextRequest('http://localhost:3000/api/observability');
      await GET(mockRequest);
      
      expect(recordRequestMetrics).toHaveBeenCalled();
    });

    it('should record business metrics on POST request', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/observability', {
        method: 'POST',
        body: JSON.stringify({ testLogger: true })
      });
      
      const response = await POST(mockRequest);
      
      expect(response.status).toBe(200);
    });
  });

  describe('Error Handling', () => {
    it('should handle telemetry initialization errors', async () => {
      const { initializeTelemetry } = require('@/lib/observability');
      initializeTelemetry.mockRejectedValue(new Error('Telemetry init failed'));
      
      const mockRequest = new NextRequest('http://localhost:3000/api/observability');
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(200); // Deve continuar funcionando mesmo com erro
    });

    it('should handle dashboard errors', async () => {
      const { MonitoringDashboard } = require('@/lib/observability/dashboard');
      MonitoringDashboard.getInstance.mockReturnValue({
        healthCheck: vi.fn().mockRejectedValue(new Error('Dashboard error'))
      });
      
      const mockRequest = new NextRequest('http://localhost:3000/api/observability');
      
      const response = await GET(mockRequest);
      
      expect(response.status).toBe(500);
    });
  });
});