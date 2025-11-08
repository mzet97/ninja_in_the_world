import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface CraftingRequest {
  recipeId: string;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body: CraftingRequest = await request.json();
    const { recipeId } = body;
    if (!recipeId) {
      return NextResponse.json({ success: false, error: 'recipeId is required' }, { status: 400 });
    }

    // Resolve character
    const { data: character } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', user.id)
      .single();
    if (!character) {
      return NextResponse.json({ success: false, error: 'Character not found' }, { status: 404 });
    }

    // Recipe lookup: in absence of dedicated table, reuse items.atributos.receita
    const { data: recipe } = await supabase
      .from('items')
      .select('id, nome, atributos')
      .eq('id', recipeId)
      .single();
    if (!recipe || !recipe.atributos?.requisitos) {
      return NextResponse.json({ success: false, error: 'Recipe not found or invalid' }, { status: 404 });
    }

    const requisitos: Array<{ item_id: string; quantidade: number }> = recipe.atributos.requisitos;
    // Check inventory
    for (const req of requisitos) {
      const { data: inv } = await supabase
        .from('inventario')
        .select('id, quantidade')
        .eq('character_id', character.id)
        .eq('item_id', req.item_id)
        .single();
      if (!inv || inv.quantidade < req.quantidade) {
        return NextResponse.json({ success: false, error: 'Missing materials' }, { status: 400 });
      }
    }

    // Consume materials
    for (const req of requisitos) {
      const { data: inv } = await supabase
        .from('inventario')
        .select('id, quantidade')
        .eq('character_id', character.id)
        .eq('item_id', req.item_id)
        .single();
      if (inv) {
        await supabase
          .from('inventario')
          .update({ quantidade: inv.quantidade - req.quantidade })
          .eq('id', inv.id);
      }
    }

    // Produce crafted item (assume recipe produces one item: atributos.result_item_id)
    const resultItemId: string | undefined = recipe.atributos?.result_item_id;
    if (!resultItemId) {
      return NextResponse.json({ success: false, error: 'Invalid recipe result' }, { status: 400 });
    }

    // Upsert crafted item in inventory
    const { data: existing } = await supabase
      .from('inventario')
      .select('id, quantidade')
      .eq('character_id', character.id)
      .eq('item_id', resultItemId)
      .single();
    if (existing) {
      await supabase
        .from('inventario')
        .update({ quantidade: existing.quantidade + 1 })
        .eq('id', existing.id);
    } else {
      await supabase
        .from('inventario')
        .insert({
          user_id: user.id,
          character_id: character.id,
          item_id: resultItemId,
          quantidade: 1,
        });
    }

    return NextResponse.json({ success: true, data: { craftedItemId: resultItemId } });
  } catch (err) {
    console.error('Erro em crafting/create:', err);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}