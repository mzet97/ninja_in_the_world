import { Request, Response } from 'express';
import { tracedLogger } from './logger.ts';

/**
 * Tipo para Problem Details seguindo RFC 9457
 */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  traceId?: string;
  spanId?: string;
  requestId?: string;
  errors?: Record<string, string[]>;
  [key: string]: any;
}

/**
 * Criar Problem Details com informações de tracing
 */
export function createProblemDetails(
  status: number,
  title: string,
  detail?: string,
  type?: string,
  instance?: string,
  additionalData?: Record<string, any>
): ProblemDetails {
  const problem: ProblemDetails = {
    type: type || `https://tools.ietf.org/html/rfc9457#section-4.1`,
    title,
    status,
    detail,
    instance,
    ...additionalData,
  };

  return problem;
}

/**
 * Adicionar informações de tracing ao Problem Details
 */
export function addTracingToProblemDetails(
  problem: ProblemDetails,
  traceId?: string,
  spanId?: string,
  requestId?: string
): ProblemDetails {
  return {
    ...problem,
    traceId: traceId || 'no-trace-id',
    spanId: spanId || 'no-span-id',
    requestId: requestId || 'no-request-id',
  };
}

/**
 * Criar resposta de erro com Problem Details e tracing
 */
export function createErrorResponse(
  status: number,
  title: string,
  detail?: string,
  type?: string,
  instance?: string,
  additionalData?: Record<string, any>,
  headers?: Record<string, string>
): Response {
  const problem = createProblemDetails(status, title, detail, type, instance, additionalData);
  
  // Adicionar headers padrão de tracing
  const defaultHeaders = {
    'Content-Type': 'application/problem+json',
    'X-Request-Id': headers?.['X-Request-Id'] || 'no-request-id',
    'X-Trace-Id': headers?.['X-Trace-Id'] || 'no-trace-id',
    'X-Span-Id': headers?.['X-Span-Id'] || 'no-span-id',
  };

  // Create mock response for testing
  const response = {
    status: (code: number) => ({ json: (data: any) => ({ status: code, body: data, headers: { ...defaultHeaders, ...headers } }) }),
    json: (data: any) => ({ status, body: data, headers: { ...defaultHeaders, ...headers } })
  } as any;

  return response.json(problem);
}

/**
 * Handler de erro global com logging e tracing
 */
export function handleError(
  error: Error | any,
  status: number = 500,
  title: string = 'Internal Server Error',
  detail?: string,
  request?: Request
): any {
  const requestId = request?.headers['x-request-id'] as string || 'no-request-id';
  
  // Log do erro com contexto
  tracedLogger.error(title, error, {
    status,
    detail,
    requestId,
    url: request?.url,
    method: request?.method,
  });

  // Criar Problem Details
  const problem = createProblemDetails(
    status,
    title,
    detail || error.message,
    undefined,
    request?.url,
    {
      error: error.name || 'Error',
      message: error.message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
    }
  );

  return createErrorResponse(
    status,
    problem.title,
    problem.detail,
    problem.type,
    problem.instance,
    { ...problem, traceId: problem.traceId, spanId: problem.spanId, requestId },
    {
      'X-Request-Id': requestId,
    }
  );
}

/**
 * Erros comuns pré-definidos
 */
export const CommonErrors = {
  BAD_REQUEST: (detail?: string, errors?: Record<string, string[]>) => 
    createProblemDetails(400, 'Bad Request', detail, undefined, undefined, { errors }),
  
  UNAUTHORIZED: (detail?: string) => 
    createProblemDetails(401, 'Unauthorized', detail),
  
  FORBIDDEN: (detail?: string) => 
    createProblemDetails(403, 'Forbidden', detail),
  
  NOT_FOUND: (resource?: string, id?: string) => 
    createProblemDetails(404, 'Not Found', `${resource || 'Resource'} not found`, undefined, id),
  
  CONFLICT: (detail?: string) => 
    createProblemDetails(409, 'Conflict', detail),
  
  UNPROCESSABLE_ENTITY: (detail?: string, errors?: Record<string, string[]>) => 
    createProblemDetails(422, 'Unprocessable Entity', detail, undefined, undefined, { errors }),
  
  TOO_MANY_REQUESTS: (detail?: string, retryAfter?: number) => 
    createProblemDetails(429, 'Too Many Requests', detail, undefined, undefined, { retryAfter }),
  
  INTERNAL_SERVER_ERROR: (detail?: string) => 
    createProblemDetails(500, 'Internal Server Error', detail),
  
  SERVICE_UNAVAILABLE: (detail?: string) => 
    createProblemDetails(503, 'Service Unavailable', detail),
};

/**
 * Middleware para tratamento de erros com Problem Details
 */
export function errorHandlerMiddleware(handler: (req: Request, res: Response) => Promise<any>) {
  return async (req: Request, res: Response) => {
    try {
      return await handler(req, res);
    } catch (error) {
      const errorResponse = handleError(error, 500, 'Internal Server Error', undefined, req);
      return res.status(errorResponse.status).json(errorResponse.body);
    }
  };
}