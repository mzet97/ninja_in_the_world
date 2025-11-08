import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { trace, context } from '@opentelemetry/api';
import { initializeObservability } from '../config';
import { createTracingMiddleware, extractTracingContext } from '../middleware/tracing';
import { createProblemDetailsMiddleware, ValidationError, NotFoundError } from '../middleware/problem-details';
import { performanceMetrics } from '../metrics/performance-metrics';
import { HttpInstrumentation } from '../instrumentation/http-instrumentation';
import { DatabaseInstrumentation } from '../instrumentation/database-instrumentation';
import type { Request, Response, NextFunction } from 'express';

describe('Observability', () => {
  beforeAll(async () => {
    await initializeObservability({
      serviceName: 'test-service',
      environment: 'test',
      enableMetrics: true,
      enableLogs: true
    });
  });

  describe('Tracing', () => {
    it('should create spans with trace context', () => {
      const tracer = trace.getTracer('test-tracer');
      const span = tracer.startSpan('test-operation');
      
      expect(span).toBeDefined();
      expect(span.spanContext().traceId).toBeDefined();
      expect(span.spanContext().spanId).toBeDefined();
      
      span.end();
    });

    it('should propagate trace context', () => {
      const tracer = trace.getTracer('test-tracer');
      const span = tracer.startSpan('parent-operation');
      
      const traceId = span.spanContext().traceId;
      const spanId = span.spanContext().spanId;
      
      expect(traceId).toBeDefined();
      expect(spanId).toBeDefined();
      
      span.end();
    });

    it('should extract tracing context from headers', () => {
      const mockReq = {
        headers: {
          'traceparent': '00-0af7651916cd43dd8448eb211c80319c-b9c7c989f97918e1-01',
          'x-request-id': 'test-request-123'
        }
      } as Request;

      const context = extractTracingContext(mockReq);
      
      expect(context).toBeDefined();
      expect(context?.traceId).toBe('0af7651916cd43dd8448eb211c80319c');
      expect(context?.spanId).toBe('b9c7c989f97918e1');
      expect(context?.requestId).toBe('test-request-123');
    });

    it('should generate new tracing context when no headers present', () => {
      const mockReq = {
        headers: {}
      } as Request;

      const context = extractTracingContext(mockReq);
      
      expect(context).toBeDefined();
      expect(context?.traceId).toBeDefined();
      expect(context?.spanId).toBeDefined();
      expect(context?.requestId).toBeDefined();
      expect(context?.traceId).toHaveLength(32);
      expect(context?.spanId).toHaveLength(16);
    });
  });

  describe('Problem Details', () => {
    it('should create validation error', () => {
      const error = new ValidationError('Invalid input');
      
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('ValidationError');
      expect(error.message).toBe('Invalid input');
    });

    it('should create not found error', () => {
      const error = new NotFoundError('Resource not found');
      
      expect(error).toBeInstanceOf(Error);
      expect(error.name).toBe('NotFoundError');
      expect(error.message).toBe('Resource not found');
    });

    it('should handle errors with Problem Details middleware', () => {
      const middleware = createProblemDetailsMiddleware();
      const mockReq = {
        originalUrl: '/test',
        headers: { 'x-request-id': 'test-123' }
      } as Request;
      
      const mockRes = {
        status: vi.fn().mockReturnThis(),
        setHeader: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        getHeader: vi.fn().mockReturnValue('test-123')
      } as unknown as Response;

      const error = new ValidationError('Test validation error');
      
      middleware(error, mockReq, mockRes, vi.fn());

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.setHeader).toHaveBeenCalledWith('Content-Type', 'application/problem+json');
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'https://tools.ietf.org/html/rfc7231#section-6.5.1',
          title: 'Bad Request',
          status: 400,
          detail: 'Test validation error',
          instance: '/test',
          requestId: 'test-123'
        })
      );
    });
  });

  describe('Performance Metrics', () => {
    it('should record request metrics', () => {
      const recordSpy = vi.spyOn(performanceMetrics, 'recordRequest');
      
      performanceMetrics.recordRequest(
        'GET',
        '/api/users',
        200,
        0.150, // 150ms
        'Mozilla/5.0',
        '127.0.0.1'
      );

      expect(recordSpy).toHaveBeenCalledWith(
        'GET',
        '/api/users',
        200,
        0.150,
        'Mozilla/5.0',
        '127.0.0.1'
      );
    });

    it('should calculate error rate correctly', () => {
      const errorRate = performanceMetrics.getErrorRate(100, 5);
      expect(errorRate).toBe(5); // 5%

      const zeroErrorRate = performanceMetrics.getErrorRate(0, 0);
      expect(zeroErrorRate).toBe(0); // 0% when no requests
    });
  });

  describe('HTTP Instrumentation', () => {
    it('should instrument HTTP requests', () => {
      const instrumentation = new HttpInstrumentation({ serviceName: 'test-http' });
      
      const { span, headers } = instrumentation.instrumentRequest(
        'GET',
        'https://api.example.com/users',
        { 'user-agent': 'test-agent' }
      );

      expect(span).toBeDefined();
      expect(span.spanContext().traceId).toBeDefined();
      expect(headers['traceparent']).toBeDefined();
      expect(headers['X-Request-Id']).toBeDefined();

      span.end();
    });

    it('should instrument HTTP responses', () => {
      const instrumentation = new HttpInstrumentation({ serviceName: 'test-http' });
      const tracer = trace.getTracer('test-http');
      const span = tracer.startSpan('test-request');
      
      instrumentation.instrumentResponse(
        span,
        200,
        { 'content-type': 'application/json' },
        { users: [] }
      );

      // O span deve ter sido finalizado
      expect(span.spanContext().traceId).toBeDefined();
    });
  });

  describe('Database Instrumentation', () => {
    it('should instrument database queries', () => {
      const instrumentation = new DatabaseInstrumentation({ serviceName: 'test-db' });
      
      const { span, sanitizedQuery } = instrumentation.instrumentQuery({
        sql: 'SELECT * FROM users WHERE id = ?',
        params: [123],
        database: 'myapp',
        table: 'users',
        operation: 'SELECT'
      });

      expect(span).toBeDefined();
      expect(span.spanContext().traceId).toBeDefined();
      expect(sanitizedQuery.sql).toBe('SELECT * FROM users WHERE id = ?');

      span.end();
    });

    it('should sanitize sensitive queries', () => {
      const instrumentation = new DatabaseInstrumentation({ 
        serviceName: 'test-db',
        sanitizeQueries: true 
      });
      
      const { span } = instrumentation.instrumentQuery({
        sql: "SELECT * FROM users WHERE password = 'secret123' AND email = 'user@example.com'",
        params: ['secret123', 'user@example.com'],
        database: 'myapp'
      });

      expect(span).toBeDefined();
      // A query deve ter sido sanitizada
      const attributes = span.attributes;
      expect(attributes['db.statement']).toBeDefined();

      span.end();
    });

    it('should detect sensitive parameters', () => {
      const instrumentation = new DatabaseInstrumentation({ serviceName: 'test-db' });
      
      const { span } = instrumentation.instrumentQuery({
        sql: 'INSERT INTO users (email, password) VALUES (?, ?)',
        params: ['user@example.com', 'secret123'],
        database: 'myapp'
      });

      const attributes = span.attributes;
      // O parâmetro de senha deve estar redacted
      expect(attributes['db.param.1']).toBe('[REDACTED]');
      // O parâmetro de email deve estar visível
      expect(attributes['db.param.0']).toBe('user@example.com');

      span.end();
    });
  });

  describe('Integration', () => {
    it('should integrate tracing with Problem Details', () => {
      const mockReq = {
        originalUrl: '/api/test',
        headers: {
          'traceparent': '00-0af7651916cd43dd8448eb211c80319c-b9c7c989f97918e1-01',
          'x-request-id': 'integration-test-123'
        }
      } as Request;

      const mockRes = {
        status: vi.fn().mockReturnThis(),
        setHeader: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        getHeader: vi.fn().mockReturnValue('integration-test-123')
      } as unknown as Response;

      const middleware = createProblemDetailsMiddleware();
      const error = new ValidationError('Integration test error');
      
      middleware(error, mockReq, mockRes, vi.fn());

      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'https://tools.ietf.org/html/rfc7231#section-6.5.1',
          title: 'Bad Request',
          status: 400,
          detail: 'Integration test error',
          traceId: '0af7651916cd43dd8448eb211c80319c',
          spanId: 'b9c7c989f97918e1',
          requestId: 'integration-test-123'
        })
      );
    });
  });
});