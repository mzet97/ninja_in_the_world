export type EdgeLogBase = {
  requestId?: string;
  traceId?: string;
  spanId?: string;
  component?: string;
};

export const tracedLoggerEdge = {
  info(msg: string, meta: EdgeLogBase = {}) {
    console.log(JSON.stringify({ level: 'info', msg, ...meta }));
  },
  warn(msg: string, meta: EdgeLogBase = {}) {
    console.warn(JSON.stringify({ level: 'warn', msg, ...meta }));
  },
  error(msg: string, meta: EdgeLogBase = {}) {
    console.error(JSON.stringify({ level: 'error', msg, ...meta }));
  },
  debug(msg: string, meta: EdgeLogBase = {}) {
    console.debug(JSON.stringify({ level: 'debug', msg, ...meta }));
  },
  http(meta: EdgeLogBase & { method: string; path: string; status?: number; durationMs?: number }) {
    console.log(
      JSON.stringify({ level: 'http', msg: 'edge-http', ...meta })
    );
  },
};