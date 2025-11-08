import type { ProblemDocument, ProblemDocumentExtension } from '../types/problem-details.ts';
import { randomUUID } from 'crypto';
import type { Request, Response, NextFunction } from 'express';

export interface TracingContext {
  traceId: string;
  spanId: string;
  requestId: string;
}

export function getTracingContext(req: Request): TracingContext | null {
  // First try to get from request object (set by tracing middleware)
  const existingContext = (req as any).tracingContext;
  if (existingContext) {
    return existingContext;
  }
  
  // If not found, extract from headers (for test cases or when tracing middleware is not used)
  const traceparent = req.headers.traceparent as string;
  const requestId = req.headers['x-request-id'] as string || randomUUID();
  
  if (traceparent) {
    const parts = traceparent.split('-');
    if (parts.length >= 4) {
      return {
        traceId: parts[1],
        spanId: parts[2],
        requestId
      };
    }
  }
  
  return {
    traceId: randomUUID().replace(/-/g, ''),
    spanId: randomUUID().replace(/-/g, '').substring(0, 16),
    requestId
  };
}

export interface ProblemDetailsOptions {
  includeExceptionDetails?: boolean;
  traceIdHeader?: string;
  includeTracingContext?: boolean;
}

export function createProblemDetailsMiddleware(options: ProblemDetailsOptions = {}) {
  const {
    includeExceptionDetails = process.env.NODE_ENV === 'development',
    traceIdHeader = 'X-Request-Id',
    includeTracingContext = true
  } = options;

  return (error: Error, req: Request, res: Response, next: NextFunction) => {
    const tracingContext = getTracingContext(req);
    const requestId = tracingContext?.requestId || req.headers[traceIdHeader.toLowerCase()] || 'unknown';

    // Determinar status code
    let statusCode = 500;
    let title = 'Internal Server Error';
    let detail = 'An error occurred while processing your request.';
    let type = 'about:blank';

    // Extrair informações do erro
    if (error.name === 'ValidationError') {
      statusCode = 400;
      title = 'Bad Request';
      detail = error.message;
      type = 'https://tools.ietf.org/html/rfc7231#section-6.5.1';
    } else if (error.name === 'UnauthorizedError') {
      statusCode = 401;
      title = 'Unauthorized';
      detail = error.message;
      type = 'https://tools.ietf.org/html/rfc7235#section-3.1';
    } else if (error.name === 'ForbiddenError') {
      statusCode = 403;
      title = 'Forbidden';
      detail = error.message;
      type = 'https://tools.ietf.org/html/rfc7231#section-6.5.3';
    } else if (error.name === 'NotFoundError') {
      statusCode = 404;
      title = 'Not Found';
      detail = error.message;
      type = 'https://tools.ietf.org/html/rfc7231#section-6.5.4';
    } else if (error.name === 'ConflictError') {
      statusCode = 409;
      title = 'Conflict';
      detail = error.message;
      type = 'https://tools.ietf.org/html/rfc7231#section-6.5.8';
    } else if (error.name === 'TooManyRequestsError') {
      statusCode = 429;
      title = 'Too Many Requests';
      detail = error.message;
      type = 'https://tools.ietf.org/html/rfc6585#section-4';
    }

    // Criar documento de problema
    const problemDocument: ProblemDocument = {
      type,
      title,
      status: statusCode,
      detail: includeExceptionDetails ? error.message : detail,
      instance: req.originalUrl
    };

    // Adicionar extensões
    const extensions: ProblemDocumentExtension = {};

    // Adicionar tracing context
    if (includeTracingContext && tracingContext) {
      extensions.traceId = tracingContext.traceId;
      extensions.spanId = tracingContext.spanId;
      extensions.requestId = tracingContext.requestId;
    }

    // Adicionar request ID
    extensions.requestId = requestId;

    // Adicionar timestamp
    extensions.timestamp = new Date().toISOString();

    // Adicionar detalhes de exceção em desenvolvimento
    if (includeExceptionDetails) {
      extensions.exception = {
        type: error.constructor.name,
        message: error.message,
        stack: error.stack
      };
    }

    // Combinar documento com extensões
    const response = { ...problemDocument, ...extensions };

    // Log do erro com contexto
    console.error('Problem Details:', {
      requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      ...(includeTracingContext && tracingContext && {
        traceId: tracingContext.traceId,
        spanId: tracingContext.spanId
      })
    });

    // Enviar resposta
    res.status(statusCode);
    res.setHeader('Content-Type', 'application/problem+json');
    res.setHeader(traceIdHeader, requestId);
    
    // Propagar tracing context nos headers
    if (tracingContext) {
      res.setHeader('traceparent', `00-${tracingContext.traceId}-${tracingContext.spanId}-01`);
    }

    res.json(response);
  };
}

// Classes de erro padronizadas
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends Error {
  constructor(message: string = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string = 'Not Found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string = 'Conflict') {
    super(message);
    this.name = 'ConflictError';
  }
}

export class TooManyRequestsError extends Error {
  constructor(message: string = 'Too Many Requests') {
    super(message);
    this.name = 'TooManyRequestsError';
  }
}