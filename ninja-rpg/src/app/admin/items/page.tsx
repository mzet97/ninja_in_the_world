import { createClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { getCurrentAdmin } from '../lib/auth';
import ItemsList from '../components/ItemsList';
import Link from 'next/link';
import { Plus, Download, RefreshCw, Package } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Item {
  id: string;
  name: string;
  description: string;
  type: 'weapon' | 'armor' | 'consumable' | 'material' | 'special';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  level_required: number;
  price: number;
  currency: 'coins' | 'gems';
  stats?: {
    attack?: number;
    defense?: number;
    health?: number;
    chakra?: number;
    speed?: number;
  };
  effects?: string[];
  stackable: boolean;
  max_stack: number;
  tradeable: boolean;
  droppable: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

async function getItems(searchParams: { [key: string]: string | undefined }) {
  try {
    let query = supabase
      .from('items')
      .select('*', { count: 'exact' });

    // Filtros
    if (searchParams.search) {
      query = query.or(`name.ilike.%${searchParams.search}%,description.ilike.%${searchParams.search}%`);
    }

    if (searchParams.type) {
      query = query.eq('type', searchParams.type);
    }

    if (searchParams.rarity) {
      query = query.eq('rarity', searchParams.rarity);
    }

    if (searchParams.levelMin) {
      query = query.gte('level_required', parseInt(searchParams.levelMin));
    }

    if (searchParams.levelMax) {
      query = query.lte('level_required', parseInt(searchParams.levelMax));
    }

    // Ordenação
    const sortBy = searchParams.sortBy || 'created_at';
    const sortOrder = searchParams.sortOrder || 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Paginação
    const page = parseInt(searchParams.page || '1');
    const pageSize = parseInt(searchParams.pageSize || '20');
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    query = query.range(from, to);

    const { data, count, error } = await query;

    if (error) {
      console.error('Erro ao buscar itens:', error);
      return { items: [], total: 0 };
    }

    return {
      items: data || [],
      total: count || 0
    };
  } catch (error) {
    console.error('Erro ao buscar itens:', error);
    return { items: [], total: 0 };
  }
}

async function getItemStats() {
  try {
    // Estatísticas básicas
    const { count: totalItems } = await supabase
      .from('items')
      .select('*', { count: 'exact', head: true });

    const { count: weapons } = await supabase
      .from('items')
      .eq('type', 'weapon')
      .select('*', { count: 'exact', head: true });

    const { count: armor } = await supabase
      .from('items')
      .eq('type', 'armor')
      .select('*', { count: 'exact', head: true });

    const { count: consumables } = await supabase
      .from('items')
      .eq('type', 'consumable')
      .select('*', { count: 'exact', head: true });

    const { count: legendaryItems } = await supabase
      .from('items')
      .eq('rarity', 'legendary')
      .select('*', { count: 'exact', head: true });

    return {
      totalItems: totalItems || 0,
      weapons: weapons || 0,
      armor: armor || 0,
      consumables: consumables || 0,
      legendaryItems: legendaryItems || 0
    };
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    return {
      totalItems: 0,
      weapons: 0,
      armor: 0,
      consumables: 0,
      legendaryItems: 0
    };
  }
}

export default async function ItemsPage({
  searchParams
}: {
  searchParams: { [key: string]: string | undefined }
}) {
  const admin = await getCurrentAdmin();
  
  if (!admin) {
    redirect('/admin/login');
  }

  // Verificar permissão
  if (!admin.permissions.includes('items.read')) {
    redirect('/admin/dashboard');
  }

  const [{ items, total }, stats] = await Promise.all([
    getItems(searchParams),
    getItemStats()
  ]);

  const page = parseInt(searchParams.page || '1');
  const pageSize = parseInt(searchParams.pageSize || '20');
  const totalPages = Math.ceil(total / pageSize);

  return (
    <AdminLayout user={admin}>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Gerenciar Itens</h1>
            <p className="text-gray-600 mt-1">
              Gerencie todos os itens do jogo, incluindo armas, armaduras, consumíveis e materiais.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Link
              href="/admin/items/new"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Novo Item
            </Link>
            <button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </button>
          </div>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Package className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total de Itens</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalItems}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Sword className="h-8 w-8 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Armas</p>
                <p className="text-2xl font-bold text-gray-900">{stats.weapons}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Shield className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Armaduras</p>
                <p className="text-2xl font-bold text-gray-900">{stats.armor}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Heart className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Consumíveis</p>
                <p className="text-2xl font-bold text-gray-900">{stats.consumables}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Star className="h-8 w-8 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Lendários</p>
                <p className="text-2xl font-bold text-gray-900">{stats.legendaryItems}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lista de Itens */}
        <ItemsList
          items={items}
          pagination={{
            currentPage: page,
            totalPages: totalPages,
            totalItems: total,
            pageSize: pageSize
          }}
          filters={{
            search: searchParams.search,
            type: searchParams.type,
            rarity: searchParams.rarity,
            levelMin: searchParams.levelMin ? parseInt(searchParams.levelMin) : undefined,
            levelMax: searchParams.levelMax ? parseInt(searchParams.levelMax) : undefined,
            sortBy: searchParams.sortBy,
            sortOrder: searchParams.sortOrder
          }}
        />
      </div>
    </AdminLayout>
  );
}