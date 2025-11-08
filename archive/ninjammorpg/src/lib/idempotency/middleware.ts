/**
 * Middleware de Idempotência para Next.js API Routes
 * Seguindo user_rules.md - Problem Details, validação e tratamento de erros
 */

import { NextRequest, NextResponse } from 'next/server';
import { 
  IdempotencyService, 
  IdempotencyContext, 
  IdempotencyResult,
  IdempotencyError,
  IdempotencyErrorType,
  DEFAULT_IDEMPOTENCY_CONFIG,
  CRITICAL_ENDPOINTS,
  IDEMPOTENCY_RESPONSE_HEADERS
} from '@/types/idempotency';
import { IdempotencyUtilsImpl } from './service';
import { createProblemDetails } from '@/lib/error/problem-details';

/**
 * Middleware de idempotência para API routes
 */
export class IdempotencyMiddleware {
  private service: IdempotencyService;
  private utils: IdempotencyUtilsImpl;
  private config: typeof DEFAULT_IDEMPOTENCY_CONFIG;

  constructor(service: IdempotencyService, config = DEFAULT_IDEMPOTENCY_CONFIG) {
    this.service = service;
    this.utils = new IdempotencyUtilsImpl();
    this.config = { ...DEFAULT_IDEMPOTENCY_CONFIG, ...config };
  }

  /**
   * Processa requisição e aplica lógica de idempotência
   */
  async process(
    request: NextRequest,
    userId: string,
    handler: () => Promise<NextResponse>
  ): Promise<NextResponse> {
    try {
      // Extrai contexto de idempotência
      const context = await this.extractContext(request, userId);
      
      // Se não for uma requisição idempotente, processa normalmente
      if (!context.isIdempotent) {
        return await handler();
      }

      // Valida chave de idempotência
      const validationResult = await this.validateIdempotencyKey(context);
      if (validationResult.error) {
        return this.createErrorResponse(validationResult.error, request);
      }

      // Verifica se existe resposta armazenada
      const storedResponse = await this.service.getStoredResponse(
        context.userId,
        context.key,
        context.endpoint,
        context.method
      );

      if (storedResponse) {
        // Valida consistência da requisição
        if (!this.service.validateRequestConsistency(storedResponse, context.bodyHash)) {
          const error = this.createMismatchError(context);
          return this.createErrorResponse(error, request);
        }

        // Retorna resposta armazenada com headers indicando replay
        return this.createStoredResponse(storedResponse, context.key);
      }

      // Processa requisição normalmente
      const response = await handler();

      // Armazena resposta para uso futuro
      await this.storeResponse(context, response);

      // Adiciona header de idempotência na resposta
      return this.addIdempotencyHeader(response, context.key);

    } catch (error) {
      console.error('Erro no middleware de idempotência:', error);
      return this.createInternalErrorResponse(request);
    }
  }

  /**
   * Extrai contexto de idempotência da requisição
   */
  private async extractContext(request: NextRequest, userId: string): Promise<IdempotencyContext> {
    const method = request.method.toUpperCase();
    const url = new URL(request.url);
    const endpoint = url.pathname;

    // Verifica se o método é idempotente
    if (!this.config.methods.includes(method)) {
      return {
        key: '',
        bodyHash: null,
        userId,
        method,
        endpoint,
        isIdempotent: false
      };
    }

    // Verifica se o endpoint está excluído
    if (this.config.excludePaths.some(path => endpoint.includes(path))) {
      return {
        key: '',
        bodyHash: null,
        userId,
        method,
        endpoint,
        isIdempotent: false
      };
    }

    // Verifica se o endpoint requer idempotência
    const endpointConfig = CRITICAL_ENDPOINTS[endpoint];
    if (!endpointConfig || !endpointConfig.required) {
      return {
        key: '',
        bodyHash: null,
        userId,
        method,
        endpoint,
        isIdempotent: false
      };
    }

    // Extrai chave de idempotência
    const key = this.utils.extractIdempotencyKey(request, this.config.headerName);
    if (!key) {
      // Endpoint crítico requer idempotência mas não tem chave
      throw this.createMissingKeyError(endpoint);
    }

    // Gera hash do corpo se necessário
    let bodyHash: string | null = null;
    if (this.config.validateBodyHash && endpointConfig.validateBodyHash) {
      try {
        const body = await request.text();
        bodyHash = body ? this.utils.generateBodyHash(body) : null;
        
        // Recria o request para que o handler possa ler o corpo novamente
        // Next.js não permite reler o corpo, então precisamos recriar
        Object.defineProperty(request, 'bodyUsed', { value: false });
      } catch (error) {
        console.warn('Erro ao gerar hash do corpo:', error);
        bodyHash = null;
      }
    }

    return {
      key,
      bodyHash,
      userId,
      method,
      endpoint,
      isIdempotent: true
    };
  }

  /**
   * Valida chave de idempotência
   */
  private async validateIdempotencyKey(context: IdempotencyContext): Promise<{ error?: IdempotencyError }> {
    if (!this.utils.validateIdempotencyKey(context.key)) {
      return { error: this.createInvalidKeyError(context) };
    }
    return {};
  }

  /**
   * Cria erro de chave ausente
   */
  private createMissingKeyError(endpoint: string): IdempotencyError {
    const error = new Error(`Header 'Idempotency-Key' é obrigatório para ${endpoint}`) as IdempotencyError;
    error.type = IdempotencyErrorType.MISSING_KEY;
    error.title = 'Chave de Idempotência Ausente';
    error.status = 400;
    error.detail = `O endpoint ${endpoint} requer o header 'Idempotency-Key' para garantir idempotência`;
    return error;
  }

  /**
   * Cria erro de chave inválida
   */
  private createInvalidKeyError(context: IdempotencyContext): IdempotencyError {
    const error = new Error(`Chave de idempotência inválida`) as IdempotencyError;
    error.type = IdempotencyErrorType.INVALID_KEY;
    error.title = 'Chave de Idempotência Inválida';
    error.status = 400;
    error.detail = `A chave de idempotência deve ser um UUID válido ou string alfanumérica de 8-64 caracteres`;
    error.instance = context.endpoint;
    return error;
  }

  /**
   * Cria erro de inconsistência de requisição
   */
  private createMismatchError(context: IdempotencyContext): IdempotencyError {
    const error = new Error('Corpo da requisição não coincide com chave idempotente') as IdempotencyError;
    error.type = IdempotencyErrorType.MISMATCHED_REQUEST;
    error.title = 'Inconsistência na Requisição';
    error.status = 409;
    error.detail = 'O corpo da requisição não coincide com a requisição original associada à chave de idempotência';
    error.instance = context.endpoint;
    return error;
  }

  /**
   * Cria resposta com erro seguindo Problem Details
   */
  private createErrorResponse(error: IdempotencyError, request: NextRequest): NextResponse {
    const problemDetails = createProblemDetails({
      type: error.type,
      title: error.title,
      status: error.status,
      detail: error.detail,
      instance: error.instance || request.url,
      traceId: error.traceId
    });

    return NextResponse.json(problemDetails, { 
      status: error.status,
      headers: {
        'Content-Type': 'application/problem+json'
      }
    });
  }

  /**
   * Cria resposta de erro interno
   */
  private createInternalErrorResponse(request: NextRequest): NextResponse {
    const problemDetails = createProblemDetails({
      type: 'about:blank',
      title: 'Erro Interno do Servidor',
      status: 500,
      detail: 'Ocorreu um erro ao processar a idempotência',
      instance: request.url
    });

    return NextResponse.json(problemDetails, { 
      status: 500,
      headers: {
        'Content-Type': 'application/problem+json'
      }
    });
  }

  /**
   * Cria resposta a partir de resposta armazenada
   */
  private createStoredResponse(storedRecord: any, idempotencyKey: string): NextResponse {
    const headers = new Headers(storedRecord.response_headers || {});
    
    // Adiciona headers indicando replay
    headers.set('X-Idempotency-Key', idempotencyKey);
    headers.set('X-Idempotency-Replay', 'true');
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    headers.set('Pragma', 'no-cache');

    return NextResponse.json(storedRecord.response_body, {
      status: storedRecord.response_status,
      headers
    });
  }

  /**
   * Armazena resposta para uso futuro
   */
  private async storeResponse(context: IdempotencyContext, response: NextResponse): Promise<void> {
    try {
      // Clona a resposta para poder lê-la sem consumir o original
      const clonedResponse = response.clone();
      
      let responseBody: any = null;
      let responseHeaders: Record<string, string> = {};

      try {
        // Tenta extrair corpo como JSON
        responseBody = await clonedResponse.json();
      } catch {
        // Se não for JSON, tenta texto
        try {
          responseBody = await clonedResponse.text();
        } catch {
          // Se não conseguir ler, armazena status apenas
          responseBody = null;
        }
      }

      // Extrai headers
      clonedResponse.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      // Determina tempo de expiração baseado no endpoint
      const endpointConfig = CRITICAL_ENDPOINTS[context.endpoint];
      const expiresInSeconds = endpointConfig?.expiresInSeconds || 
                               DEFAULT_IDEMPOTENCY_CONFIG.expiresInSeconds;

      await this.service.storeResponse(
        context.userId,
        context.key,
        context.endpoint,
        context.method,
        context.bodyHash,
        response.status,
        responseHeaders,
        responseBody,
        expiresInSeconds
      );

    } catch (error) {
      console.warn('Erro ao armazenar resposta idempotente:', error);
      // Não lança erro pois é operação opcional
    }
  }

  /**
   * Adiciona header de idempotência na resposta
   */
  private addIdempotencyHeader(response: NextResponse, idempotencyKey: string): NextResponse {
    const headers = new Headers(response.headers);
    headers.set('X-Idempotency-Key', idempotencyKey);
    
    return new NextResponse(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
}

/**
 * Função auxiliar para criar middleware
 */
export function createIdempotencyMiddleware(
  service: IdempotencyService,
  config?: Partial<typeof DEFAULT_IDEMPOTENCY_CONFIG>
): IdempotencyMiddleware {
  return new IdempotencyMiddleware(service, config);
}

/**
 * Wrapper para facilitar uso em API routes
 */
export function withIdempotency(
  handler: (request: NextRequest, context: { userId: string }) => Promise<NextResponse>,
  service: IdempotencyService,
  config?: Partial<typeof DEFAULT_IDEMPOTENCY_CONFIG>
) {
  const middleware = createIdempotencyMiddleware(service, config);
  
  return async (request: NextRequest, context: { userId: string }) => {
    return middleware.process(request, context.userId