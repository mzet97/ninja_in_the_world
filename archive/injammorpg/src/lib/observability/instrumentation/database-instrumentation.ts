import { trace, SpanStatusCode, SpanKind } from '@opentelemetry/api';
import type { Span } from '@opentelemetry/api';
import { SemanticAttributes } from '@opentelemetry/semantic-conventions';

export interface DatabaseInstrumentationConfig {
  serviceName?: string;
  captureQueries?: boolean;
  maxQueryLength?: number;
  sanitizeQueries?: boolean;
}

export interface DatabaseQuery {
  sql: string;
  params?: any[];
  database?: string;
  table?: string;
  operation?: string;
}

export class DatabaseInstrumentation {
  private config: Required<DatabaseInstrumentationConfig>;

  constructor(config: DatabaseInstrumentationConfig = {}) {
    this.config = {
      serviceName: config.serviceName || 'database-client',
      captureQueries: config.captureQueries ?? true,
      maxQueryLength: config.maxQueryLength || 1000,
      sanitizeQueries: config.sanitizeQueries ?? true
    };
  }

  /**
   * Instrumenta uma query de banco de dados
   */
  instrumentQuery(
    query: DatabaseQuery,
    databaseType: string = 'sql'
  ): { span: Span; sanitizedQuery: DatabaseQuery } {
    const tracer = trace.getTracer(this.config.serviceName);
    
    // Determinar nome da operação
    const operation = query.operation || this.extractOperation(query.sql);
    const spanName = `${query.database || 'database'}.${operation}`;

    const span = tracer.startSpan(spanName, {
      kind: SpanKind.CLIENT,
      attributes: {
        [SemanticAttributes.DB_SYSTEM]: databaseType,
        [SemanticAttributes.DB_NAME]: query.database || 'unknown',
        [SemanticAttributes.DB_OPERATION]: operation,
        [SemanticAttributes.DB_STATEMENT]: this.sanitizeQuery(query.sql),
        'db.table': query.table || 'unknown',
        'db.query.length': query.sql.length,
        'db.params.count': query.params?.length || 0
      }
    });

    // Adicionar parâmetros como atributos se não forem sensíveis
    if (query.params && query.params.length > 0) {
      query.params.forEach((param, index) => {
        if (!this.isSensitiveParam(param)) {
          span.setAttribute(`db.param.${index}`, String(param));
        } else {
          span.setAttribute(`db.param.${index}`, '[REDACTED]');
        }
      });
    }

    const sanitizedQuery = {
      ...query,
      sql: this.sanitizeQuery(query.sql)
    };

    return { span, sanitizedQuery };
  }

  /**
   * Instrumenta o resultado da query
   */
  instrumentQueryResult(
    span: Span,
    result: any,
    error?: Error
  ): void {
    if (error) {
      span.recordException(error);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: error.message
      });
    } else {
      // Adicionar métricas do resultado
      if (result) {
        if (Array.isArray(result)) {
          span.setAttribute('db.rows_affected', result.length);
        } else if (typeof result === 'object' && 'affectedRows' in result) {
          span.setAttribute('db.rows_affected', result.affectedRows);
        } else if (typeof result === 'object' && 'rowCount' in result) {
          span.setAttribute('db.rows_affected', result.rowCount);
        }
      }

      span.setStatus({ code: SpanStatusCode.OK });
    }

    span.end();
  }

  /**
   * Instrumenta uma transação de banco de dados
   */
  instrumentTransaction(
    operation: string,
    database: string,
    isolationLevel?: string
  ): Span {
    const tracer = trace.getTracer(this.config.serviceName);
    
    const span = tracer.startSpan(`transaction.${operation}`, {
      kind: SpanKind.CLIENT,
      attributes: {
        [SemanticAttributes.DB_SYSTEM]: 'sql',
        [SemanticAttributes.DB_NAME]: database,
        [SemanticAttributes.DB_OPERATION]: operation,
        'db.transaction.isolation_level': isolationLevel || 'default'
      }
    });

    return span;
  }

  /**
   * Extrai operação SQL da query
   */
  private extractOperation(sql: string): string {
    const match = sql.trim().match(/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE)/i);
    return match ? match[1].toUpperCase() : 'UNKNOWN';
  }

  /**
   * Sanitiza query SQL para remoção de dados sensíveis
   */
  private sanitizeQuery(sql: string): string {
    if (!this.config.sanitizeQueries) {
      return sql.length > this.config.maxQueryLength 
        ? sql.substring(0, this.config.maxQueryLength) + '...[TRUNCATED]'
        : sql;
    }

    // Remover valores literais de strings e números
    let sanitized = sql
      // Remover strings entre aspas simples
      .replace(/'[^']*'/g, '?')
      // Remover strings entre aspas duplas
      .replace(/"[^"]*"/g, '?')
      // Remover números
      .replace(/\b\d+\b/g, '?')
      // Limitar tamanho
      .trim();

    if (sanitized.length > this.config.maxQueryLength) {
      sanitized = sanitized.substring(0, this.config.maxQueryLength) + '...[TRUNCATED]';
    }

    return sanitized;
  }

  /**
   * Verifica se um parâmetro é sensível
   */
  private isSensitiveParam(param: any): boolean {
    const sensitivePatterns = [
      /password/i,
      /secret/i,
      /token/i,
      /key/i,
      /auth/i,
      /credential/i
    ];

    const paramStr = String(param);
    return sensitivePatterns.some(pattern => pattern.test(paramStr));
  }
}

/**
 * Helper para instrumentar operações de banco de dados com async/await
 */
export async function withDatabaseInstrumentation<T>(
  operation: () => Promise<T>,
  query: DatabaseQuery,
  config?: DatabaseInstrumentationConfig
): Promise<T> {
  const instrumentation = new DatabaseInstrumentation(config);
  const { span } = instrumentation.instrumentQuery(query);

  try {
    const result = await operation();
    instrumentation.instrumentQueryResult(span, result);
    return result;
  } catch (error) {
    instrumentation.instrumentQueryResult(span, null, error as Error);
    throw error;
  }
}

/**
 * Decorator para instrumentar métodos de repositório
 */
export function InstrumentDatabaseQuery(databaseType: string = 'sql') {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    const instrumentation = new DatabaseInstrumentation({ serviceName: `${target.constructor.name}-database` });

    descriptor.value = async function (...args: any[]) {
      const query: DatabaseQuery = {
        sql: args[0] || 'unknown query',
        params: args.slice(1),
        operation: propertyKey.toUpperCase(),
        database: this.database || 'unknown'
      };

      const { span } = instrumentation.instrumentQuery(query, databaseType);

      try {
        const result = await originalMethod.apply(this, args);
        instrumentation.instrumentQueryResult(span, result);
        return result;
      } catch (error) {
        instrumentation.instrumentQueryResult(span, null, error as Error);
        throw error;
      }
    };

    return descriptor;
  };
}