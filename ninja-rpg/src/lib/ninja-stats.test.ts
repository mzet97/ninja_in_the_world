// Testes unitários para funções de cálculo de estatísticas do ninja

import { 
  calculateBaseAttributeValue,
  calculateTotalAttributeValue,
  calculateMaxTrainingPoints,
  validateTrainingPoints,
  calculateAllAttributes,
  calculateLevelFromAttribute,
  formatAttributeValue,
  calculateTrainingProgress,
  validateNinjaStats,
  BASE_VALUE,
  LEVEL_INCREMENT,
  MAX_TRAINING_PER_LEVEL,
  MAX_LEVEL
} from './ninja-stats';

describe('Ninja Stats Calculations', () => {
  describe('calculateBaseAttributeValue', () => {
    it('deve calcular valor base corretamente para nível 1', () => {
      expect(calculateBaseAttributeValue(1)).toBe(BASE_VALUE + (1 * LEVEL_INCREMENT));
    });

    it('deve calcular valor base corretamente para nível 10', () => {
      expect(calculateBaseAttributeValue(10)).toBe(BASE_VALUE + (10 * LEVEL_INCREMENT));
    });

    it('deve lançar erro para nível inválido (0)', () => {
      expect(() => calculateBaseAttributeValue(0)).toThrow('Nível inválido');
    });

    it('deve lançar erro para nível inválido (negativo)', () => {
      expect(() => calculateBaseAttributeValue(-1)).toThrow('Nível inválido');
    });

    it('deve lançar erro para nível acima do máximo', () => {
      expect(() => calculateBaseAttributeValue(MAX_LEVEL + 1)).toThrow('Nível inválido');
    });
  });

  describe('calculateTotalAttributeValue', () => {
    it('deve calcular valor total corretamente (base + treinamento)', () => {
      const level = 5;
      const trainingPoints = 50;
      const expectedBase = BASE_VALUE + (level * LEVEL_INCREMENT);
      expect(calculateTotalAttributeValue(level, trainingPoints)).toBe(expectedBase + trainingPoints);
    });

    it('deve calcular valor total com zero pontos de treinamento', () => {
      const level = 10;
      const trainingPoints = 0;
      const expectedBase = BASE_VALUE + (level * LEVEL_INCREMENT);
      expect(calculateTotalAttributeValue(level, trainingPoints)).toBe(expectedBase);
    });
  });

  describe('calculateMaxTrainingPoints', () => {
    it('deve calcular máximo de pontos para nível 1', () => {
      expect(calculateMaxTrainingPoints(1)).toBe(1 * MAX_TRAINING_PER_LEVEL);
    });

    it('deve calcular máximo de pontos para nível 100', () => {
      expect(calculateMaxTrainingPoints(100)).toBe(100 * MAX_TRAINING_PER_LEVEL);
    });

    it('deve lançar erro para nível inválido', () => {
      expect(() => calculateMaxTrainingPoints(0)).toThrow('Nível inválido');
    });
  });

  describe('validateTrainingPoints', () => {
    it('deve validar pontos de treinamento válidos', () => {
      const result = validateTrainingPoints(50, 30, 10);
      expect(result.valid).toBe(true);
      expect(result.message).toBe('Pontos de treinamento válidos');
    });

    it('deve rejeitar pontos negativos', () => {
      const result = validateTrainingPoints(50, -10, 10);
      expect(result.valid).toBe(false);
      expect(result.message).toContain('positivos');
    });

    it('deve rejeitar pontos que excedem o limite', () => {
      const result = validateTrainingPoints(950, 100, 10); // Limite: 1000, tentando 1050 total
      expect(result.valid).toBe(false);
      expect(result.message).toContain('excedido');
    });

    it('deve aceitar pontos exatamente no limite', () => {
      const level = 10;
      const maxPoints = calculateMaxTrainingPoints(level);
      const result = validateTrainingPoints(0, maxPoints, level);
      expect(result.valid).toBe(true);
    });
  });

  describe('calculateAllAttributes', () => {
    it('deve calcular todos os atributos igualmente', () => {
      const level = 5;
      const trainingPoints = 60; // 10 pontos por atributo
      const result = calculateAllAttributes(level, trainingPoints);
      
      const baseValue = BASE_VALUE + (level * LEVEL_INCREMENT);
      const trainingPerAttribute = 10;
      
      expect(result.forca).toBe(baseValue + trainingPerAttribute);
      expect(result.agilidade).toBe(baseValue + trainingPerAttribute);
      expect(result.inteligencia).toBe(baseValue + trainingPerAttribute);
      expect(result.chakra).toBe(baseValue + trainingPerAttribute);
      expect(result.resistencia).toBe(baseValue + trainingPerAttribute);
      expect(result.vida).toBe(baseValue + trainingPerAttribute);
    });

    it('deve distribuir pontos de forma igual quando não divisível por 6', () => {
      const level = 1;
      const trainingPoints = 20; // 3 pontos por atributo, sobra 2
      const result = calculateAllAttributes(level, trainingPoints);
      
      const baseValue = BASE_VALUE + (level * LEVEL_INCREMENT);
      const trainingPerAttribute = Math.floor(20 / 6); // 3
      
      expect(result.forca).toBe(baseValue + trainingPerAttribute);
      expect(result.agilidade).toBe(baseValue + trainingPerAttribute);
    });
  });

  describe('calculateLevelFromAttribute', () => {
    it('deve calcular nível corretamente a partir de valor de atributo', () => {
      const level = 10;
      const attributeValue = BASE_VALUE + (level * LEVEL_INCREMENT);
      expect(calculateLevelFromAttribute(attributeValue)).toBe(level);
    });

    it('deve lançar erro para valor abaixo do mínimo', () => {
      expect(() => calculateLevelFromAttribute(BASE_VALUE - 1)).toThrow('inválido');
    });
  });

  describe('formatAttributeValue', () => {
    it('deve formatar valores pequenos corretamente', () => {
      expect(formatAttributeValue(100)).toBe('100');
    });

    it('deve formatar valores grandes com separadores', () => {
      expect(formatAttributeValue(1000)).toBe('1.000');
      expect(formatAttributeValue(1000000)).toBe('1.000.000');
    });
  });

  describe('calculateTrainingProgress', () => {
    it('deve calcular progresso de 0% quando sem treinamento', () => {
      expect(calculateTrainingProgress(0, 10)).toBe(0);
    });

    it('deve calcular progresso de 50% corretamente', () => {
      const level = 10;
      const maxPoints = calculateMaxTrainingPoints(level);
      const currentPoints = maxPoints / 2;
      expect(calculateTrainingProgress(currentPoints, level)).toBe(50);
    });

    it('deve calcular progresso de 100% quando completo', () => {
      const level = 5;
      const maxPoints = calculateMaxTrainingPoints(level);
      expect(calculateTrainingProgress(maxPoints, level)).toBe(100);
    });

    it('deve limitar a 100% mesmo que ultrapasse', () => {
      const level = 5;
      const maxPoints = calculateMaxTrainingPoints(level);
      expect(calculateTrainingProgress(maxPoints + 100, level)).toBe(100);
    });
  });

  describe('validateNinjaStats', () => {
    it('deve validar estatísticas válidas', () => {
      const validStats = {
        nivel: 10,
        pontos_treinamento: 500,
        forca: 200,
        agilidade: 200,
        inteligencia: 200,
        chakra: 200,
        resistencia: 200,
        vida: 200
      };
      
      const result = validateNinjaStats(validStats);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('deve detectar nível inválido', () => {
      const invalidStats = {
        nivel: 0,
        pontos_treinamento: 100
      };
      
      const result = validateNinjaStats(invalidStats);
      expect(result.valid).toBe(false);
      expect(result.errors.some(error => error.includes('Nível deve estar entre'))).toBe(true);
    });

    it('deve detectar pontos de treinamento excedidos', () => {
      const invalidStats = {
        nivel: 10,
        pontos_treinamento: 2000 // Máximo: 1000
      };
      
      const result = validateNinjaStats(invalidStats);
      expect(result.valid).toBe(false);
      expect(result.errors.some(error => error.includes('excedem o máximo'))).toBe(true);
    });

    it('deve detectar atributo abaixo do valor base', () => {
      const invalidStats = {
        nivel: 10,
        forca: 150 // Mínimo: 200 para nível 10
      };
      
      const result = validateNinjaStats(invalidStats);
      expect(result.valid).toBe(false);
      expect(result.errors.some(error => error.includes('não pode ser menor que o valor base'))).toBe(true);
    });

    it('deve detectar múltiplos erros', () => {
      const invalidStats = {
        nivel: 1, // Usar nível válido para evitar erro de nível
        pontos_treinamento: 5000,
        forca: 50
      };
      
      const result = validateNinjaStats(invalidStats);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
    });
  });

  describe('Fórmula de Cálculo Principal', () => {
    it('deve respeitar a fórmula: (100 + (nível * 10)) + (pontos de treinamento ≤ 100 * nível)', () => {
      const level = 15;
      const trainingPoints = 804; // Divisível por 6: 804 / 6 = 134
      
      // Valor esperado por atributo
      const expectedBase = 100 + (level * 10); // 250
      const expectedTraining = trainingPoints / 6; // 134
      const expectedTotal = expectedBase + expectedTraining; // 384
      
      const result = calculateAllAttributes(level, trainingPoints);
      
      expect(result.forca).toBe(expectedTotal);
      expect(result.agilidade).toBe(expectedTotal);
      
      // Verificar limites
      const maxTraining = calculateMaxTrainingPoints(level);
      expect(trainingPoints).toBeLessThanOrEqual(maxTraining);
    });
  });
});