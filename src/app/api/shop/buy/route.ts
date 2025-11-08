import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface BuyItemRequest {
  itemId: string;
  quantity?: number;
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: items, error } = await supabase
      .from('items')
      .select('id, nome, descricao, tipo, raridade, icon, stackable, atributos');

    if (error) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/internal-server-error',
          title: 'Internal Server Error',
          status: 500,
          detail: 'Failed to list shop items',
          instance: request.url,
        }
      }, { status: 500 });
    }

    const itemsWithPrice = (items || []).map(i => ({
      ...i,
      preco: (i.atributos?.preco as number) ?? (i.atributos?.price as number) ?? 100
    }));

    return NextResponse.json({ success: true, data: itemsWithPrice });
  } catch (err) {
    console.error('Erro listando itens da loja:', err);
    return NextResponse.json({
      success: false,
      error: {
        type: '/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'Unexpected error listing shop items',
        instance: request.url,
      }
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'User not authenticated',
          instance: request.url,
        }
      }, { status: 401 });
    }

    const body: BuyItemRequest = await request.json();
    const { itemId, quantity = 1 } = body;
    if (!itemId || quantity <= 0) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/validation-failed',
          title: 'Validation Failed',
          status: 400,
          detail: 'itemId and quantity (>0) are required',
          instance: request.url,
        }
      }, { status: 400 });
    }

    // Resolve character
    const { data: character } = await supabase
      .from('characters')
      .select('id, ryo')
      .eq('user_id', user.id)
      .single();
    if (!character) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Character not found for user',
          instance: request.url,
        }
      }, { status: 404 });
    }

    // Get item and price
    const { data: item } = await supabase
      .from('items')
      .select('id, nome, tipo, atributos, stackable')
      .eq('id', itemId)
      .single();
    if (!item) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Item not found',
          instance: request.url,
        }
      }, { status: 404 });
    }

    const price = (item.atributos?.preco as number) ?? (item.atributos?.price as number) ?? 100;
    const totalCost = price * quantity;
    const currentRyo = typeof character.ryo === 'number' ? character.ryo : Number(character.ryo) || 0;
    if (currentRyo < totalCost) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/payment-required',
          title: 'Ryo insuficiente',
          status: 402,
          detail: `Necessário ${totalCost} Ryo, possui ${currentRyo}`,
          instance: request.url,
        }
      }, { status: 402 });
    }

    // Deduct ryo
    const { error: ryoErr } = await supabase
      .from('characters')
      .update({ ryo: currentRyo - totalCost })
      .eq('id', character.id);
    if (ryoErr) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/internal-server-error',
          title: 'Failed to deduct ryo',
          status: 500,
          detail: ryoErr.message,
          instance: request.url,
        }
      }, { status: 500 });
    }

    // Upsert inventory entry
    const { data: inv } = await supabase
      .from('inventario')
      .select('id, quantidade')
      .eq('item_id', itemId)
      .eq('character_id', character.id)
      .single();

    if (inv) {
      await supabase
        .from('inventario')
        .update({ quantidade: inv.quantidade + quantity })
        .eq('id', inv.id);
    } else {
      await supabase
        .from('inventario')
        .insert({
          user_id: user.id,
          character_id: character.id,
          item_id: itemId,
          quantidade: quantity,
        });
    }

    return NextResponse.json({
      success: true,
      data: {
        itemId,
        quantity,
        newRyo: currentRyo - totalCost,
      }
    });
  } catch (err) {
    console.error('Erro em shop/buy:', err);
    return NextResponse.json({
      success: false,
      error: {
        type: '/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'Unexpected error buying item',
        instance: request.url,
      }
    }, { status: 500 });
  }
}