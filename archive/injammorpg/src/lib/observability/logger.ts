import winston from 'winston';
import { getCurrentTraceId, getCurrentSpanId, createStructuredLog } from './utils.ts';

/**
 * Configuração do Winston logger com OpenTelemetry integration
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'ninja-rpg-mmorg',
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
        winston.format.printf(({ level, message, timestamp, ...meta }) => {
          const traceId = getCurrentTraceId();
          const spanId = getCurrentSpanId();
          const base = `${timestamp} [${level}]: ${message}`;
          const tracing = traceId !== 'no-trace-id' ? ` (trace:${traceId}, span:${spanId})` : '';
          const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
          return `${base}${tracing}${metaStr}`;
        })
      ),
    }),
    
    // File transport para produção
    ...(process.env.NODE_ENV === 'production' ? [
      new winston.transports.File({ 
        filename: 'logs/error.log', 
        level: 'error',
        maxsize: 5242880, // 5MB
        maxFiles: 5,
      }),
      new winston.transports.File({ 
        filename: 'logs/combined.log',
        maxsize: 5242880, // 5MB
        maxFiles: 5,
      }),
    ] : []),
  ],
});

/**
 * Logger com suporte a tracing
 */
export const tracedLogger = {
  info: (message: string, data?: any) => {
    const log = createStructuredLog('info', message, data);
    logger.info(message, log);
  },

  warn: (message: string, data?: any) => {
    const log = createStructuredLog('warn', message, data);
    logger.warn(message, log);
  },

  error: (message: string, error?: Error | any, data?: any) => {
    const logData = {
      ...data,
      ...(error instanceof Error ? {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        }
      } : { error }),
    };
    const log = createStructuredLog('error', message, logData);
    logger.error(message, log);
  },

  debug: (message: string, data?: any) => {
    const log = createStructuredLog('debug', message, data);
    logger.debug(message, log);
  },

  // Métodos auxiliares para contextos específicos
  http: (method: string, url: string, status: number, duration: number, requestId?: string) => {
    tracedLogger.info('HTTP Request', {
      method,
      url,
      status,
      duration,
      requestId,
    });
  },

  database: (operation: string, table: string, duration: number, affectedRows?: number) => {
    tracedLogger.info('Database Operation', {
      operation,
      table,
      duration,
      affectedRows,
    });
  },

  business: (event: string, data: any) => {
    tracedLogger.info('Business Event', {
      event,
      data,
    });
  },

  security: (event: string, userId?: string, details?: any) => {
    tracedLogger.info('Security Event', {
      event,
      userId,
      details,
    });
  },
};

export default logger;