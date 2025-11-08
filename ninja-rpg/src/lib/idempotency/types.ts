export type IdempotencyRecord = {
  key: string;
  endpoint: string;
  createdAt: number;
  ttlMs: number;
  status: number;
  body: any;
  headers?: Record<string, string>;
};

export interface IdempotencyService {
  get(key: string, endpoint: string): IdempotencyRecord | null;
  set(record: IdempotencyRecord): void;
  cleanup(): void;
}