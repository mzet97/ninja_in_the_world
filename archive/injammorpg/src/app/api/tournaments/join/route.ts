import { NextRequest, NextResponse } from 'next/server';
import { tracingMiddleware } from '@/lib/observability/middleware';
import { withIdempotency } from '@/lib/idempotency/middleware';
import { createIdempotencyService } from '@/lib/idempotency/service';
import { supabase } from '@/lib/supabase';

// Handler principal para entrar em torneio
async function joinTournamentHandler(request: NextRequest, { userId }: { userId: string }) {
  try {
    const body = await request.json();
    const { tournamentId } = body;

    if (!tournamentId) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Bad Request',
          status: 400,
          detail: 'Tournament ID is required',
          instance: request.url,
        },
        { status: 400 }
      );
    }

    // Verificar se o torneio existe e está aberto
    const { data: tournament, error: tournamentError } = await supabase
      .from('torneios')
      .select('*')
      .eq('id', tournamentId)
      .single();

    if (tournamentError || !tournament) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Tournament not found',
          instance: request.url,
        },
        { status: 404 }
      );
    }

    if (tournament.status !== 'aberto') {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Tournament is not open for registration',
          instance: request.url,
        },
        { status: 409 }
      );
    }

    // Verificar se o usuário já não está no torneio
    const { data: existingParticipant } = await supabase
      .from('participantes_torneio')
      .select('*')
      .eq('torneio_id', tournamentId)
      .eq('jogador_id', userId)
      .single();

    if (existingParticipant) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Already registered for this tournament',
          instance: request.url,
        },
        { status: 409 }
      );
    }

    // Verificar requisitos de nível
    const { data: player } = await supabase
      .from('jogadores')
      .select('nivel')
      .eq('id', userId)
      .single();

    if (!player || player.nivel < tournament.nivel_minimo) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Forbidden',
          status: 403,
          detail: 'Player level too low for this tournament',
          instance: request.url,
        },
        { status: 403 }
      );
    }

    // Inscrever jogador no torneio
    const { data: participant, error: participantError } = await supabase
      .from('participantes_torneio')
      .insert({
        torneio_id: tournamentId,
        jogador_id: userId,
        posicao_ranking: null,
        pontos_torneio: 0,
        data_inscricao: new Date().toISOString(),
      })
      .select()
      .single();

    if (participantError) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Internal Server Error',
          status: 500,
          detail: 'Failed to join tournament',
          instance: request.url,
        },
        { status: 500 }
      );
    }

    // Retornar sucesso com os dados da inscrição
    return NextResponse.json({
      success: true,
      data: {
        participant: participant,
        tournament: tournament,
      },
    });

  } catch (error) {
    console.error('Error joining tournament:', error);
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
  withIdempotency(joinTournamentHandler, {
    service: createIdempotencyService(),
    endpoint: '/api/tournaments/join',
  })
);