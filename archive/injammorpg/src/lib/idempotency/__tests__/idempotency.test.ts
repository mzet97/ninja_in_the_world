import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createIdempotencyService } from '../service';
import { withIdempotency } from '../middleware';
import { NextRequest, NextResponse } from 'next/server';

// Mock do Supabase
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => ({
            data: null,
            error: null,
          })),
        })),
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => ({
            data: { id: 'test-id' },
            error: null,
          })),
        })),
      })),
      delete: vi.fn(() => ({
        lt: vi.fn(() => ({
          data: [{ id: 'expired-key' }],
          error: null,
        })),
      })),
    })),
  },
}));

describe('Idempotency System', () => {
  let service: ReturnType<typeof createIdempotencyService>;

  beforeEach(() => {
    service = createIdempotencyService();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('IdempotencyService', () => {
    it('should store and retrieve responses correctly', async () => {
      const key = 'test-key-123';
      const userId = 'user-123';
      const method = 'POST';
      const endpoint = '/api/test';
      const bodyHash = 'abc123';
      const response = {
        status: 200,
        headers: { 'content-type': 'application/json' },
        body: { success: true },
      };

      // Store response
      await service.store(key, userId, method, endpoint, bodyHash, response);

      // Retrieve response
      const retrieved = await service.get(key, userId, method, endpoint, bodyHash);
      
      expect(retrieved).toBeDefined();
      expect(retrieved?.status).toBe(response.status);
      expect(retrieved?.headers).toEqual(response.headers);
      expect(retrieved?.body).toEqual(response.body);
    });

    it('should return null for non-existent keys', async () => {
      const result = await service.get('non-existent', 'user-123', 'POST', '/api/test', 'hash');
      expect(result).toBeNull();
    });

    it('should validate key format correctly', () => {
      expect(service.utils.isValidKey('valid-key-123')).toBe(true);
      expect(service.utils.isValidKey('')).toBe(false);
      expect(service.utils.isValidKey('a'.repeat(101))).toBe(false); // Too long
    });

    it('should generate consistent body hashes', () => {
      const body1 = { test: 'data', nested: { value: 123 } };
      const body2 = { test: 'data', nested: { value: 123 } };
      const body3 = { test: 'different' };

      const hash1 = service.utils.generateBodyHash(body1);
      const hash2 = service.utils.generateBodyHash(body2);
      const hash3 = service.utils.generateBodyHash(body3);

      expect(hash1).toBe(hash2); // Same content should produce same hash
      expect(hash1).not.toBe(hash3); // Different content should produce different hash
    });
  });

  describe('IdempotencyMiddleware', () => {
    it('should process new requests normally', async () => {
      const mockHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        return NextResponse.json({ success: true, data: 'test' });
      });

      const middleware = withIdempotency(mockHandler, {
        service,
        endpoint: '/api/test',
      });

      const request = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Idempotency-Key': 'test-key-123',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test: 'data' }),
      });

      const response = await middleware(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ success: true, data: 'test' });
      expect(mockHandler).toHaveBeenCalledTimes(1);
    });

    it('should return cached response for duplicate requests', async () => {
      const mockHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        return NextResponse.json({ success: true, timestamp: Date.now() });
      });

      const middleware = withIdempotency(mockHandler, {
        service,
        endpoint: '/api/test',
      });

      const requestBody = JSON.stringify({ test: 'data' });
      const idempotencyKey = 'duplicate-key-123';

      // First request
      const request1 = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const response1 = await middleware(request1);
      const data1 = await response1.json();

      // Second request with same key
      const request2 = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const response2 = await middleware(request2);
      const data2 = await response2.json();

      expect(response1.status).toBe(200);
      expect(response2.status).toBe(200);
      expect(data1).toEqual(data2); // Should return same cached response
      expect(mockHandler).toHaveBeenCalledTimes(1); // Handler called only once
    });

    it('should reject requests with different body but same idempotency key', async () => {
      const mockHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        return NextResponse.json({ success: true });
      });

      const middleware = withIdempotency(mockHandler, {
        service,
        endpoint: '/api/test',
      });

      const idempotencyKey = 'conflict-key-123';

      // First request
      const request1 = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: 'first' }),
      });

      await middleware(request1);

      // Second request with different body but same key
      const request2 = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: 'different' }),
      });

      const response2 = await middleware(request2);
      const data2 = await response2.json();

      expect(response2.status).toBe(409);
      expect(data2.title).toBe('Conflict');
      expect(data2.detail).toContain('Idempotency key used with different request');
    });

    it('should handle requests without idempotency key', async () => {
      const mockHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        return NextResponse.json({ success: true });
      });

      const middleware = withIdempotency(mockHandler, {
        service,
        endpoint: '/api/test',
      });

      const request = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test: 'data' }),
      });

      const response = await middleware(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ success: true });
      expect(mockHandler).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      const mockHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        return NextResponse.json({ success: true });
      });

      // Mock service to throw error
      vi.spyOn(service, 'get').mockRejectedValueOnce(new Error('Service error'));

      const middleware = withIdempotency(mockHandler, {
        service,
        endpoint: '/api/test',
      });

      const request = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Idempotency-Key': 'error-key-123',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test: 'data' }),
      });

      const response = await middleware(request);
      const data = await response.json();

      // Should fall back to normal processing
      expect(response.status).toBe(200);
      expect(data).toEqual({ success: true });
      expect(mockHandler).toHaveBeenCalledTimes(1);
    });

    it('should validate idempotency key format', async () => {
      const mockHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        return NextResponse.json({ success: true });
      });

      const middleware = withIdempotency(mockHandler, {
        service,
        endpoint: '/api/test',
      });

      const request = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Idempotency-Key': '', // Invalid key
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test: 'data' }),
      });

      const response = await middleware(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.title).toBe('Bad Request');
      expect(data.detail).toContain('Invalid idempotency key');
      expect(mockHandler).not.to