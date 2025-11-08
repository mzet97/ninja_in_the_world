import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createQueryParser, buildSqlQuery, createPaginatedResponse } from '@/utils/query-parser'
import { ProblemDetails } from '@/types/problem-details'

// Configuração específica para eventos
const eventQueryOptions = {
  allowedSortFields: ['nome', 'data_inicio', 'data_fim', 'tipo', 'recompensa', 'participantes_max', 'created_at'],
  allowedFilterFields: ['tipo', 'status', 'recompensa_tipo'],
  defaultSort: 'data_inicio',
  defaultPageSize: 10,
  maxPageSize: 50
};

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Parse query parameters
    const parseQuery = createQueryParser(eventQueryOptions);
    const queryParams = parseQuery(request);

    // Verificar se houve erro no parse
    if ('status' in queryParams) {
      return NextResponse.json(queryParams as ProblemDetails, { status: queryParams.status });
    }

    const parsedParams = queryParams;
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { 
          type: 'https://tools.ietf.org/html/rfc9457#section-4.1',
          title: 'Não autorizado',
          status: 401,
          detail: 'Usuário não autenticado',
          instance: request.url,
          traceId: crypto.randomUUID()
        } as ProblemDetails,
        { status: 401 }
      )
    }

    // Get character info
    const { data: character } = await supabase
      .from('personagens')
      .select('id, nivel, vilarejo')
      .eq('usuario_id', user.id)
      .single()

    if (!character) {
      return NextResponse.json(
        { 
          type: 'https://tools.ietf.org/html/rfc9457#section-4.5',
          title: 'Recurso não encontrado',
          status: 404,
          detail: 'Personagem não encontrado',
          instance: request.url,
          traceId: crypto.randomUUID()
        } as ProblemDetails,
        { status: 404 }
      )
    }

    // Construir query SQL para eventos
    const { query, count } = buildSqlQuery(
      'eventos',
      `
        id, nome, descricao, tipo, data_inicio, data_fim, recompensa, 
        participantes_max, participantes_atual, requisitos_nivel, vilarejo_id, created_at
      `,
      parsedParams,
      `data_fim >= NOW() AND (requisitos_nivel <= ${character.nivel} OR requisitos_nivel IS NULL)`,
      'data_inicio ASC'
    );

    // Execute the query
    const { data: events, error } = await supabase.rpc('execute_sql', {
      query: query
    });

    if (error) {
      console.error('Error fetching events:', error)
      return NextResponse.json(
        { 
          type: 'https://tools.ietf.org/html/rfc9457#section-4.6',
          title: 'Erro interno do servidor',
          status: 500,
          detail: 'Erro ao buscar eventos',
          instance: request.url,
          traceId: crypto.randomUUID()
        } as ProblemDetails,
        { status: 500 }
      )
    }

    return createPaginatedResponse(
      events,
      parsedParams.pagination,
      count
    );

  } catch (error) {
    console.error('Error in events API:', error)
    return NextResponse.json(
      { 
        type: 'https://tools.ietf.org/html/rfc9457#section-4.6',
        title: 'Erro interno do servidor',
        status: 500,
        detail: 'Erro inesperado ao processar requisição',
        instance: request.url,
        traceId: crypto.randomUUID()
      } as ProblemDetails,
      { status: 500 }
    )
  }
}