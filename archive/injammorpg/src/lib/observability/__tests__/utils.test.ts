import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request } from 'express';
import { 
  generateRequestId, 
  getCurrentTraceId, 
  getCurrentSpanId, 
  createTraceparentHeader, 
  parseTraceparentHeader,
  addTracingToError,
  extractTracingInfo,
  formatDuration,
  createStructuredLog
} from '@/lib/observability/utils';

describe('Observability Utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateRequestId', () => {
    it('should generate valid UUID v4', () => {
      const requestId = generateRequestId();
      
      expect(requestId).toBeDefined();
      expect(requestId).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i);
    });

    it('should generate unique IDs', () => {
      const id1 = generateRequestId();
      const id2 = generateRequestId();
      
      expect(id1).not.toBe(id2);
    });
  });

  describe('getCurrentTraceId', () => {
    it('should return trace ID or undefined', () => {
      const traceId = getCurrentTraceId();
      
      // Pode ser undefined se não houver contexto de tracing ativo
      expect(traceId === undefined || typeof traceId === 'string').toBe(true);
    });
  });

  describe('getCurrentSpanId', () => {
    it('should return span ID or undefined', () => {
      const spanId = getCurrentSpanId();
      
      // Pode ser undefined se não houver contexto de tracing ativo
      expect(spanId === undefined || typeof spanId === 'string').toBe(true);
    });
  });

  describe('createTraceparentHeader', () => {
    it('should create valid traceparent header', () => {
      const traceId = '0af7651916cd43dd8448eb211c80319c';
      const spanId = 'b7ad6b7169203331';
      const sampled = true;
      
      const header = createTraceparentHeader(traceId, spanId, sampled);
      
      expect(header).toBe('00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01');
    });

    it('should handle sampled = false', () => {
      const traceId = '0af7651916cd43dd8448eb211c80319c';
      const spanId = 'b7ad6b7169203331';
      const sampled = false;
      
      const header = createTraceparentHeader(traceId, spanId, sampled);
      
      expect(header).toBe('00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-00');
    });
  });

  describe('parseTraceparentHeader', () => {
    it('should parse valid traceparent header', () => {
      const header = '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01';
      
      const result = parseTraceparentHeader(header);
      
      expect(result).toEqual({
        version: '00',
        traceId: '0af7651916cd43dd8448eb211c80319c',
        spanId: 'b7ad6b7169203331',
        sampled: true
      });
    });

    it('should return null for invalid header', () => {
      const invalidHeader = 'invalid-header';
      
      const result = parseTraceparentHeader(invalidHeader);
      
      expect(result).toBeNull();
    });

    it('should return null for malformed header', () => {
      const malformedHeader = '00-123-456-78';
      
      const result = parseTraceparentHeader(malformedHeader);
      
      expect(result).toBeNull();
    });
  });

  describe('addTracingToError', () => {
    it('should add tracing information to error', () => {
      const error = new Error('Test error');
      const traceId = 'test-trace-id';
      const spanId = 'test-span-id';
      
      const result = addTracingToError(error, traceId, spanId);
      
      expect(result).toBe(error);
      expect((error as any).traceId).toBe(traceId);
      expect((error as any).spanId).toBe(spanId);
    });

    it('should handle errors without existing tracing info', () => {
      const error = new Error('Test error');
      
      const result = addTracingToError(error);
      
      expect(result).toBe(error);
    });
  });

  describe('extractTracingInfo', () => {
    it('should extract tracing info from request headers', () => {
      const mockRequest = {
        headers: {
          'traceparent': '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
          'x-request-id': 'test-request-id'
        }
      } as Request;
      
      const result = extractTracingInfo(mockRequest);
      
      expect(result).toEqual({
        traceId: '0af7651916cd43dd8448eb211c80319c',
        spanId: 'b7ad6b7169203331',
        requestId: 'test-request-id'
      });
    });

    it('should handle missing headers', () => {
      const mockRequest = {
        headers: {}
      } as Request;
      
      const result = extractTracingInfo(mockRequest);
      
      expect(result).toEqual({
        traceId: undefined,
        spanId: undefined,
        requestId: undefined
      });
    });

    it('should handle invalid traceparent header', () => {
      const mockRequest = {
        headers: {
          'traceparent': 'invalid-header',
          'x-request-id': 'test-request-id'
        }
      } as Request;
      
      const result = extractTracingInfo(mockRequest);
      
      expect(result).toEqual({
        traceId: undefined,
        spanId: undefined,
        requestId: 'test-request-id'
      });
    });
  });

  describe('formatDuration', () => {
    it('should format duration in milliseconds', () => {
      const duration = 1500; // 1.5 segundos
      
      const result = formatDuration(duration);
      
      expect(result).toBe('1500ms');
    });

    it('should format zero duration', () => {
      const duration = 0;
      
      const result = formatDuration(duration);
      
      expect(result).toBe('0ms');
    });

    it('should format negative duration', () => {
      const duration = -100;
      
      const result = formatDuration(duration);
      
      expect(result).toBe('-100ms');
    });
  });

  describe('createStructuredLog', () => {
    it('should create structured log object', () => {
      const level = 'INFO';
      const message = 'Test message';
      const context = { operation: 'test', userId: '123' };
      
      const result = createStructuredLog(level, message, context);
      
      expect(result).toHaveProperty('timestamp');
      expect(result.level).toBe(level);
      expect(result.message).toBe(message);
      expect(result.context).toEqual(context);
      expect(result).toHaveProperty('traceId');
      expect(result).toHaveProperty('spanId');
    });

    it('should include tracing information when available', () => {
      const level = 'ERROR';
      const message = 'Test error';
      const error = new Error('Test error');
      
      const result = createStructuredLog(level, message, { error });
      
      expect(result).toHaveProperty('timestamp');
      expect(result.level).toBe(level);
      expect(result.message).toBe(message);
      expect(result.context).toHaveProperty('error');
      expect(result).toHaveProperty('traceId');
      expect(result).toHaveProperty('spanId');
    });

    it('should handle empty context', () => {
      const level = 'INFO';
      const message = 'Simple message';
      
      const result = createStructuredLog(level, message);
      
      expect(result).toHaveProperty('timestamp');
      expect(result.level).toBe(level);
      expect(result.message).toBe(message);
      expect(result.context).toEqual({});
    });
  });

  describe('Integration', () => {
    it('should work together - traceparent round trip', () => {
      const traceId = '0af7651916cd43dd8448eb211c80319c';
      const spanId = 'b7ad6b7169203331';
      const sampled = true;
      
      // Criar header
      const header = createTraceparentHeader(traceId, spanId, sampled);
      
      // Parsear header
      const parsed = parseTraceparentHeader(header);
      
      expect(parsed).toEqual({
        version: '00',
        traceId,
        spanId,
        sampled
      });
    });

    it('should integrate with request extraction', () => {
      const mockRequest = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'traceparent': '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
          'X-Request-Id': 'test-request-id'
        }
      });
      
      const tracingInfo = extractTracingInfo(mockRequest);
      const structuredLog = createStructuredLog('INFO', 'Test message', tracingInfo);
      
      expect(structuredLog.context).toHaveProperty('traceId', '0af7651916cd43dd8448eb211c80319c');
      expect(structuredLog.context).toHaveProperty('spanId', 'b7ad6b7169203331');
      expect(structuredLog.context).toHaveProperty('requestId', 'test-request-id');
    });
  });
});