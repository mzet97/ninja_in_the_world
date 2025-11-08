/**
 * Serviço de Idempotência seguindo user_rules.md
 * Implementa armazenamento e recuperação de respostas idempotentes
 */

import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { 
  IdempotencyService, 
  IdempotencyRecord, 
  IdempotencyUtils,
  DEFAULT_IDEMPOTENCY_CONFIG,
  IDEMPOTENCY_EXPIRY_TIMES
} from '@/types/idempotency';
import { Database } from '@/types/supabase';

/**
 * Serviço de idempotência usando Supabase
 */
export class SupabaseIdempotencyService implements IdempotencyService {
  private supabase: ReturnType<typeof createClient<Database>>;
  private utils: IdempotencyUtils;

  constructor(supabaseClient: ReturnType<typeof createClient<Database>>) {
    this.supabase = supabaseClient;
    this.utils = new IdempotencyUtilsImpl();
  }

  /**
   * Recupera resposta idempotente armazenada
   */
  async getStoredResponse(
    userId: string,
    idempotencyKey: string,
    endpoint: string,
    method: string
  ): Promise<IdempotencyRecord | null> {
    try {
      const { data, error } = await this.supabase
        .from('idempotency_keys')
        .select('*')
        .eq('idempotency_key', idempotencyKey)
        .eq('user_id', userId)
        .eq('endpoint', endpoint)
        .eq('method', method)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // Nenhum registro encontrado
          return null;
        }
        throw error;
      }

      // Verifica se expirou
      if (data && new Date(data.expires_at) < new Date()) {
        // Remove a chave expirada
        await this.deleteExpiredKey(data.id);
        return null;
      }

      return this.mapToIdempotencyRecord(data);
    } catch (error) {
      console.error('Erro ao buscar resposta idempotente:', error);
      throw this.createServiceError('Erro ao buscar resposta idempotente', error);
    }
  }

  /**
   * Armazena resposta idempotente
   */
  async storeResponse(
    userId: string,
    idempotencyKey: string,
    endpoint: string,
    method: string,
    requestBodyHash: string | null,
    responseStatus: number,
    responseHeaders: Record<string, string>,
    responseBody: any,
    expiresInSeconds: number = DEFAULT_IDEMPOTENCY_CONFIG.expiresInSeconds
  ): Promise<IdempotencyRecord> {
    try {
      const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

      const { data, error } = await this.supabase
        .from('idempotency_keys')
        .insert({
          idempotency_key: idempotencyKey,
          user_id: userId,
          method,
          endpoint,
          request_body_hash: requestBodyHash,
          response_status: responseStatus,
          response_headers: responseHeaders,
          response_body: responseBody,
          expires_at: expiresAt.toISOString()
        })
        .select()
        .single();

      if (error) {
        // Verifica se é violação de chave única
        if (error.code === '23505') {
          // Tenta buscar o registro existente
          const existing = await this.getStoredResponse(userId, idempotencyKey, endpoint, method);
          if (existing) {
            return existing;
          }
        }
        throw error;
      }

      return this.mapToIdempotencyRecord(data);
    } catch (error) {
      console.error('Erro ao armazenar resposta idempotente:', error);
      throw this.createServiceError('Erro ao armazenar resposta idempotente', error);
    }
  }

  /**
   * Remove chaves expiradas
   */
  async cleanupExpiredKeys(): Promise<number> {
    try {
      // Primeiro, conta quantas chaves expiradas existem
      const { count } = await this.supabase
        .from('idempotency_keys')
        .select('*', { count: 'exact', head: true })
        .lt('expires_at', new Date().toISOString());

      if (count && count > 0) {
        // Remove as chaves expiradas
        const { error } = await this.supabase
          .from('idempotency_keys')
          .delete()
          .lt('expires_at', new Date().toISOString());

        if (error) {
          throw error;
        }

        console.log(`Limpeza de idempotência: ${count} chaves removidas`);
        return count;
      }

      return 0;
    } catch (error) {
      console.error('Erro na limpeza de chaves expiradas:', error);
      throw this.createServiceError('Erro na limpeza de chaves expiradas', error);
    }
  }

  /**
   * Valida consistência da requisição
   */
  validateRequestConsistency(
    storedRecord: IdempotencyRecord,
    currentBodyHash: string | null
  ): boolean {
    // Se não houver hash armazenado, considera consistente
    if (!storedRecord.request_body_hash) {
      return true;
    }

    // Se houver hash armazenado, deve coincidir com o atual
    return storedRecord.request_body_hash === currentBodyHash;
  }

  /**
   * Remove chave expirada específica
   */
  private async deleteExpiredKey(id: string): Promise<void> {
    try {
      await this.supabase
        .from('idempotency_keys')
        .delete()
        .eq('id', id);
    } catch (error) {
      console.warn('Erro ao remover chave expirada:', error);
      // Não lança erro pois é operação de limpeza
    }
  }

  /**
   * Mapeia dados do Supabase para interface IdempotencyRecord
   */
  private mapToIdempotencyRecord(data: any): IdempotencyRecord {
    return {
      id: data.id,
      idempotency_key: data.idempotency_key,
      user_id: data.user_id,
      method: data.method,
      endpoint: data.endpoint,
      request_body_hash: data.request_body_hash,
      response_status: data.response_status,
      response_headers: data.response_headers,
      response_body: data.response_body,
      expires_at: new Date(data.expires_at),
      created_at: new Date(data.created_at),
      updated_at: new Date(data.updated_at)
    };
  }

  /**
   * Cria erro de serviço padronizado
   */
  private createServiceError(message: string, originalError?: any): Error {
    const error = new Error(message);
    (error as any).originalError = originalError;
    (error as any).isIdempotencyError = true;
    return error;
  }
}

/**
 * Implementação dos utilitários de idempotência
 */
export class IdempotencyUtilsImpl implements IdempotencyUtils {
  /**
   * Gera hash SHA256 do corpo da requisição
   */
  generateBodyHash(body: string): string {
    return crypto.createHash('sha256').update(body).digest('hex');
  }

  /**
   * Extrai chave de idempotência do header
   */
  extractIdempotencyKey(request: Request, headerName: string = 'Idempotency-Key'): string | null {
    const key = request.headers.get(headerName);
    if (!key) {
      return null;
    }

    // Remove espaços e valida formato
    const trimmedKey = key.trim();
    if (!this.validateIdempotencyKey(trimmedKey)) {
      return null;
    }

    return trimmedKey;
  }

  /**
   * Gera chave de idempotência única
   */
  generateIdempotencyKey(): string {
    return crypto.randomUUID();
  }

  /**
   * Valida formato da chave de idempotência
   */
  validateIdempotencyKey(key: string): boolean {
    // UUID v4 ou string alfanumérica com 8-64 caracteres
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const alphanumericRegex = /^[a-zA-Z0-9-_]{8,64}$/;

    return uuidRegex.test(key) || alphanumericRegex.test(key);
  }
}

/**
 * Função auxiliar para criar instância do serviço
 */
export function createIdempotencyService(
  supabaseClient: ReturnType<typeof createClient<Database>>
): IdempotencyService {
  return new SupabaseIdempotencyService(supabaseClient);
}

/**
 * Função para agendar limpeza periódica de chaves expiradas
 */
export function scheduleIdempotencyCleanup(
  service: IdempotencyService,
  intervalMinutes: number = 60
): NodeJS.Timeout {
  return setInterval(async () => {
    try {
      const cleanedCount = await service.cleanupExpiredKeys();
      if (cleanedCount > 0) {
        console.log(`Limpeza de idempotência executada: ${cleanedCount} chaves removidas`);
      }
    } catch (error) {
      console.error('Erro na limpeza agendada de idempotência:', error);
    }
  }, intervalMinutes