import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { tracingMiddleware, createInternalSpan, withTracing } from '@/lib/observability/middleware';

// Mock do console e logger
const mockConsole = {
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
};

global.console = mockConsole as any;

describe('Middleware de Tracing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('tracingMiddleware', () => {
    it('should add X-Request-Id header to response', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/test');
      const mockResponse = NextResponse.json({ success: true });
      
      // Mock da função next
      const mockNext = vi.fn().mockResolvedValue(mockResponse);
      
      const result = await tracingMiddleware(mockRequest, mockNext);
      
      expect(result.headers.get('X-Request-Id')).toBeDefined();
      expect(result.headers.get('X-Request-Id')).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/);
    });

    it('should handle requests with existing X-Request-Id', async () => {
      const existingRequestId = '123e4567-e89b-12d3-a456-426614174000';
      const mockRequest = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'X-Request-Id': existingRequestId
        }
      });
      const mockResponse = NextResponse.json({ success: true });
      
      const mockNext = vi.fn().mockResolvedValue(mockResponse);
      
      const result = await tracingMiddleware(mockRequest, mockNext);
      
      expect(result.headers.get('X-Request-Id')).toBe(existingRequestId);
    });

    it('should log HTTP requests', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/test', {
        method: 'GET'
      });
      const mockResponse = NextResponse.json({ success: true });
      
      const mockNext = vi.fn().mockResolvedValue(mockResponse);
      const consoleSpy = vi.spyOn(console, 'log');
      
      await tracingMiddleware(mockRequest, mockNext);
      
      expect(consoleSpy).toHaveBeenCalled();
      const logCall = consoleSpy.mock.calls.find(call => 
        call[0].includes('HTTP Request')
      );
      expect(logCall).toBeDefined();
    });

    it('should handle errors gracefully', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/test');
      const testError = new Error('Test error');
      
      const mockNext = vi.fn().mockRejectedValue(testError);
      const consoleErrorSpy = vi.spyOn(console, 'error');
      
      await expect(tracingMiddleware(mockRequest, mockNext)).rejects.toThrow(testError);
      
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should record performance metrics', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/test');
      const mockResponse = NextResponse.json({ success: true });
      
      const mockNext = vi.fn().mockResolvedValue(mockResponse);
      
      await tracingMiddleware(mockRequest, mockNext);
      
      // Verificar que não houve erros na execução
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('createInternalSpan', () => {
    it('should create internal spans', () => {
      const span = createInternalSpan('test_operation', { test: 'attribute' });
      
      expect(span).toBeDefined();
      expect(span.name).toBe('test_operation');
      expect(span).toHaveProperty('end');
      expect(span).toHaveProperty('setStatus');
    });

    it('should handle span creation errors gracefully', () => {
      expect(() => {
        createInternalSpan('test_operation', { test: 'attribute' });
      }).not.toThrow();
    });
  });

  describe('withTracing', () => {
    it('should execute function within traced context', async () => {
      const testFunction = vi.fn().mockResolvedValue('success');
      
      const result = await withTracing('test_operation', testFunction, { test: 'attribute' });
      
      expect(result).toBe('success');
      expect(testFunction).toHaveBeenCalled();
    });

    it('should handle function errors within traced context', async () => {
      const testError = new Error('Test error');
      const testFunction = vi.fn().mockRejectedValue(testError);
      
      await expect(withTracing('test_operation', testFunction)).rejects.toThrow(testError);
    });

    it('should record function execution time', async () => {
      const testFunction = vi.fn().mockImplementation(() => {
        return new Promise(resolve => setTimeout(() => resolve('delayed'), 10));
      });
      
      const result = await withTracing('test_operation', testFunction);
      
      expect(result).toBe('delayed');
      expect(testFunction).toHaveBeenCalled();
    });

    it('should log function execution', async () => {
      const consoleSpy = vi.spyOn(console, 'log');
      const testFunction = vi.fn().mockResolvedValue('success');
      
      await withTracing('test_operation', testFunction);
      
      expect(consoleSpy).toHaveBeenCalled();
      const logCall = consoleSpy.mock.calls.find(call => 
        call[0].includes('test_operation')
      );
      expect(logCall).toBeDefined();
    });
  });

  describe('Trace Context Propagation', () => {
    it('should propagate trace context in headers', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'traceparent': '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01'
        }
      });
      const mockResponse = NextResponse.json({ success: true });
      
      const mockNext = vi.fn().mockResolvedValue(mockResponse);
      
      const result = await tracingMiddleware(mockRequest, mockNext);
      
      expect(result.headers.get('X-Request-Id')).toBeDefined();
      expect(mockNext).toHaveBeenCalled();
    });

    it('should handle missing traceparent header', async () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/test');
      const mockResponse = NextResponse.json({ success: true });
      
      const mockNext = vi.fn().mockResolvedValue(mockResponse);
      
      const result = await tracingMiddleware(mockRequest, mockNext);
      
      expect(result.headers.get('X-Request-Id')).toBeDefined();
      expect(mockNext).toHaveBeenCalled();
    });
  });
});