import { trace } from '@opentelemetry/api';

export function getTracer(name = 'edge-middleware') {
  return trace.getTracer(name);
}