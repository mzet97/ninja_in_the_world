import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import AdminLayout from './components/AdminLayout';
import DashboardStats from './components/DashboardStats';
import DashboardCharts from './components/DashboardCharts';
import DashboardActivity from './components/DashboardActivity';
import { logoutAdmin } from './lib/auth';

async function getCurrentAdminUser() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );

  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      return null;
    }

    // Verificar se é um admin
    const { data: adminData, error: adminError } = await supabase
      .from('admin_users')
      .select(`
        *,
        admin_roles(*)
      `)
      .eq('id', user.id)
      .single();

    if (adminError || !adminData) {
      return null;
    }

    // Buscar permissões
    const { data: permissionsData } = await supabase
      .from('admin_permissions')
      .select('*')
      .eq('role_id', adminData.role_id);

    return {
      id: adminData.id,
      email: user.email || '',
      name: adminData.name || user.email || '',
      role: {
        id: adminData.admin_roles.id,
        name: adminData.admin_roles.name,
        level: adminData.admin_roles.level,
        permissions: permissionsData || [],
        description: adminData.admin_roles.description,
        isActive: adminData.admin_roles.is_active
      },
      avatar: adminData.avatar || user.user_metadata?.avatar_url,
      isActive: adminData.is_active,
      lastLoginAt: adminData.last_login_at,
      createdAt: adminData.created_at,
      updatedAt: adminData.updated_at,
      permissions: permissionsData || []
    };
  } catch (error) {
    console.error('Erro ao buscar usuário admin:', error);
    return null;
  }
}

async function getDashboardStats() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );

  try {
    // Buscar estatísticas básicas
    const [
      { count: totalPlayers },
      { count: activePlayers },
      { count: newPlayersToday },
      { count: bannedPlayers },
      { count: totalQuests },
      { count: activeQuests },
      { count: totalItems },
      { count: totalTournaments },
      { data: recentActivity }
    ] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }),
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('users').select('*', { count: 'exact', head: true }).gte('created_at', new Date().toISOString().split('T')[0]),
      supabase.from('users').select('*', { count: 'exact', head: true }).eq('is_banned', true),
      supabase.from('quests').select('*', { count: 'exact', head: true }),
      supabase.from('quests').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('items').select('*', { count: 'exact', head: true }),
      supabase.from('tournaments').select('*', { count: 'exact', head: true }),
      supabase.from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10)
    ]);

    return {
      totalPlayers: totalPlayers || 0,
      activePlayers: activePlayers || 0,
      newPlayersToday: newPlayersToday || 0,
      bannedPlayers: bannedPlayers || 0,
      totalQuests: totalQuests || 0,
      activeQuests: activeQuests || 0,
      totalItems: totalItems || 0,
      totalTournaments: totalTournaments || 0,
      recentActivity: recentActivity || []
    };
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    return {
      totalPlayers: 0,
      activePlayers: 0,
      newPlayersToday: 0,
      bannedPlayers: 0,
      totalQuests: 0,
      activeQuests: 0,
      totalItems: 0,
      totalTournaments: 0,
      recentActivity: []
    };
  }
}

export default async function AdminDashboardPage() {
  const user = await getCurrentAdminUser();
  
  if (!user) {
    redirect('/admin/login');
  }

  const stats = await getDashboardStats();

  async function handleLogout() {
    'use server';
    await logoutAdmin();
    redirect('/admin/login');
  }

  return (
    <AdminLayout user={user} onLogout={handleLogout}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Bem-vindo de volta, {user.name}! Aqui está uma visão geral do sistema.
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {user.role.name}
            </span>
            <span className="text-sm text-gray-500">
              Último login: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString('pt-BR') : 'Nunca'}
            </span>
          </div>
        </div>

        {/* Stats Grid */}
        <Suspense fallback={<div>Carregando estatísticas...</div>}>
          <DashboardStats stats={stats} />
        </Suspense>

        {/* Charts and Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Suspense fallback={<div>Carregando gráficos...</div>}>
              <DashboardCharts />
            </Suspense>
          </div>
          <div>
            <Suspense fallback={<div>Carregando atividades...</div>}>
              <DashboardActivity activities={stats.recentActivity} />
            </Suspense>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Ações Rápidas</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <a
              href="/admin/players/new"
              className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="bg-blue-100 rounded-full p-3 mb-2">
                <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <span className="text-sm font-medium text-gray-900">Novo Jogador</span>
            </a>
            
            <a
              href="/admin/quests/new"
              className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="bg-green-100 rounded-full p-3 mb-2">
                <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <span className="text-sm font-medium text-gray-900">Nova Missão</span>
            </a>
            
            <a
              href="/admin/items/new"
              className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="bg-purple-100 rounded-full p-3 mb-2">
                <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <span className="text-sm font-medium text-gray-900">Novo Item</span>
            </a>
            
            <a
              href="/admin/tournaments/new"
              className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="bg-yellow-100 rounded-full p-3 mb-2">
                <svg className="h-6 w-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="text-sm font-medium text-gray-900">Novo Torneio</span>
            </a>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}