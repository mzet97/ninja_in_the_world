import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createQueryParser, buildSqlQuery, createPaginatedResponse } from '@/utils/query-parser'
import { ProblemDetails } from '@/types/problem-details'

// Configuração específica para leilões
const auctionQueryOptions = {
  allowedSortFields: ['item_nome', 'valor_inicial', 'valor_atual', 'data_fim', 'created_at'],
  allowedFilterFields: ['tipo_item', 'status', 'vendedor_id'],
  defaultSort: 'data_fim',
  defaultPageSize: 10,
  maxPageSize: 50
};

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Parse query parameters
    const parseQuery = createQueryParser(auctionQueryOptions);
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

    // Construir query SQL para leilões ativos
    const { query, count } = buildSqlQuery(
      'leiloes',
      `
        id, item_id, item_nome, item_tipo, valor_inicial, valor_atual, 
        vendedor_id, comprador_id, data_fim, status, created_at
      `,
      parsedParams,
      "status = 'ativo' AND data_fim > NOW()",
      'data_fim ASC'
    );

    // Execute the query
    const { data: auctions, error } = await supabase.rpc('execute_sql', {
      query: query
    });

    if (error) {
      console.error('Error fetching auctions:', error)
      return NextResponse.json(
        { 
          type: 'https://tools.ietf.org/html/rfc9457#section-4.6',
          title: 'Erro interno do servidor',
          status: 500,
          detail: 'Erro ao buscar leilões',
          instance: request.url,
          traceId: crypto.randomUUID()
        } as ProblemDetails,
        { status: 500 }
      )
    }

    return createPaginatedResponse(
      auctions,
      parsedParams.pagination,
      count
    );

  } catch (error) {
    console.error('Error in auctions API:', error)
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

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Check authentication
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

    const body = await request.json()
    const { itemId, startingBid, durationHours = 24 } = body

    if (!itemId || !startingBid || startingBid <= 0) {
      return NextResponse.json(
        { 
          type: 'https://tools.ietf.org/html/rfc9457#section-4.2',
          title: 'Dados inválidos',
          status: 400,
          detail: 'Dados do leilão inválidos',
          instance: request.url,
          traceId: crypto.randomUUID(),
          errors: [
            { field: 'itemId', message: 'ID do item é obrigatório' },
            { field: 'startingBid', message: 'Lance inicial deve ser maior que zero' }
          ]
        } as ProblemDetails,
        { status: 400 }
      )
    }

    // Get character
    const { data: character, error: charError } = await supabase
      .from('personagens')
      .select('id, nome, nivel')
      .eq('usuario_id', user.id)
      .single()

    if (charError || !character) {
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

    // Verify item ownership
    const { data: item, error: itemError } = await supabase
      .from('marketplace_items')
      .select('*')
      .eq('id', itemId)
      .eq('vendedor_id', character.id)
      .eq('status', 'available')
      .single()

    if (itemError || !item) {
      return NextResponse.json(
        { 
          type: 'https://tools.ietf.org/html/rfc9457#section-4.5',
          title: 'Recurso não encontrado',
          status: 404,
          detail: 'Item não encontrado ou não pertence ao personagem',
          instance: request.url,
          traceId: crypto.randomUUID()
        } as ProblemDetails,
        { status: 404 }
      )
    }

    // Calculate end time
    const endTime = new Date()
    endTime.setHours(endTime.getHours() + durationHours)

    // Create auction
    const { data: auction, error: auctionError } = await supabase
      .from('leiloes')
      .insert({
        item_id: itemId,
        lance_inicial: startingBid,
        lance_atual: startingBid,
        data_inicio: new Date().toISOString(),
        data_fim: endTime.toISOString(),
        status: 'active',
        vendedor_id: character.id
      })
      .select()
      .single()

    if (auctionError) {
      console.error('Error creating auction:', auctionError)
      return NextResponse.json(
        { 
          type: 'https://tools.ietf.org/html/rfc9457#section-4.6',
          title: 'Erro interno do servidor',
          status: 500,
          detail: 'Erro ao criar leilão',
          instance: request.url,
          traceId: crypto.randomUUID()
        } as ProblemDetails,
        { status: 500 }
      )
    }

    return NextResponse.json({ 
      success: true, 
      auction,
      message: 'Auction created successfully!' 
    })
  } catch (error) {
    console.error('Auctions POST error:', error)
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