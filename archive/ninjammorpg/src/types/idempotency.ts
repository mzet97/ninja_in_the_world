/**
 * Types para sistema de idempotência seguindo user_rules.md
 * Seções: 5.1, API 2, 8, 14, 20, 26
 */

import { NextRequest } from 'next/server';

/**
 * Estrutura de dados armazenada na tabela idempotency_keys
 */
export interface IdempotencyRecord {
  id: string;
  idempotency_key: string;
  user_id: string;
  method: string;
  endpoint: string;
  request_body_hash?: string;
  response_status: number;
  response_headers?: Record<string, string>;
  response_body?: any;
  expires_at: Date;
  created_at: Date;
  updated_at: Date;
}

/**
 * Configuração para middleware de idempotência
 */
export interface IdempotencyConfig {
  /**
   * Tempo de expiração em segundos (padrão: 24 horas = 86400)
   */
  expiresInSeconds?: number;
  
  /**
   * Métodos HTTP que devem ser tratados como idempotentes
   */
  methods?: string[];
  
  /**
   * Nome do header que contém a chave de idempotência
   */
  headerName?: string;
  
  /**
   * Se deve validar hash do corpo da requisição
   */
  validateBodyHash?: boolean;
  
  /**
   * Endpoints que devem ser ignorados
   */
  excludePaths?: string[];
}

/**
 * Opções de configuração padrão
 */
export const DEFAULT_IDEMPOTENCY_CONFIG: Required<IdempotencyConfig> = {
  expiresInSeconds: 86400, // 24 horas
  methods: ['POST', 'PUT', 'PATCH', 'DELETE'],
  headerName: 'Idempotency-Key',
  validateBodyHash: true,
  excludePaths: ['/api/health', '/api/metrics', '/api/docs']
};

/**
 * Erros de idempotência seguindo Problem Details (RFC 9457)
 */
export interface IdempotencyError extends Error {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  traceId?: string;
}

/**
 * Tipos de erros de idempotência
 */
export enum IdempotencyErrorType {
  MISSING_KEY = 'https://tools.ietf.org/html/rfc9457#section-5.2',
  INVALID_KEY = 'https://tools.ietf.org/html/rfc9457#section-5.3',
  MISMATCHED_REQUEST = 'https://tools.ietf.org/html/rfc9457#section-5.4',
  EXPIRED_KEY = 'https://tools.ietf.org/html/rfc9457#section-5.5'
}

/**
 * Interface para o serviço de idempotência
 */
export interface IdempotencyService {
  /**
   * Verifica se existe uma resposta idempotente armazenada
   */
  getStoredResponse(
    userId: string,
    idempotencyKey: string,
    endpoint: string,
    method: string
  ): Promise<IdempotencyRecord | null>;

  /**
   * Armazena uma resposta idempotente
   */
  storeResponse(
    userId: string,
    idempotencyKey: string,
    endpoint: string,
    method: string,
    requestBodyHash: string | null,
    responseStatus: number,
    responseHeaders: Record<string, string>,
    responseBody: any,
    expiresInSeconds?: number
  ): Promise<IdempotencyRecord>;

  /**
   * Remove chaves expiradas
   */
  cleanupExpiredKeys(): Promise<number>;

  /**
   * Valida consistência da requisição
   */
  validateRequestConsistency(
    storedRecord: IdempotencyRecord,
    currentBodyHash: string | null
  ): boolean;
}

/**
 * Contexto de idempotência para requisições
 */
export interface IdempotencyContext {
  /**
   * Chave de idempotência extraída do header
   */
  key: string;
  
  /**
   * Hash do corpo da requisição
   */
  bodyHash: string | null;
  
  /**
   * Usuário autenticado
   */
  userId: string;
  
  /**
   * Método HTTP
   */
  method: string;
  
  /**
   * Endpoint da requisição
   */
  endpoint: string;
  
  /**
   * Se esta é uma requisição idempotente
   */
  isIdempotent: boolean;
  
  /**
   * Resposta armazenada (se existir)
   */
  storedResponse?: IdempotencyRecord;
}

/**
 * Resultado do processamento de idempotência
 */
export interface IdempotencyResult {
  /**
   * Se deve usar resposta armazenada
   */
  useStoredResponse: boolean;
  
  /**
   * Resposta armazenada (se useStoredResponse for true)
   */
  storedResponse?: {
    status: number;
    headers: Record<string, string>;
    body: any;
  };
  
  /**
   * Se deve processar a requisição normalmente
   */
  shouldProcess: boolean;
  
  /**
   * Erro de idempotência (se houver)
   */
  error?: IdempotencyError;
}

/**
 * Utilitários para hash e validação
 */
export interface IdempotencyUtils {
  /**
   * Gera hash SHA256 do corpo da requisição
   */
  generateBodyHash(body: string): string;
  
  /**
   * Extrai chave de idempotência do header
   */
  extractIdempotencyKey(request: NextRequest, headerName?: string): string | null;
  
  /**
   * Gera chave de idempotência única
   */
  generateIdempotencyKey(): string;
  
  /**
   * Valida formato da chave de idempotência
   */
  validateIdempotencyKey(key: string): boolean;
}

/**
 * Configuração por endpoint
 */
export interface EndpointIdempotencyConfig {
  /**
   * Se o endpoint requer idempotência
   */
  required: boolean;
  
  /**
   * Tempo de expiração específico (em segundos)
   */
  expiresInSeconds?: number;
  
  /**
   * Se deve validar hash do corpo
   */
  validateBodyHash?: boolean;
}

/**
 * Mapeamento de configurações por endpoint
 */
export type EndpointIdempotencyMap = Record<string, EndpointIdempotencyConfig>;

/**
 * Configurações específicas para endpoints críticos do projeto
 */
export const CRITICAL_ENDPOINTS: EndpointIdempotencyMap = {
  '/api/combat/attack': {
    required: true,
    expiresInSeconds: 3600, // 1 hora
    validateBodyHash: true
  },
  '/api/missions/start': {
    required: true,
    expiresInSeconds: 86400, // 24 horas
    validateBodyHash: true
  },
  '/api/tournaments/join': {
    required: true,
    expiresInSeconds: 86400, // 24 horas
    validateBodyHash: true
  },
  '/api/events/join': {
    required: true,
    expiresInSeconds: 86400, // 24 horas
    validateBodyHash: true
  }
};

/**
 * Headers padrão para respostas idempotentes
 */
export const IDEMPOTENCY_RESPONSE_HEADERS = {
  'X-Idempotency-Key': '',
  'X-Idempotency-Replay': 'true',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'Pragma': 'no-cache'
};

/**
 * Tempo de expiração padrão para diferentes tipos de operações
 */
export const IDEMPOTENCY_EXPIRY_TIMES = {
  PAYMENT: 7 * 24 * 3600, // 7 dias para pagamentos
  COMBAT: 3600, // 1 hora para combate
  MISSION: 86400, // 24 horas para missões
  TOURNAMENT: 86400, // 24 horas para torneios
  EVENT: 86400, // 24 horas para eventos
  DEFAULT: 86400 // 24