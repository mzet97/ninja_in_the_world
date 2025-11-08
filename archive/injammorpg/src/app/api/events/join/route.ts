import { NextRequest, NextResponse } from 'next/server';
import { withIdempotency } from '@/lib/idempotency/middleware';
import { createIdempotencyService } from '@/lib/idempotency/service';
import { tracingMiddleware } from '@/lib/observability/middleware';
import { supabase } from '@/lib/supabase';

// Handler principal para participar de evento
async function joinEventHandler(request: NextRequest, { userId }: { userId: string }) {
  try {
    const body = await request.json();
    const { eventId } = body;

    if (!eventId) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Bad Request',
          status: 400,
          detail: 'Event ID is required',
          instance: request.url,
        },
        { status: 400 }
      );
    }

    // Verificar se o evento existe e está ativo
    const { data: event, error: eventError } = await supabase
      .from('eventos')
      .select('*')
      .eq('id', eventId)
      .single();

    if (eventError || !event) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Event not found',
          instance: request.url,
        },
        { status: 404 }
      );
    }

    if (event.status !== 'ativo') {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Event is not active',
          instance: request.url,
        },
        { status: 409 }
      );
    }

    // Verificar se o evento ainda está dentro do prazo
    const now = new Date();
    const eventStartDate = new Date(event.data_inicio);
    const eventEndDate = new Date(event.data_fim);

    if (now < eventStartDate || now > eventEndDate) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Event is outside participation period',
          instance: request.url,
        },
        { status: 409 }
      );
    }

    // Verificar se o usuário já não está participando
    const { data: existingParticipation } = await supabase
      .from('participacoes_evento')
      .select('*')
      .eq('evento_id', eventId)
      .eq('jogador_id', userId)
      .single();

    if (existingParticipation) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Already participating in this event',
          instance: request.url,
        },
        { status: 409 }
      );
    }

    // Criar participação no evento
    const { data: participation, error: participationError } = await supabase
      .from('participacoes_evento')
      .insert({
        evento_id: eventId,
        jogador_id: userId,
        pontos_evento: 0,
        recompensas_recebidas: [],
        data_participacao: new Date().toISOString(),
      })
      .select()
      .single();

    if (participationError) {
      return NextResponse.json(
        {
          type: 'about:blank',
          title: 'Internal Server Error',
          status: 500,
          detail: 'Failed to join event',
          instance: request.url,
        },
        { status: 500 }
      );
    }

    // Retornar sucesso com os dados da participação
    return NextResponse.json({
      success: true,
      data: {
        participation: participation,
        event: event,
      },
    });

  } catch (error) {
    console.error('Error joining event:', error);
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
  withIdempotency(joinEventHandler, {
    service: createIdempotencyService(),
    endpoint: '/api/events/join',
  })
);