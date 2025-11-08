// Teste de integração para verificar criação automática de estatísticas ao criar personagem
// Para executar: npm test -- character-stats-integration.test.ts

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';

describe('Character Stats Integration', () => {
  let supabase: any;
  let testUserId: string;
  let testCharacterId: string;

  beforeAll(async () => {
    // Conectar ao Supabase real para testes de integração
    const { createClient } = await import('@/lib/supabase');
    supabase = createClient();
    
    // Criar usuário de teste ou usar um existente
    const { data: { user } } = await supabase.auth.signUp({
      email: 'test-integration@example.com',
      password: 'testpassword123'
    });
    
    testUserId = user?.id || 'test-user-id';
  });

  afterAll(async () => {
    // Limpar dados de teste
    if (testCharacterId) {
      await supabase
        .from('characters')
        .delete()
        .eq('id', testCharacterId);
    }
    
    // Deslogar usuário de teste
    await supabase.auth.signOut();
  });

  describe('Criação Automática de Estatísticas', () => {
    it('deve criar estatísticas automaticamente ao criar personagem', async () => {
      // Criar personagem
      const { data: character, error: characterError } = await supabase
        .from('characters')
        .insert({
          user_id: testUserId,
          name: 'Test Ninja',
          village: 'konoha',
          style: 'taijutsu',
          element: 'fogo'
        })
        .select()
        .single();

      expect(characterError).toBeNull();
      expect(character).toBeDefined();
      
      testCharacterId = character.id;

      // Verificar se estatísticas foram criadas automaticamente
      const { data: stats, error: statsError } = await supabase
        .from('estatisticas_ninja')
        .select('*')
        .eq('ninja_id', testCharacterId)
        .single();

      expect(statsError).toBeNull();
      expect(stats).toBeDefined();
      
      // Verificar valores iniciais
      expect(stats.ninja_id).toBe(testCharacterId);
      expect(stats.nivel).toBe(1);
      expect(stats.pontos_treinamento).toBe(0);
      
      // Verificar atributos base (100 + nivel * 10)
      expect(stats.forca).toBe(110); // 100 + (1 * 10)
      expect(stats.agilidade).toBe(110);
      expect(stats.inteligencia).toBe(110);
      expect(stats.chakra).toBe(110);
      expect(stats.resistencia).toBe(110);
      expect(stats.vida).toBe(110);
    });

    it('deve garantir relacionamento 1:1 entre personagem e estatísticas', async () => {
      // Tentar criar estatísticas duplicadas para o mesmo personagem
      const { error: duplicateError } = await supabase
        .from('estatisticas_ninja')
        .insert({
          ninja_id: testCharacterId,
          forca: 200,
          agilidade: 200,
          inteligencia: 200,
          chakra: 200,
          resistencia: 200,
          vida: 200
        });

      // Deve falhar devido à constraint UNIQUE(ninja_id)
      expect(duplicateError).toBeDefined();
      expect(duplicateError?.message).toContain('duplicate');
    });

    it('deve garantir que apenas o dono do personagem pode ver as estatísticas', async () => {
      // Criar segundo usuário
      const { data: { user: user2 } } = await supabase.auth.signUp({
        email: 'test2@example.com',
        password: 'testpassword123'
      });

      // Tentar acessar estatísticas do personagem com outro usuário
      const { data: forbiddenStats, error: forbiddenError } = await supabase
        .from('estatisticas_ninja')
        .select('*')
        .eq('ninja_id', testCharacterId)
        .single();

      // Deve retornar vazio ou erro devido à RLS
      expect(forbiddenStats).toBeNull();
      expect(forbiddenError).toBeDefined();
    });
  });

  describe('Atualização de Nível', () => {
    it('deve atualizar estatísticas automaticamente ao subir de nível', async () => {
      // Atualizar nível do personagem
      const { data: updatedStats, error: updateError } = await supabase
        .from('estatisticas_ninja')
        .update({ nivel: 5 })
        .eq('ninja_id', testCharacterId)
        .select()
        .single();

      expect(updateError).toBeNull();
      expect(updatedStats).toBeDefined();
      expect(updatedStats.nivel).toBe(5);
      
      // Verificar se atributos foram atualizados corretamente
      // Base: 100 + (nivel * 10) + treinamento
      expect(updatedStats.forca).toBe(150); // 100 + (5 * 10) + 0
      expect(updatedStats.agilidade).toBe(150);
      expect(updatedStats.inteligencia).toBe(150);
      expect(updatedStats.chakra).toBe(150);
      expect(updatedStats.resistencia).toBe(150);
      expect(updatedStats.vida).toBe(150);
    });

    it('deve preservar pontos de treinamento ao subir de nível', async () => {
      // Adicionar pontos de treinamento
      await supabase
        .from('estatisticas_ninja')
        .update({ 
          pontos_treinamento: 100,
          forca: 160, // 100 + (5 * 10) + 10
          agilidade: 155 // 100 + (5 * 10) + 5
        })
        .eq('ninja_id', testCharacterId);

      // Subir para nível 10
      const { data: updatedStats } = await supabase
        .from('estatisticas_ninja')
        .update({ nivel: 10 })
        .eq('ninja_id', testCharacterId)
        .select()
        .single();

      expect(updatedStats.nivel).toBe(10);
      expect(updatedStats.pontos_treinamento).toBe(100);
      
      // Atributos devem ser: base + treinamento
      expect(updatedStats.forca).toBe(210); // 200 + 10
      expect(updatedStats.agilidade).toBe(205); // 200 + 5
      expect(updatedStats.inteligencia).toBe(200); // 200 + 0
    });
  });

  describe('Treinamento de Atributos', () => {
    it('deve aplicar treinamento corretamente', async () => {
      // Testar função de treinamento
      const { data: result, error } = await supabase
        .rpc('aplicar_treinamento', {
          p_ninja_id: testCharacterId,
          p_atributo: 'forca',
          p_pontos: 50
        });

      expect(error).toBeNull();
      expect(result.success).toBe(true);
      expect(result.message).toContain('sucesso');

      // Verificar atualização
      const { data: stats } = await supabase
        .from('estatisticas_ninja')
        .select('*')
        .eq('ninja_id', testCharacterId)
        .single();

      expect(stats.pontos_treinamento).toBe(150); // 100 + 50
      expect(stats.forca).toBe(260); // 200 + 50 + 10 (treinamento anterior)
    });

    it('deve respeitar limite de treinamento por nível', async () => {
      // Tentar aplicar mais pontos que o permitido
      const { data: result, error } = await supabase
        .rpc('aplicar_treinamento', {
          p_ninja_id: testCharacterId,
          p_atributo: 'agilidade',
          p_pontos: 1000 // Muito além do limite de 1000 para nível 10
        });

      expect(error || !result.success).toBeTruthy();
      expect(result?.message || error?.message).toContain('excedido');
    });
  });

  describe('Validações de Integridade', () => {
    it('deve garantir que valores não podem ser negativos', async () => {
      const { error } = await supabase
        .from('estatisticas_ninja')
        .update({ forca: -100 })
        .eq('ninja_id', testCharacterId);

      expect(error).toBeDefined();
      expect(error?.message).toContain('CHECK');
    });

    it('deve garantir que nível está dentro dos limites', async () => {
      const { error } = await supabase
        .from('estatisticas_ninja')
        .update({ nivel: 0 })
        .eq('ninja_id', testCharacterId);

      expect(error).toBeDefined();
      expect(error?.message).toContain('CHECK');
    });

    it('deve garantir que pontos de treinamento respeitam limite por nível', async () => {
      const { error } = await supabase
        .from('estatisticas_ninja')
        .update({ 
          nivel: 5,
          pontos_treinamento: 1000 // Limite: 500 para nível 5
        })
        .eq('ninja_id', testCharacterId);

      expect(error).toBeDefined();
      expect(error?.message).toContain('CHECK');
    });
  });

  describe('Performance e Índices', () => {
    it('deve ter índices para consultas rápidas', async () => {
      // Verificar existência de índices
      const { data: indexes } = await supabase
        .rpc('pg_indexes', { tablename: 'estatisticas_ninja' });

      const indexNames = indexes?.map((idx: any) => idx.indexname) || [];
      
      expect(indexNames).toContain('idx_estatisticas_ninja_ninja_id');
      expect(indexNames).toContain('idx_estatisticas_ninja_nivel');
    });

    it('deve permitir consultas rápidas por ninja_id', async () => {
      const startTime = Date.now();
      
      const { data, error } = await supabase
        .from('estatisticas_ninja')
        .select('*')
        .eq('ninja_id', testCharacterId)
        .single();

      const endTime = Date.now();
      const queryTime = endTime - startTime;

      expect(error).toBeNull();
      expect(data).toBeDefined();
      expect(queryTime).toBeLessThan(100); // Deve ser rápido com índice
    });
  });
});