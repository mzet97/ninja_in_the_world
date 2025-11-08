import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

// Mock do Supabase
const mockSupabase = {
  from: vi.fn((table: string) => {
    if (table === 'usuarios') {
      return {
        select: () => ({
          eq: () => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'user-123', energia: 100, vida: 100, nivel: 5 },
              error: null,
            }),
          }),
        }),
        update: () => ({
          eq: () => ({
            single: vi.fn().mockResolvedValue({ data: {}, error: null }),
          }),
        }),
      };
    }
    if (table === 'combates') {
      return {
        insert: () => ({
          select: () => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'combat-123', timestamp: new Date().toISOString() },
              error: null,
            }),
          }),
        }),
      };
    }
    return { select: () => ({ eq: () => ({ single: vi.fn() }) }) };
  }),
};

// Mock do módulo de Supabase
vi.mock('@/lib/supabase', () => ({
  supabase: mockSupabase,
}));

// Mock do middleware de idempotência
vi.mock('@/lib/idempotency', () => ({
  withIdempotency: (handler: any) => handler,
}));

describe('Combat Attack Endpoint', () => {
  let attackHandler: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    // Import the handler dynamically to get the mocked version
    const module = await import('@/app/api/combat/attack/route');
    attackHandler = module.POST;
  });

  it('should handle successful attack with idempotency', async () => {
    const requestBody = JSON.stringify({
      targetId: 'target-456',
      attackType: 'ninjutsu',
      power: 25,
    });

    const request = new NextRequest('http://localhost:3000/api/combat/attack', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': 'user-123',
      },
      body: requestBody,
    });

    const response = await attackHandler(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.attackId).toBe('combat-123');
    expect(data.data.attackerId).toBe('user-123');
    expect(data.data.targetId).toBe('target-456');
    expect(data.data.attackType).toBe('ninjutsu');
  });

  it('should validate required fields', async () => {
    const requestBody = JSON.stringify({
      targetId: '', // Missing targetId
      attackType: 'ninjutsu',
      // Missing power
    });

    const request = new NextRequest('http://localhost:3000/api/combat/attack', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': 'user-123',
      },
      body: requestBody,
    });

    const response = await attackHandler(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.title).toBe('Validation Failed');
    expect(data.errors).toBeDefined();
  });

  it('should validate attack type', async () => {
    const requestBody = JSON.stringify({
      targetId: 'target-456',
      attackType: 'invalid-type', // Invalid attack type
      power: 25,
    });

    const request = new NextRequest('http://localhost:3000/api/combat/attack', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': 'user-123',
      },
      body: requestBody,
    });

    const response = await attackHandler(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.title).toBe('Validation Failed');
    expect(data.errors.attackType).toContain('Must be one of: physical, ninjutsu, genjutsu, taijutsu');
  });

  it('should check for sufficient energy', async () => {
    // Mock user with low energy
    mockSupabase.from = vi.fn().mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          single: vi.fn().mockResolvedValue({
            data: { id: 'user-123', energia: 10, vida: 100, nivel: 5 }, // Low energy
            error: null,
          }),
        }),
      }),
    });

    const requestBody = JSON.stringify({
      targetId: 'target-456',
      attackType: 'ninjutsu',
      power: 25, // Requires more energy than available
    });

    const request = new NextRequest('http://localhost:3000/api/combat/attack', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': 'user-123',
      },
      body: requestBody,
    });

    const response = await attackHandler(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.title).toBe('Insufficient Energy');
    expect(data.detail).toContain('Not enough energy');
  });

  it('should handle missing user ID', async () => {
    const requestBody = JSON.stringify({
      targetId: 'target-456',
      attackType: 'ninjutsu',
      power: 25,
    });

    const request = new NextRequest('http://localhost:3000/api/combat/attack', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Missing X-User-Id header
      },
      body: requestBody,
    });

    const response = await attackHandler(request);
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data.title).toBe('Unauthorized');
    expect(data.detail).toContain('User ID is required');
  });

  it('should handle target not found', async () => {
    // Mock target not found
    mockSupabase.from = vi.fn()
      .mockReturnValueOnce({
        select: () => ({
          eq: () => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'user-123', energia: 100, vida: 100, nivel: 5 },
              error: null,
            }),
          }),
        }),
      })
      .mockReturnValueOnce({
        select: () => ({
          eq: () => ({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { message: 'Target not found' },
            }),
          }),
        }),
      });

    const requestBody = JSON.stringify({
      targetId: 'non-existent-target',
      attackType: 'ninjutsu',
      power: 25,
    });

    const request = new NextRequest('http://localhost:3000/api/combat/attack', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': 'user-123',
      },
      body: requestBody,
    });

    const response = await attackHandler(request);
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.title).toBe('Not Found');
    expect(data.detail).toContain('Target not found');
  });

  it('should calculate damage correctly with level difference', async () => {
    // Mock attacker with higher level
    mockSupabase.from = vi.fn()
      .mockReturnValueOnce({
        select: () => ({
          eq: () => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'user-123', energia: 100, vida: 100, nivel: 10 }, // Higher level
              error: null,
            }),
          }),
        }),
      })
      .mockReturnValueOnce({
        select: () => ({
          eq: () => ({
            single: vi.fn().mockResolvedValue({
              data: { id: 'target-456', vida: 100, nivel: 5 }, // Lower level
              error: null,
            }),
          }),
        }),
      });

    const requestBody = JSON.stringify({
      targetId: 'target-456',
      attackType: 'ninjutsu',
      power: 30,
    });

    const request = new NextRequest('http://localhost:3000/api/combat/attack', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': 'user-123',
      },
      body: requestBody,
    });

    const response = await attackHandler(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    // Level difference: 10 - 5 = 5, damage multiplier: 1 + (5 * 0.1) = 1.5
    // Final damage: 30 * 1.5 = 45
    expect(data.data.damage).toBe(45);
  });
});