import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createIdempotencyService } from '../service';
import { withIdempotency } from '../middleware';
import { NextRequest, NextResponse } from 'next/server';

// Mock do Supabase para testes de integração
const mockSupabase = {
  from: (table: string) => ({
    select: () => ({
      eq: () => ({
        single: async () => {
          if (table === 'idempotency_keys') {
            return { data: null, error: null };
          }
          return { data: null, error: null };
        },
      }),
    }),
    insert: () => ({
      select: () => ({
        single: async () => ({
          data: { id: 'test-record-id' },
          error: null,
        }),
      }),
    }),
    delete: () => ({
      lt: async () => ({
        data: [{ id: 'expired-key-1' }, { id: 'expired-key-2' }],
        error: null,
      }),
    }),
  }),
};

// Mock do módulo de Supabase
vi.mock('@/lib/supabase', () => ({
  supabase: mockSupabase,
}));

describe('Idempotency Integration Tests', () => {
  let service: ReturnType<typeof createIdempotencyService>;

  beforeEach(() => {
    service = createIdempotencyService();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('End-to-End Scenarios', () => {
    it('should handle complete mission start flow with idempotency', async () => {
      const missionStartHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        // Simulate mission start logic
        const missionData = {
          id: 'mission-123',
          name: 'Test Mission',
          status: 'started',
          playerId: context.userId,
          timestamp: new Date().toISOString(),
        };
        
        return NextResponse.json({
          success: true,
          data: missionData,
        });
      });

      const middleware = withIdempotency(missionStartHandler, {
        service,
        endpoint: '/api/missions/start',
      });

      const idempotencyKey = 'mission-start-key-123';
      const userId = 'player-123';
      const requestBody = JSON.stringify({ missionId: 'mission-123' });

      // First request
      const request1 = new NextRequest('http://localhost:3000/api/missions/start', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      // Mock user authentication context
      const response1 = await middleware(request1);
      const data1 = await response1.json();

      expect(response1.status).toBe(200);
      expect(data1.success).toBe(true);
      expect(data1.data.id).toBe('mission-123');
      expect(missionStartHandler).toHaveBeenCalledTimes(1);

      // Second request with same idempotency key (should return cached response)
      const request2 = new NextRequest('http://localhost:3000/api/missions/start', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const response2 = await middleware(request2);
      const data2 = await response2.json();

      expect(response2.status).toBe(200);
      expect(data2).toEqual(data1); // Should return exact same response
      expect(missionStartHandler).toHaveBeenCalledTimes(1); // Handler not called again
    });

    it('should handle tournament join with proper error responses', async () => {
      const tournamentJoinHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        const body = await req.json();
        
        // Simulate tournament validation
        if (body.tournamentId === 'invalid-tournament') {
          return NextResponse.json(
            {
              type: 'about:blank',
              title: 'Not Found',
              status: 404,
              detail: 'Tournament not found',
              instance: req.url,
            },
            { status: 404 }
          );
        }

        return NextResponse.json({
          success: true,
          data: {
            tournamentId: body.tournamentId,
            playerId: context.userId,
            joinedAt: new Date().toISOString(),
          },
        });
      });

      const middleware = withIdempotency(tournamentJoinHandler, {
        service,
        endpoint: '/api/tournaments/join',
      });

      const idempotencyKey = 'tournament-join-key-456';
      const requestBody = JSON.stringify({ tournamentId: 'invalid-tournament' });

      const request = new NextRequest('http://localhost:3000/api/tournaments/join', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const response = await middleware(request);
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.title).toBe('Not Found');
      expect(data.detail).toBe('Tournament not found');
      expect(tournamentJoinHandler).toHaveBeenCalledTimes(1);

      // Second request should return same error response
      const request2 = new NextRequest('http://localhost:3000/api/tournaments/join', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const response2 = await middleware(request2);
      const data2 = await response2.json();

      expect(response2.status).toBe(404);
      expect(data2).toEqual(data);
      expect(tournamentJoinHandler).toHaveBeenCalledTimes(1); // Still only called once
    });

    it('should handle event participation with time-based validation', async () => {
      const eventJoinHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        const body = await req.json();
        
        // Simulate event time validation
        const now = new Date();
        const eventStart = new Date('2024-01-01T00:00:00Z');
        const eventEnd = new Date('2024-12-31T23:59:59Z');
        
        if (now < eventStart || now > eventEnd) {
          return NextResponse.json(
            {
              type: 'about:blank',
              title: 'Conflict',
              status: 409,
              detail: 'Event is outside participation period',
              instance: req.url,
            },
            { status: 409 }
          );
        }

        return NextResponse.json({
          success: true,
          data: {
            eventId: body.eventId,
            playerId: context.userId,
            joinedAt: now.toISOString(),
          },
        });
      });

      const middleware = withIdempotency(eventJoinHandler, {
        service,
        endpoint: '/api/events/join',
      });

      const idempotencyKey = 'event-join-key-789';
      const requestBody = JSON.stringify({ eventId: 'event-123' });

      const request = new NextRequest('http://localhost:3000/api/events/join', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const response = await middleware(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.eventId).toBe('event-123');
      expect(eventJoinHandler).toHaveBeenCalledTimes(1);
    });
  });

  describe('Edge Cases', () => {
    it('should handle concurrent requests with same idempotency key', async () => {
      const delayHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        // Simulate some processing time
        await new Promise(resolve => setTimeout(resolve, 100));
        return NextResponse.json({ success: true, timestamp: Date.now() });
      });

      const middleware = withIdempotency(delayHandler, {
        service,
        endpoint: '/api/test',
      });

      const idempotencyKey = 'concurrent-key-123';
      const requestBody = JSON.stringify({ test: 'concurrent' });

      // Send multiple concurrent requests
      const promises = Array.from({ length: 3 }, () => {
        const request = new NextRequest('http://localhost:3000/api/test', {
          method: 'POST',
          headers: {
            'Idempotency-Key': idempotencyKey,
            'Content-Type': 'application/json',
          },
          body: requestBody,
        });
        return middleware(request);
      });

      const responses = await Promise.all(promises);
      const dataList = await Promise.all(responses.map(r => r.json()));

      // All responses should be identical (same cached response)
      expect(dataList.every(data => data.success === true)).toBe(true);
      expect(new Set(dataList.map(data => data.timestamp)).size).toBe(1); // All timestamps should be identical
      expect(delayHandler).toHaveBeenCalledTimes(1); // Handler called only once despite concurrent requests
    });

    it('should handle malformed requests gracefully', async () => {
      const mockHandler = vi.fn(async (req: NextRequest, context: { userId: string }) => {
        return NextResponse.json({ success: true });
      });

      const middleware = withIdempotency(mockHandler, {
        service,
        endpoint: '/api/test',
      });

      // Request with invalid idempotency key
      const invalidRequest = new NextRequest('http://localhost:3000/api/test', {
        method: 'POST',
        headers: {
          'Idempotency-Key': '', // Empty key
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ test: 'data' }),
      });

      const response = await middleware(invalidRequest);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.title).toBe('Bad Request');
      expect(data.detail).toContain('Invalid idempotency key');
      expect(mockHandler).not