// Funções utilitárias para cálculos de estatísticas do ninja

export interface NinjaStats {
  id: string;
  ninja_id: string;
  forca: number;
  agilidade: number;
  inteligencia: number;
  chakra: number;
  resistencia: number;
  vida: number;
  nivel: number;
  pontos_treinamento: number;
  created_at: string;
  updated_at: string;
}

export type NinjaAttribute = 'forca' | 'agilidade' | 'inteligencia' | 'chakra' | 'resistencia' | 'vida';

// Constantes do sistema
export const BASE_VALUE = 100;
export const LEVEL_INCREMENT = 10;
export const MAX_TRAINING_PER_LEVEL = 100;
export const MAX_LEVEL = 2000000000;

/**
 * Calcula o valor base de um atributo baseado no nível
 * @param level - Nível do ninja
 * @returns Valor base do atributo
 */
export function calculateBaseAttributeValue(level: number): number {
  if (level < 1 || level > MAX_LEVEL) {
    throw new Error(`Nível inválido: ${level}. Deve estar entre 1 e ${MAX_LEVEL}`);
  }
  
  return BASE_VALUE + (level * LEVEL_INCREMENT);
}

/**
 * Calcula o valor total de um atributo (base + treinamento)
 * @param level - Nível do ninja
 * @param trainingPoints - Pontos de treinamento aplicados ao atributo
 * @returns Valor total do atributo
 */
export function calculateTotalAttributeValue(level: number, trainingPoints: number): number {
  const baseValue = calculateBaseAttributeValue(level);
  return baseValue + trainingPoints;
}

/**
 * Calcula o máximo de pontos de treinamento permitidos para um nível
 * @param level - Nível do ninja
 * @returns Máximo de pontos de treinamento
 */
export function calculateMaxTrainingPoints(level: number): number {
  if (level < 1 || level > MAX_LEVEL) {
    throw new Error(`Nível inválido: ${level}. Deve estar entre 1 e ${MAX_LEVEL}`);
  }
  
  return level * MAX_TRAINING_PER_LEVEL;
}

/**
 * Valida se os pontos de treinamento estão dentro do limite permitido
 * @param currentTrainingPoints - Pontos de treinamento atuais
 * @param additionalPoints - Pontos adicionais a serem aplicados
 * @param level - Nível do ninja
 * @returns Objeto com sucesso e mensagem
 */
export function validateTrainingPoints(
  currentTrainingPoints: number,
  additionalPoints: number,
  level: number
): { valid: boolean; message: string } {
  if (additionalPoints <= 0) {
    return { valid: false, message: 'Pontos de treinamento devem ser positivos' };
  }

  const maxPoints = calculateMaxTrainingPoints(level);
  const totalPoints = currentTrainingPoints + additionalPoints;

  if (totalPoints > maxPoints) {
    return { 
      valid: false, 
      message: `Limite de pontos de treinamento excedido. Máximo permitido: ${maxPoints}, atual: ${currentTrainingPoints}, tentando adicionar: ${additionalPoints}` 
    };
  }

  return { valid: true, message: 'Pontos de treinamento válidos' };
}

/**
 * Calcula todos os atributos de um ninja baseado no nível e pontos de treinamento
 * @param level - Nível do ninja
 * @param trainingPoints - Pontos de treinamento totais (distribuídos igualmente entre todos os atributos)
 * @returns Objeto com todos os atributos calculados
 */
export function calculateAllAttributes(level: number, trainingPoints: number): Record<NinjaAttribute, number> {
  const baseValue = calculateBaseAttributeValue(level);
  const trainingPerAttribute = Math.floor(trainingPoints / 6); // Divide igualmente entre 6 atributos
  
  return {
    forca: baseValue + trainingPerAttribute,
    agilidade: baseValue + trainingPerAttribute,
    inteligencia: baseValue + trainingPerAttribute,
    chakra: baseValue + trainingPerAttribute,
    resistencia: baseValue + trainingPerAttribute,
    vida: baseValue + trainingPerAttribute
  };
}

/**
 * Calcula o nílo baseado em valores de atributos (para validação reversa)
 * @param attributeValue - Valor de um atributo
 * @returns Nível estimado do ninja
 */
export function calculateLevelFromAttribute(attributeValue: number): number {
  if (attributeValue < BASE_VALUE) {
    throw new Error(`Valor de atributo inválido: ${attributeValue}. Deve ser no mínimo ${BASE_VALUE}`);
  }
  
  return Math.floor((attributeValue - BASE_VALUE) / LEVEL_INCREMENT);
}

/**
 * Formata valores de atributos para exibição
 * @param value - Valor do atributo
 * @returns String formatada
 */
export function formatAttributeValue(value: number): string {
  return value.toLocaleString('pt-BR');
}

/**
 * Calcula a porcentagem de progresso para o próximo nível de treinamento
 * @param currentTrainingPoints - Pontos de treinamento atuais
 * @param level - Nível do ninja
 * @returns Porcentagem de progresso (0-100)
 */
export function calculateTrainingProgress(currentTrainingPoints: number, level: number): number {
  const maxPoints = calculateMaxTrainingPoints(level);
  return Math.min(100, Math.floor((currentTrainingPoints / maxPoints) * 100));
}

/**
 * Validação completa de estatísticas do ninja
 * @param stats - Estatísticas do ninja
 * @returns Objeto com validação e mensagens de erro
 */
export function validateNinjaStats(stats: Partial<NinjaStats>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (stats.nivel !== undefined) {
    if (stats.nivel < 1 || stats.nivel > MAX_LEVEL) {
      errors.push(`Nível deve estar entre 1 e ${MAX_LEVEL}`);
    }
  }

  if (stats.pontos_treinamento !== undefined && stats.nivel !== undefined) {
    try {
      const maxTraining = calculateMaxTrainingPoints(stats.nivel);
      if (stats.pontos_treinamento > maxTraining) {
        errors.push(`Pontos de treinamento excedem o máximo permitido para o nível ${stats.nivel}`);
      }
    } catch (error) {
      // Se houver erro no cálculo do nível, já foi capturado acima
    }
  }

  // Validar atributos individuais
  const attributes: NinjaAttribute[] = ['forca', 'agilidade', 'inteligencia', 'chakra', 'resistencia', 'vida'];
  attributes.forEach(attr => {
    if (stats[attr] !== undefined && stats.nivel !== undefined) {
      const expectedMin = calculateBaseAttributeValue(stats.nivel);
      if (stats[attr]! < expectedMin) {
        errors.push(`${attr} não pode ser menor que o valor base para o nível ${stats.nivel}`);
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors
  };
}