import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface MarketplaceItem {
  id: string;
  item_id: string;
  nome: string;
  descricao?: string;
  preco: number;
  quantidade: number;
  vendedor_id?: string;
  created_at?: string;
}

function problem(status: number, title: string, detail: string, instance: string) {
  return { success: false, error: { type: '/errors/problem', title, status, detail, instance } };
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const taxRate = Number(url.searchParams.get('tax') ?? '0.05');
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('marketplace_items')
      .select('id,item_id,nome,descricao,preco,quantidade,vendedor_id,created_at')
      .order('created_at', { ascending: false });

    if (error) {
      // Fallback mock se a tabela não existir
      const mock: MarketplaceItem[] = [
        { id: 'mk-1', item_id: 'itm-1', nome: 'Kunai', descricao: 'Arma leve ninja', preco: 250, quantidade: 3 },
        { id: 'mk-2', item_id: 'itm-2', nome: 'Pergaminho de Jutsu', descricao: 'Habilidade rara', preco: 1200, quantidade: 1 },
      ];
      return NextResponse.json({
        success: true,
        data: mock.map(m => ({ ...m, precoComImposto: Math.round(m.preco * (1 + taxRate)) })),
        meta: { taxRate, source: 'mock' },
      });
    }

    const items = (data || []).map(m => ({
      ...m,
      precoComImposto: Math.round((m.preco ?? 0) * (1 + taxRate)),
    }));
    return NextResponse.json({ success: true, data: items, meta: { taxRate, source: 'db' } });
  } catch (err) {
    console.error('Marketplace GET error:', err);
    return NextResponse.json(problem(500, 'Internal Server Error', 'Unexpected error listing marketplace items', request.url), { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const body = await request.json();
    const { itemId, nome, descricao, preco, quantidade } = body || {};
    if (!itemId || !nome || typeof preco !== 'number' || typeof quantidade !== 'number') {
      return NextResponse.json(problem(400, 'Validation Failed', 'Campos obrigatórios: itemId, nome, preco, quantidade', request.url), { status: 400 });
    }
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json(problem(401, 'Unauthorized', 'É necessário estar autenticado', request.url), { status: 401 });
    }

    const record = {
      item_id: itemId,
      nome,
      descricao: descricao ?? null,
      preco,
      quantidade,
      vendedor_id: user.id,
    };

    const { data, error } = await supabase.from('marketplace_items').insert(record).select('id').single();
    if (error) {
      // Sem tabela: retornar como stub, para permitir UI end-to-end
      return NextResponse.json({ success: true, data: { id: `stub-${Date.now()}`, ...record }, meta: { source: 'stub' } });
    }
    return NextResponse.json({ success: true, data: { id: data?.id, ...record }, meta: { source: 'db' } });
  } catch (err) {
    console.error('Marketplace POST error:', err);
    return NextResponse.json(problem(500, 'Internal Server Error', 'Unexpected error creating marketplace item', request.url), { status: 500 });
  }
}