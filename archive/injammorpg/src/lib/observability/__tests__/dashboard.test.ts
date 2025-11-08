import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MonitoringDashboard } from '@/lib/observability/dashboard';

// Mock do console e logger
const mockConsole = {
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
};

global.console = mockConsole as any;

describe('Monitoring Dashboard', () => {
  let dashboard: MonitoringDashboard;

  beforeEach(() => {
    vi.clearAllMocks();
    dashboard = MonitoringDashboard.getInstance();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = MonitoringDashboard.getInstance();
      const instance2 = MonitoringDashboard.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('should initialize with default values', () => {
      expect(dashboard).toBeDefined();
      expect(dashboard).toBeInstanceOf(MonitoringDashboard);
    });
  });

  describe('Availability Tracking', () => {
    it('should record availability success', () => {
      expect(() => {
        dashboard.recordAvailability('health_check', true);
      }).not.toThrow();
    });

    it('should record availability failure', () => {
      expect(() => {
        dashboard.recordAvailability('health_check', false);
      }).not.toThrow();
    });

    it('should record availability with custom attributes', () => {
      expect(() => {
        dashboard.recordAvailability('api_endpoint', true, { endpoint: '/api/users' });
      }).not.toThrow();
    });
  });

  describe('Latency Tracking', () => {
    it('should record latency in milliseconds', () => {
      expect(() => {
        dashboard.recordLatency('api_request', 150);
      }).not.toThrow();
    });

    it('should record latency with custom attributes', () => {
      expect(() => {
        dashboard.recordLatency('database_query', 45, { query_type: 'SELECT' });
      }).not.toThrow();
    });

    it('should handle zero latency', () => {
      expect(() => {
        dashboard.recordLatency('cache_hit', 0);
      }).not.toThrow();
    });
  });

  describe('Error Rate Tracking', () => {
    it('should record errors', () => {
      expect(() => {
        dashboard.recordError('api_request', 'database_connection_failed');
      }).not.toThrow();
    });

    it('should record errors with custom attributes', () => {
      expect(() => {
        dashboard.recordError('user_registration', 'email_already_exists', { 
          email: 'test@example.com' 
        });
      }).not.toThrow();
    });
  });

  describe('Throughput Tracking', () => {
    it('should record throughput', () => {
      expect(() => {
        dashboard.recordThroughput('api_requests', 100);
      }).not.toThrow();
    });

    it('should record throughput with custom attributes', () => {
      expect(() => {
        dashboard.recordThroughput('user_logins', 25, { method: 'oauth' });
      }).not.toThrow();
    });
  });

  describe('Game-Specific Metrics', () => {
    it('should record player metrics', () => {
      expect(() => {
        dashboard.recordPlayerLogin('player123', 'google');
      }).not.toThrow();
    });

    it('should record mission completion', () => {
      expect(() => {
        dashboard.recordMissionCompleted('player123', 'mission456', 15000);
      }).not.toThrow();
    });

    it('should record level up events', () => {
      expect(() => {
        dashboard.recordLevelUp('player123', 5);
      }).not.toThrow();
    });

    it('should record combat events', () => {
      expect(() => {
        dashboard.recordCombat('player123', 'enemy123', 'victory', 5000);
      }).not.toThrow();
    });

    it('should record resource collection', () => {
      expect(() => {
        dashboard.recordResourceCollected('player123', 'gold', 100);
      }).not.toThrow();
    });
  });

  describe('SLO Checking', () => {
    it('should check availability SLO', () => {
      const result = dashboard.checkSLOs();
      
      expect(result).toBeDefined();
      expect(result.availability).toBeDefined();
      expect(result.availability.breached).toBe(false);
    });

    it('should check latency SLO', () => {
      const result = dashboard.checkSLOs();
      
      expect(result).toBeDefined();
      expect(result.latency).toBeDefined();
      expect(result.latency.breached).toBe(false);
    });

    it('should check error rate SLO', () => {
      const result = dashboard.checkSLOs();
      
      expect(result).toBeDefined();
      expect(result.errorRate).toBeDefined();
      expect(result.errorRate.breached).toBe(false);
    });
  });

  describe('Alert Generation', () => {
    it('should generate alerts without errors', () => {
      expect(() => {
        dashboard.generateAlerts();
      }).not.toThrow();
    });

    it('should generate alerts with custom thresholds', () => {
      expect(() => {
        dashboard.generateAlerts({
          availabilityThreshold: 0.95,
          latencyP95Threshold: 1000,
          errorRateThreshold: 0.05
        });
      }).not.toThrow();
    });
  });

  describe('Health Checks', () => {
    it('should perform health check', async () => {
      const result = await dashboard.healthCheck();
      
      expect(result).toBeDefined();
      expect(result.status).toMatch(/^(healthy|degraded|unhealthy)$/);
      expect(result.checks).toBeDefined();
      expect(Array.isArray(result.checks)).toBe(true);
    });

    it('should include timestamp in health check', async () => {
      const result = await dashboard.healthCheck();
      
      expect(result).toHaveProperty('timestamp');
      expect(typeof result.timestamp).toBe('string');
      expect(new Date(result.timestamp).getTime()).toBeGreaterThan(0);
    });

    it('should include version in health check', async () => {
      const result = await dashboard.healthCheck();
      
      expect(result).toHaveProperty('version');
      expect(typeof result.version).toBe('string');
    });
  });

  describe('Performance Metrics', () => {
    it('should record P95 latency', () => {
      expect(() => {
        dashboard.recordLatency('api_request', 95); // Valor baixo para P95
      }).not.toThrow();
    });

    it('should record P99 latency', () => {
      expect(() => {
        dashboard.recordLatency('api_request', 99); // Valor para P99
      }).not.toThrow();
    });

    it('should record throughput spikes', () => {
      expect(() => {
        dashboard.recordThroughput('api_requests', 1000); // Throughput alto
      }).not.toThrow();
    });
  });

  describe('Logging Integration', () => {
    it('should log metric recording', () => {
      const consoleSpy = vi.spyOn(console, 'log');
      
      dashboard.recordAvailability('test_service', true);
      
      expect(consoleSpy).toHaveBeenCalled();
      const logCall = consoleSpy.mock.calls.find(call => 
        call[0].includes('availability')
      );
      expect(logCall).toBeDefined();
    });

    it('should log alert generation', () => {
      const consoleSpy = vi.spyOn(console, 'log');
      
      dashboard.generateAlerts();
      
      expect(consoleSpy).toHaveBeenCalled();
      const logCall = consoleSpy.mock.calls.find(call => 
        call[0].includes('alerts')
      );
      expect(logCall).toBeDefined();
    });

    it('should log health check results', async () => {
      const consoleSpy = vi.spyOn(console, 'log');
      
      await dashboard.healthCheck();
      
      expect(consoleSpy).toHaveBeenCalled();
      const logCall = consoleSpy.mock.calls.find(call => 
        call[0].includes('health')
      );
      expect(logCall).toBeDefined();
    });
  });

  describe('Concurrent Operations', () => {
    it('should handle concurrent metric recording', async () => {
      const promises = [];
      
      for (let i = 0; i < 10; i++) {
        promises.push(
          dashboard.recordLatency('concurrent_test', i * 10),
          dashboard.recordThroughput('concurrent_test', i),
          dashboard.recordError('concurrent_test', `error_${i}`)
        );
      }
      
      await Promise.all(promises);
      
      // Se não lançou erro, o teste passa
      expect(true).toBe(true);
    });

    it('should handle rapid successive calls', () => {
      for (let i = 0; i < 100; i++) {
        dashboard.recordAvailability('rapid_test', i % 2 === 0);
      }
      
      // Se não lançou erro, o teste passa
      expect(true).toBe(true);
    });
  });
});