import { NextRequest, NextResponse } from 'next/server';
import { manualCleanup } from '@/lib/idempotency/cleanup';

export async function POST(request: NextRequest) {
  try {
    // Verificar autorização (exemplo simples - em produção usar auth adequada)
    const authHeader = request.headers.get('authorization');
    if (!authHeader || authHeader !== `Bearer ${process.env.CLEANUP_API_KEY}`) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Unauthorized',
          status: 401,
          detail: 'Invalid or missing authorization',
          instance: request.url,
        },
        { status: 401 }
      );
    }

    // Executar limpeza manual
    await manualCleanup();

    return NextResponse.json({
      success: true,
      message: 'Idempotency cleanup completed successfully',
    });

  } catch (error) {
    console.error('Error during cleanup:', error);
    return NextResponse.json(
      {
        type: 'about:blank',
        title: 'Internal Server Error',
        status: 500,
        detail: 'Failed to perform cleanup',
        instance: request.url,
      },
      { status