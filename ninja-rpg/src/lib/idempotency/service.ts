import { IdempotencyRecord, IdempotencyService } from './types';

export function createIdempotencyService(ttlMs = 10 * 60 * 1000): IdempotencyService {
  const store = new Map<string, IdempotencyRecord>();

  function keyOf(key: string, endpoint: string) {
    return `${endpoint}:${key}`;
  }

  return {
    get(key: string, endpoint: string) {
      const rec = store.get(keyOf(key, endpoint));
      if (!rec) return null;
      const expired = Date.now() - rec.createdAt > rec.ttlMs;
      if (expired) {
        store.delete(keyOf(key, endpoint));
        return null;
      }
      return rec;
    },
    set(record: IdempotencyRecord) {
      store.set(keyOf(record.key, record.endpoint), record);
    },
    cleanup() {
      const now = Date.now();
      for (const [k, rec] of store.entries()) {
        if (now - rec.createdAt > rec.ttlMs) store.delete(k);
      }
    },
  };
}