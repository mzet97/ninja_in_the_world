import { NextRequest, NextResponse } from 'next/server';
import { withIdempotency, createIdempotencyService } from '@/lib/idempotency';

export const runtime = 'nodejs';

async function handler(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !body.transformationId || !body.action) {
    return NextResponse.json({
      type: '/errors/validation-failed',
      title: 'Validation Failed',
      status: 400,
      detail: 'Missing required fields: transformationId or action',
      errors: {
        transformationId: !body?.transformationId ? ['Transformation ID is required'] : [],
        action: !body?.action ? ['Action is required'] : [],
      },
    }, { status: 400 });
  }

  // Demo: apenas ecoa a requisição como sucesso
  return NextResponse.json({
    success: true,
    data: {
      transformationId: body.transformationId,
      action: body.action,
      timestamp: new Date().toISOString(),
    },
  }, { status: 200 });
}

export const POST = withIdempotency(handler, {
  service: createIdempotencyService(),
  endpoint: '/api/transformations',
});