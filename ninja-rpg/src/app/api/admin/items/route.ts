import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      );
    }

    // Verificar permissão
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      );
    }

    // Verificar se o usuário tem permissão para criar itens
    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role, permissions')
      .eq('id', user.id)
      .single();

    if (adminError || !adminUser) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403 }
      );
    }

    const permissions = adminUser.permissions || [];
    if (!permissions.includes('items.create')) {
      return NextResponse.json(
        { error: 'Permissão insuficiente' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      name,
      description,
      type,
      rarity,
      level_required,
      price,
      currency,
      stats,
      effects,
      stackable,
      max_stack,
      tradeable,
      droppable
    } = body;

    // Validações
    if (!name || name.trim().length < 2) {
      return NextResponse.json(
        { error: 'Nome do item deve ter pelo menos 2 caracteres' },
        { status: 400 }
      );
    }

    if (!description || description.trim().length < 10) {
      return NextResponse.json(
        { error: 'Descrição deve ter pelo menos 10 caracteres' },
        { status: 400 }
      );
    }

    if (!['weapon', 'armor', 'consumable', 'material', 'special'].includes(type)) {
      return NextResponse.json(
        { error: 'Tipo de item inválido' },
        { status: 400 }
      );
    }

    if (!['common', 'uncommon', 'rare', 'epic', 'legendary'].includes(rarity)) {
      return NextResponse.json(
        { error: 'Raridade inválida' },
        { status: 400 }
      );
    }

    if (level_required < 1 || level_required > 100) {
      return NextResponse.json(
        { error: 'Nível requerido deve estar entre 1 e 100' },
        { status: 400 }
      );
    }

    if (price < 0) {
      return NextResponse.json(
        { error: 'Preço não pode ser negativo' },
        { status: 400 }
      );
    }

    if (!['coins', 'gems'].includes(currency)) {
      return NextResponse.json(
        { error: 'Moeda inválida' },
        { status: 400 }
      );
    }

    if (stackable && max_stack < 1) {
      return NextResponse.json(
        { error: 'Máximo por pilha deve ser pelo menos 1' },
        { status: 400 }
      );
    }

    // Verificar se já existe um item com o mesmo nome
    const { data: existingItem } = await supabase
      .from('items')
      .select('id')
      .eq('name', name.trim())
      .single();

    if (existingItem) {
      return NextResponse.json(
        { error: 'Já existe um item com este nome' },
        { status: 400 }
      );
    }

    // Criar o item
    const itemData = {
      name: name.trim(),
      description: description.trim(),
      type,
      rarity,
      level_required,
      price,
      currency,
      stats: stats || {},
      effects: effects || [],
      stackable: stackable || false,
      max_stack: stackable ? max_stack : 1,
      tradeable: tradeable !== false,
      droppable: droppable !== false,
      created_by: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data: newItem, error: insertError } = await supabase
      .from('items')
      .insert(itemData)
      .select()
      .single();

    if (insertError) {
      console.error('Erro ao criar item:', insertError);
      return NextResponse.json(
        { error: 'Erro ao criar item' },
        { status: 500 }
      );
    }

    // Registrar log de atividade
    await supabase.from('admin_activity_logs').insert({
      admin_id: user.id,
      action: 'item_created',
      resource_type: 'item',
      resource_id: newItem.id,
      details: {
        name: newItem.name,
        type: newItem.type,
        rarity: newItem.rarity
      },
      created_at: new Date().toISOString()
    });

    return NextResponse.json({
      success: true,
      item: newItem
    });

  } catch (error) {
    console.error('Erro na API de criação de item:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verificar autenticação
    const authHeader = request.headers.get('authorization');
    if (!authHeader) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      );
    }

    // Verificar permissão
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      );
    }

    // Verificar se o usuário tem permissão para ler itens
    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role, permissions')
      .eq('id', user.id)
      .single();

    if (adminError || !adminUser) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403 }
      );
    }

    const permissions = adminUser.permissions || [];
    if (!permissions.includes('items.read')) {
      return NextResponse.json(
        { error: 'Permissão insuficiente' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    
    let query = supabase
      .from('items')
      .select('*', { count: 'exact' });

    // Filtros
    const search = searchParams.get('search');
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    const type = searchParams.get('type');
    if (type) {
      query = query.eq('type', type);
    }

    const rarity = searchParams.get('rarity');
    if (rarity) {
      query = query.eq('rarity', rarity);
    }

    const levelMin = searchParams.get('levelMin');
    if (levelMin) {
      query = query.gte('level_required', parseInt(levelMin));
    }

    const levelMax = searchParams.get('levelMax');
    if (levelMax) {
      query = query.lte('level_required', parseInt(levelMax));
    }

    // Ordenação
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Paginação
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    query = query.range(from, to);

    const { data, count, error } = await query;

    if (error) {
      console.error('Erro ao buscar itens:', error);
      return NextResponse.json(
        { error: 'Erro ao buscar itens' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      items: data || [],
      total: count || 0,
      page,
      pageSize
    });

  } catch (error) {
    console.error('Erro na API de listagem de itens:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}