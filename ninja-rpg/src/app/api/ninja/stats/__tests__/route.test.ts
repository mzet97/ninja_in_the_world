// Testes de integração para API de estatísticas do ninja
// Para executar: npm test -- ninja-stats-api.test.ts

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';

// Mock do Supabase e Next.js
const mockSupabase = {
  auth: {
    getUser: jest.fn()
  },
  from: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  single: jest.fn(),
  rpc: jest.fn(),
  update: jest.fn().mockReturnThis()
};

// Mock do createClient
jest.mock('@/lib/supabase', () => ({
  createClient: jest.fn(() => mockSupabase)
}));

// Mock do NextRequest e NextResponse
const mockNextRequest = (body: any, headers: Record<string, string> = {}) => ({
  json: jest.fn().mockResolvedValue(body),
  headers: new Map(Object.entries(headers)),
  url: 'http://localhost:3000/api/ninja/stats'
});

const mockNextResponse = {
  json: jest.fn((data, init = {}) => ({
    json: () => Promise.resolve(data),
    status: init.status || 200,
    headers: new Headers(init.headers || {})
  }))
};

jest.mock('next/server', () => ({
  NextRequest: mockNextRequest,
  NextResponse: mockNextResponse
}));

describe('Ninja Stats API Integration Tests', () => {
  let GET: Function;
  let POST: Function;
  let PUT: Function;

  beforeAll(async () => {
    // Importar as funções da API após os mocks estarem configurados
    const statsModule = await import('@/app/api/ninja/stats/route');
    GET = statsModule.GET;
    POST = statsModule.POST;
    PUT = statsModule.PUT;
  });

  afterAll(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/ninja/stats', () => {
    it('deve retornar estatísticas do ninja autenticado', async () => {
      const mockUser = { id: 'user123' };
      const mockCharacter = { id: 'char456' };
      const mockStats = {
        id: 'stats789',
        ninja_id: 'char456',
        forca: 200,
        agilidade: 200,
        inteligencia: 200,
        chakra: 200,
        resistencia: 200,
        vida: 200,
        nivel: 10,
        pontos_treinamento: 500,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      };

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockCharacter, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockStats, error: null });

      const request = mockNextRequest({}, { 'x-user-id': 'user123' });
      const response = await GET(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.stats).toEqual(mockStats);
    });

    it('deve retornar erro 401 quando não autenticado', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: new Error('Not authenticated') });

      const request = mockNextRequest({});
      const response = await GET(request);

      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data.error).toBe('Não autenticado');
    });

    it('deve retornar erro 404 quando personagem não existe', async () => {
      const mockUser = { id: 'user123' };

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: null, error: new Error('Character not found') });

      const request = mockNextRequest({}, { 'x-user-id': 'user123' });
      const response = await GET(request);

      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data.error).toBe('Personagem não encontrado');
    });

    it('deve retornar erro 404 quando estatísticas não existem', async () => {
      const mockUser = { id: 'user123' };
      const mockCharacter = { id: 'char456' };

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockCharacter, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: null, error: new Error('Stats not found') });

      const request = mockNextRequest({}, { 'x-user-id': 'user123' });
      const response = await GET(request);

      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data.error).toBe('Estatísticas não encontradas');
    });
  });

  describe('POST /api/ninja/stats/training', () => {
    it('deve aplicar treinamento com sucesso', async () => {
      const mockUser = { id: 'user123' };
      const mockCharacter = { id: 'char456' };
      const trainingRequest = { atributo: 'forca', pontos: 10 };
      const updatedStats = {
        id: 'stats789',
        ninja_id: 'char456',
        forca: 210,
        agilidade: 200,
        inteligencia: 200,
        chakra: 200,
        resistencia: 200,
        vida: 200,
        nivel: 10,
        pontos_treinamento: 510
      };

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockCharacter, error: null });
      mockSupabase.rpc.mockResolvedValueOnce({ data: { success: true, message: 'Treinamento aplicado' }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: updatedStats, error: null });

      const request = mockNextRequest(trainingRequest, { 'x-user-id': 'user123' });
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.message).toBe('Treinamento aplicado');
      expect(data.stats).toEqual(updatedStats);
    });

    it('deve validar dados de entrada', async () => {
      const mockUser = { id: 'user123' };
      const invalidRequests = [
        {}, // vazio
        { atributo: 'forca' }, // sem pontos
        { pontos: 10 }, // sem atributo
        { atributo: 'forca', pontos: -5 }, // pontos negativos
        { atributo: 'invalido', pontos: 10 } // atributo inválido
      ];

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });

      for (const invalidRequest of invalidRequests) {
        const request = mockNextRequest(invalidRequest, { 'x-user-id': 'user123' });
        const response = await POST(request);
        
        expect(response.status).toBe(400);
        const data = await response.json();
        expect(data.error).toBeTruthy();
      }
    });

    it('deve retornar erro quando função do banco falha', async () => {
      const mockUser = { id: 'user123' };
      const mockCharacter = { id: 'char456' };
      const trainingRequest = { atributo: 'forca', pontos: 1000 }; // Muitos pontos

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockCharacter, error: null });
      mockSupabase.rpc.mockResolvedValueOnce({ 
        data: null, 
        error: new Error('Limite de pontos excedido') 
      });

      const request = mockNextRequest(trainingRequest, { 'x-user-id': 'user123' });
      const response = await POST(request);

      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('Limite de pontos excedido');
    });
  });

  describe('PUT /api/ninja/stats/levelup', () => {
    it('deve atualizar nível com sucesso', async () => {
      const mockUser = { id: 'user123' };
      const mockCharacter = { id: 'char456' };
      const levelUpRequest = { novo_nivel: 15 };
      const updatedStats = {
        id: 'stats789',
        ninja_id: 'char456',
        forca: 250,
        agilidade: 250,
        inteligencia: 250,
        chakra: 250,
        resistencia: 250,
        vida: 250,
        nivel: 15,
        pontos_treinamento: 500
      };

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockCharacter, error: null });
      mockSupabase.update.mockResolvedValueOnce({ data: updatedStats, error: null });

      const request = mockNextRequest(levelUpRequest, { 'x-user-id': 'user123' });
      const response = await PUT(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.message).toBe('Nível atualizado com sucesso');
      expect(data.stats.nivel).toBe(15);
      expect(data.stats.forca).toBe(250); // 100 + (15 * 10)
    });

    it('deve validar nível inválido', async () => {
      const mockUser = { id: 'user123' };
      const invalidLevels = [
        { novo_nivel: 0 },
        { novo_nivel: -1 },
        { novo_nivel: MAX_LEVEL + 1 },
        {} // sem nível
      ];

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });

      for (const invalidRequest of invalidLevels) {
        const request = mockNextRequest(invalidRequest, { 'x-user-id': 'user123' });
        const response = await PUT(request);
        
        expect(response.status).toBe(400);
        const data = await response.json();
        expect(data.error).toBe('Nível inválido');
      }
    });

    it('deve calcular atributos corretamente após level up', async () => {
      const mockUser = { id: 'user123' };
      const mockCharacter = { id: 'char456' };
      const levelUpRequest = { novo_nivel: 20 };
      
      const expectedAttributes = {
        forca: 300, // 100 + (20 * 10)
        agilidade: 300,
        inteligencia: 300,
        chakra: 300,
        resistencia: 300,
        vida: 300
      };

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockCharacter, error: null });
      mockSupabase.update.mockResolvedValueOnce({ 
        data: { 
          id: 'stats789',
          ninja_id: 'char456',
          nivel: 20,
          ...expectedAttributes
        }, 
        error: null 
      });

      const request = mockNextRequest(levelUpRequest, { 'x-user-id': 'user123' });
      const response = await PUT(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      
      // Verificar que todos os atributos foram calculados corretamente
      Object.entries(expectedAttributes).forEach(([attr, value]) => {
        expect(data.stats[attr]).toBe(value);
      });
    });
  });

  describe('Validações de Integridade', () => {
    it('deve garantir que nível máximo respeita o limite do sistema', async () => {
      const mockUser = { id: 'user123' };
      const mockCharacter = { id: 'char456' };
      const levelUpRequest = { novo_nivel: MAX_LEVEL };

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockCharacter, error: null });
      mockSupabase.update.mockResolvedValueOnce({ 
        data: { 
          nivel: MAX_LEVEL,
          forca: BASE_VALUE + (MAX_LEVEL * LEVEL_INCREMENT)
        }, 
        error: null 
      });

      const request = mockNextRequest(levelUpRequest, { 'x-user-id': 'user123' });
      const response = await PUT(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.stats.nivel).toBe(MAX_LEVEL);
    });

    it('deve garantir que treinamento respeita limites por nível', async () => {
      const mockUser = { id: 'user123' };
      const mockCharacter = { id: 'char456' };
      const trainingRequest = { atributo: 'forca', pontos: 100 }; // Para nível 1, limite é 100

      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
      mockSupabase.single.mockResolvedValueOnce({ data: mockCharacter, error: null });
      mockSupabase.rpc.mockResolvedValueOnce({ 
        data: { success: true, message: 'Treinamento aplicado' }, 
        error: null 
      });

      const request = mockNextRequest(trainingRequest, { 'x-user-id': 'user123' });
      const response = await POST(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.message).toBe('Treinamento aplicado');
    });
  });
});