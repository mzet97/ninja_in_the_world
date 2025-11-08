import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Cliente com privilégios de serviço para operações administrativas
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Limpa chaves de idempotência expiradas do banco de dados
 * @param maxAgeInHours - Idade máxima em horas (padrão: 24)
 * @returns Número de chaves removidas
 */
export async function cleanupExpiredIdempotencyKeys(maxAgeInHours: number = 24): Promise<number> {
  try {
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - maxAgeInHours);

    const { data, error } = await supabaseAdmin
      .from('idempotency_keys')
      .delete()
      .lt('expires_at', cutoffDate.toISOString());

    if (error) {
      console.error('Error cleaning up expired idempotency keys:', error);
      return 0;
    }

    const count = data?.length || 0;
    console.log(`Cleaned up ${count} expired idempotency keys`);
    return count;

  } catch (error) {
    console.error('Unexpected error during cleanup:', error);
    return 0;
  }
}

/**
 * Agenda limpeza periódica de chaves expiradas
 * @param intervalInHours - Intervalo entre limpezas em horas (padrão: 6)
 * @param maxAgeInHours - Idade máxima em horas (padrão: 24)
 */
export function scheduleIdempotencyCleanup(
  intervalInHours: number = 6,
  maxAgeInHours: number = 24
): NodeJS.Timeout {
  const intervalMs = intervalInHours * 60 * 60 * 1000;
  
  console.log(`Scheduling idempotency cleanup every ${intervalInHours} hours`);
  
  const timer = setInterval(async () => {
    try {
      const cleanedCount = await cleanupExpiredIdempotencyKeys(maxAgeInHours);
      console.log(`Scheduled cleanup completed: ${cleanedCount} keys removed`);
    } catch (error) {
      console.error('Scheduled cleanup failed:', error);
    }
  }, intervalMs);

  // Executar limpeza imediata na primeira vez
  cleanupExpiredIdempotencyKeys(maxAgeInHours).then(count => {
    console.log(`Initial cleanup completed: ${count} keys removed`);
  });

  return timer;
}

/**
 * Função para executar limpeza manual (útil para testes e manutenção)
 */
export async function manualCleanup(): Promise<void> {
  console.log('Starting manual idempotency cleanup...');
  const count = await cleanupExpiredIdempotencyKeys();
  console.log(`Manual cleanup completed: ${count} keys removed`);
}

// Exportar funções para uso em scripts e testes
export const idempotencyCleanup = {
  cleanupExpiredKeys: cleanupExpiredIdempotencyKeys,
  schedule