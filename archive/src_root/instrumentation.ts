import { initializeTelemetry } from './lib/observability/telemetry';

export async function register() {
  initializeTelemetry();
}