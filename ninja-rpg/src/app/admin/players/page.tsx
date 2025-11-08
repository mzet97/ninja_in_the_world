import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { 
  UserPlus, 
  Download, 
  RefreshCw,
  TrendingUp,
  Users,
  UserCheck,
  UserX,
  AlertTriangle
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import PlayersList from '../components/PlayersList';

interface SearchParams {
  page?: string;
  search?: string;
  status?: string;
  levelMin?: string;
  levelMax?: string;
  village?: string;
  clan?: string;
  sortBy?: string;
  sortOrder?: string;
}

async function getCurrentAdmin() {
  const supabase = createServerComponentClient({ cookies });
  
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return null;
  }

  const { data: adminData, error: adminError } = await supabase
    .from('users')
    .select('id, email, role, permissions')
    .eq('id', user.id)
    .single();

  if (adminError || !adminData) {
    return null;
  }

  return adminData;
}

async function getPlayers(searchParams: SearchParams) {
  const supabase = createServerComponentClient({ cookies });
  
  const page = parseInt(searchParams.page || '1');
  const pageSize = 20;
  const offset = (page - 1) * pageSize;

  // Construir query base
  let query = supabase
    .from('users')
    .select(`
      *,
      characters (
        id,
        name,
        level,
        experience,
        village,
        clan,
        health,
        max_health,
        chakra,
        max_chakra
      )
    `, { count: 'exact' });

  // Aplicar filtros
  if (searchParams.search) {
    const searchTerm = searchParams.search.toLowerCase();
    query = query.or(`email.ilike.%${searchTerm}%,username.ilike.%${searchTerm}%`);
  }

  if (searchParams.status) {
    switch (searchParams.status) {
      case 'active':
        query = query.eq('is_active', true).eq('is_banned', false);
        break;
      case 'inactive':
        query = query.eq('is_active', false);
        break;
      case 'banned':
        query = query.eq('is_banned', true);
        break;
    }
  }

  if (searchParams.levelMin || searchParams.levelMax) {
    // Para filtrar por nível, precisamos filtrar na tabela characters
    if (searchParams.levelMin) {
      query = query.gte('characters.level', parseInt(searchParams.levelMin));
    }
    if (searchParams.levelMax) {
      query = query.lte('characters.level', parseInt(searchParams.levelMax));
    }
  }

  if (searchParams.village) {
    query = query.ilike('characters.village', `%${searchParams.village}%`);
  }

  if (searchParams.clan) {
    query = query.ilike('characters.clan', `%${searchParams.clan}%`);
  }

  // Ordenação
  const sortBy = searchParams.sortBy || 'created_at';
  const sortOrder = searchParams.sortOrder || 'desc';
  query = query.order(sortBy, { ascending: sortOrder === 'asc' });

  // Paginação
  query = query.range(offset, offset + pageSize - 1);

  const { data: playersData, error, count } = await query;

  if (error) {
    console.error('Erro ao buscar jogadores:', error);
    return { players: [], total: 0, error: error.message };
  }

  const totalPages = Math.ceil((count || 0) / pageSize);

  return {
    players: playersData || [],
    total: count || 0,
    totalPages,
    currentPage: page,
    pageSize,
    error: null
  };
}

async function getDashboardStats() {
  const supabase = createServerComponentClient({ cookies });
  
  try {
    // Estatísticas gerais
    const { count: totalPlayers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true });

    const { count: activePlayers } = await supabase
      .from('users')
      .eq('is_active', true)
      .select('*', { count: 'exact', head: true });

    const { count: bannedPlayers } = await supabase
      .from('users')
      .eq('is_banned', true)
      .select('*', { count: 'exact', head: true });

    // Jogadores novos (últimos 30 dias)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { count: newPlayers } = await supabase
      .from('users')
      .gte('created_at', thirtyDaysAgo.toISOString())
      .select('*', { count: 'exact', head: true });

    return {
      total: totalPlayers || 0,
      active: activePlayers || 0,
      banned: bannedPlayers || 0,
      new: newPlayers || 0
    };
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    return {
      total: 0,
      active: 0,
      banned: 0,
      new: 0
    };
  }
}

export default async function AdminPlayersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const admin = await getCurrentAdmin();
  
  if (!admin) {
    redirect('/admin/login');
  }

  // Verificar permissões
  if (!admin.permissions?.includes('players.read')) {
    redirect('/admin');
  }

  const [playersData, stats] = await Promise.all([
    getPlayers(searchParams),
    getDashboardStats()
  ]);

  const filters = {
    search: searchParams.search,
    status: searchParams.status,
    levelMin: searchParams.levelMin ? parseInt(searchParams.levelMin) : undefined,
    levelMax: searchParams.levelMax ? parseInt(searchParams.levelMax) : undefined,
    village: searchParams.village,
    clan: searchParams.clan,
    sortBy: searchParams.sortBy,
    sortOrder: searchParams.sortOrder
  };

  const pagination = {
    currentPage: playersData.currentPage,
    totalPages: playersData.totalPages,
    totalItems: playersData.total,
    pageSize: playersData.pageSize
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gerenciar Jogadores</h1>
            <p className="mt-1 text-sm text-gray-600">
              Visualize, edite e gerencie todos os jogadores do sistema
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </button>
            <Link
              href="/admin/players/new"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Novo Jogador
            </Link>
          </div>
        </div>

        {/* Cards de estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total de Jogadores</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.total.toLocaleString('pt-BR')}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <UserCheck className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Jogadores Ativos</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.active.toLocaleString('pt-BR')}</p>
                <p className="text-xs text-green-600 mt-1">
                  {stats.total > 0 ? `${Math.round((stats.active / stats.total) * 100)}%` : '0%'} ativos
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <UserX className="h-8 w-8 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Jogadores Banidos</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.banned.toLocaleString('pt-BR')}</p>
                <p className="text-xs text-red-600 mt-1">
                  {stats.total > 0 ? `${Math.round((stats.banned / stats.total) * 100)}%` : '0%'} banidos
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Novos (30 dias)</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.new.toLocaleString('pt-BR')}</p>
                <p className="text-xs text-purple-600 mt-1">
                  Novos cadastros
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Mensagem de erro se houver */}
        {playersData.error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <AlertTriangle className="h-5 w-5 text-red-400" />
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Erro ao carregar jogadores</h3>
                <p className="text-sm text-red-700 mt-1">{playersData.error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Lista de jogadores */}
        <PlayersList 
          players={playersData.players} 
          pagination={pagination}
          filters={filters}
        />
      </div>
    </AdminLayout>
  );
}