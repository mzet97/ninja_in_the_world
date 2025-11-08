import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface UseItemRequest {
  itemId: string; // UUID do item na tabela items
  characterId?: string; // opcional, caso já resolva client-side
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  try {
    const body: UseItemRequest = await request.json();
    const userId = request.headers.get('x-user-id');
    const headerCharacterId = request.headers.get('x-character-id');

    if (!userId) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'User ID is required',
          instance: request.url,
        },
      }, { status: 401 });
    }

    if (!body.itemId) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/validation-failed',
          title: 'Validation Failed',
          status: 400,
          detail: 'Missing itemId',
          instance: request.url,
        },
      }, { status: 400 });
    }

    // Resolver characterId
    let characterId = body.characterId || headerCharacterId || null;
    if (!characterId) {
      const { data: character } = await supabase
        .from('characters')
        .select('id')
        .eq('user_id', userId)
        .single();
      characterId = character?.id || null;
    }
    if (!characterId) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Character not found',
          instance: request.url,
        },
      }, { status: 404 });
    }

    // Verificar se item é consumível e existe no inventário (RLS garante propriedade)
    const { data: item } = await supabase
      .from('items')
      .select('id, tipo, atributos')
      .eq('id', body.itemId)
      .single();
    if (!item || (item.tipo !== 'consumivel' && item.tipo !== 'consumível' && item.tipo !== 'consumable')) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/validation-failed',
          title: 'Invalid Item',
          status: 400,
          detail: 'Item must be consumable',
          instance: request.url,
        },
      }, { status: 400 });
    }

    const { data: inv } = await supabase
      .from('inventario')
      .select('id, quantidade')
      .eq('item_id', body.itemId)
      .eq('character_id', characterId)
      .single();
    if (!inv || inv.quantidade <= 0) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Item not found in inventory',
          instance: request.url,
        },
      }, { status: 404 });
    }

    // Aplicar efeito do item (ex.: energia/vida +N)
    const heal = (item.atributos?.heal as number) || 20; // padrão
    const { data: stats } = await supabase
      .from('estatisticas_ninja')
      .select('vida, energia_maxima, ninja_id')
      .eq('ninja_id', characterId)
      .single();
    const newVida = Math.min((stats?.energia_maxima ?? 100), (stats?.vida ?? 0) + heal);
    await supabase
      .from('estatisticas_ninja')
      .update({ vida: newVida })
      .eq('ninja_id', characterId);

    // Decrementar item no inventário
    await supabase
      .from('inventario')
      .update({ quantidade: inv.quantidade - 1 })
      .eq('id', inv.id);

    return NextResponse.json({
      success: true,
      data: {
        itemId: body.itemId,
        characterId,
        healed: heal,
        newVida,
      },
    });
  } catch (err) {
    console.error('Erro em use-item:', err);
    return NextResponse.json({
      success: false,
      error: {
        type: '/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'An unexpected error occurred',
        instance: request.url,
      },
    }, { status: 500 });
  }
}