import { NextRequest, NextResponse } from 'next/server';
import { tracingMiddleware } from '@/lib/observability/middleware';
import { withIdempotency } from '@/lib/idempotency/middleware';
import { createIdempotencyService } from '@/lib/idempotency/service';
import { supabase } from '@/lib/supabase';

// Handler principal para iniciar missão
async function startMissionHandler(request: NextRequest, { userId }: { userId: string }) {
  try {
    const body = await request.json();
    const { missionId } = body;

    if (!missionId) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Bad Request',
          status: 400,
          detail: 'Mission ID is required',
          instance: request.url,
        },
        { status: 400 }
      );
    }

    // Verificar se a missão existe e está disponível
    const { data: mission, error: missionError } = await supabase
      .from('missoes')
      .select('*')
      .eq('id', missionId)
      .single();

    if (missionError || !mission) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Mission not found',
          instance: request.url,
        },
        { status: 404 }
      );
    }

    // Verificar se o usuário já não está fazendo esta missão
    const { data: existingProgress } = await supabase
      .from('progresso_missoes')
      .select('*')
      .eq('jogador_id', userId)
      .eq('missao_id', missionId)
      .single();

    if (existingProgress) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Mission already in progress',
          instance: request.url,
        },
        { status: 409 }
      );
    }

    // Criar progresso da missão
    const { data: progress, error: progressError } = await supabase
      .from('progresso_missoes')
      .insert({
        jogador_id: userId,
        missao_id: missionId,
        status: 'em_progresso',
        progresso_atual: 0,
        data_inicio: new Date().toISOString(),
      })
      .select()
      .single();

    if (progressError) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Internal Server Error',
          status: 500,
          detail: 'Failed to start mission',
          instance: request.url,
        },
        { status: 500 }
      );
    }

    // Retornar sucesso com os dados da missão iniciada
    return NextResponse.json({
      success: true,
      data: {
        missionProgress: progress,
        mission: mission,
      },
    });

  } catch (error) {
    console.error('Error starting mission:', error);
    return NextResponse.json(
      {
        type: 'about:blank',
        title: 'Internal Server Error',
        status: 500,
        detail: 'An unexpected error occurred',
        instance: request.url,
      },
      { status: 500 }
    );
  }
}

// Exportar handler com idempotência e tracing
export const POST = tracingMiddleware(
  withIdempotency(startMissionHandler, {
    service: createIdempotencyService(),
    endpoint: '/api/missions/start',
  })
);