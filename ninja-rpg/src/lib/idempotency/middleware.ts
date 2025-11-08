import { NextRequest, NextResponse } from 'next/server';
import { IdempotencyService } from './types';
import { createIdempotencyService } from './service';

type WithIdempotencyOptions = {
  service?: IdempotencyService;
  endpoint: string;
};

export function withIdempotency(
  handler: (req: NextRequest) => Promise<NextResponse>,
  opts: WithIdempotencyOptions
) {
  const service = opts.service ?? createIdempotencyService();
  return async (req: NextRequest) => {
    const key = req.headers.get('Idempotency-Key') || req.headers.get('idempotency-key');
    if (!key) return handler(req);

    const cached = service.get(key, opts.endpoint);
    if (cached) {
      return new NextResponse(JSON.stringify(cached.body), {
        status: cached.status,
        headers: cached.headers,
      });
    }

    const res = await handler(req);
    const body = await res.clone().json().catch(() => null);
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => (headers[k] = v));
    service.set({
      key,
      endpoint: opts.endpoint,
      createdAt: Date.now(),
      ttlMs: 10 * 60 * 1000,
      status: res.status,
      body: body ?? { ok: true },
      headers,
    });
    return res;
  };
}