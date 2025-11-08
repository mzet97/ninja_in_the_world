import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { 
  ArrowLeft,
  User,
  Edit,
  Ban,
  Unlock,
  Trash2,
  Shield,
  Crown,
  Star,
  TrendingUp,
  Calendar,
  Mail,
  UserCheck,
  AlertTriangle,
  RefreshCw,
  Download,
  Eye,
  Clock,
  Activity,
  Award,
  Target,
  Zap,
  Heart,
  Droplets
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';

interface Character {
  id: string;
  name: string;
  level: number;
  experience: number;
  village: string;
  clan?: string;
  health: number;
  max_health: number;
  chakra: number;
  max_chakra: number;
  strength: number;
  agility: number;
  intelligence: number;
  stamina: number;
  taijutsu: number;
  ninjutsu: number;
  genjutsu: number;
  created_at: string;
  updated_at: string;
}

interface Player {
  id: string;
  email: string;
  username: string;
  nickname?: string;
  level: number;
  experience: number;
  coins: number;
  gems: number;
  is_active: boolean;
  is_banned: boolean;
  ban_reason?: string;
  ban_expires_at?: string;
  ban_by?: string;
  last_login_at?: string;
  last_ip?: string;
  created_at: string;
  updated_at: string;
  character?: Character;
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

async function getPlayer(id: string) {
  const supabase = createServerComponentClient({ cookies });
  
  const { data: playerData, error } = await supabase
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
        max_chakra,
        strength,
        agility,
        intelligence,
        stamina,
        taijutsu,
        ninjutsu,
        genjutsu,
        created_at,
        updated_at
      )
    `)
    .eq('id', id)
    .single();

  if (error) {
    console.error('Erro ao buscar jogador:', error);
    return null;
  }

  return playerData;
}

async function getPlayerStats(playerId: string) {
  const supabase = createServerComponentClient({ cookies });
  
  try {
    // Missões completadas
    const { count: completedMissions } = await supabase
      .from('missions')
      .eq('user_id', playerId)
      .eq('status', 'completed')
      .select('*', { count: 'exact', head: true });

    // Itens no inventário
    const { count: inventoryItems } = await supabase
      .from('inventory')
      .eq('user_id', playerId)
      .select('*', { count: 'exact', head: true });

    // Combate vitorioso
    const { count: combatVictories } = await supabase
      .from('combat_history')
      .eq('user_id', playerId)
      .eq('result', 'victory')
      .select('*', { count: 'exact', head: true });

    // Torneios participados
    const { count: tournamentParticipations } = await supabase
      .from('tournament_participants')
      .eq('user_id', playerId)
      .select('*', { count: 'exact', head: true });

    return {
      completedMissions: completedMissions || 0,
      inventoryItems: inventoryItems || 0,
      combatVictories: combatVictories || 0,
      tournamentParticipations: tournamentParticipations || 0
    };
  } catch (error) {
    console.error('Erro ao buscar estatísticas do jogador:', error);
    return {
      completedMissions: 0,
      inventoryItems: 0,
      combatVictories: 0,
      tournamentParticipations: 0
    };
  }
}

async function getPlayerActivity(playerId: string) {
  const supabase = createServerComponentClient({ cookies });
  
  try {
    // Histórico de login (últimos 30 dias)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: loginHistory, error: loginError } = await supabase
      .from('login_history')
      .select('login_at, ip_address')
      .eq('user_id', playerId)
      .gte('login_at', thirtyDaysAgo.toISOString())
      .order('login_at', { ascending: false })
      .limit(10);

    // Histórico de atividades recentes
    const { data: recentActivities, error: activityError } = await supabase
      .from('activity_logs')
      .select('action, details, created_at')
      .eq('user_id', playerId)
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at', { ascending: false })
      .limit(20);

    return {
      loginHistory: loginHistory || [],
      recentActivities: recentActivities || []
    };
  } catch (error) {
    console.error('Erro ao buscar atividades do jogador:', error);
    return {
      loginHistory: [],
      recentActivities: []
    };
  }
}

export default async function PlayerDetailsPage({
  params,
}: {
  params: { id: string };
}) {
  const admin = await getCurrentAdmin();
  
  if (!admin) {
    redirect('/admin/login');
  }

  // Verificar permissões
  if (!admin.permissions?.includes('players.read')) {
    redirect('/admin');
  }

  const [player, stats, activity] = await Promise.all([
    getPlayer(params.id),
    getPlayerStats(params.id),
    getPlayerActivity(params.id)
  ]);

  if (!player) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <UserX className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Jogador não encontrado</h3>
          <p className="mt-1 text-sm text-gray-500">
            O jogador com ID {params.id} não foi encontrado no sistema.
          </p>
          <div className="mt-6">
            <Link
              href="/admin/players"
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para lista
            </Link>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR');
  };

  const getLevelProgress = (experience: number, level: number) => {
    const expForNextLevel = level * 1000;
    const currentLevelExp = (level - 1) * 1000;
    const progress = ((experience - currentLevelExp) / (expForNextLevel - currentLevelExp)) * 100;
    return Math.min(Math.max(progress, 0), 100);
  };

  const getVillageIcon = (village: string) => {
    const villages = {
      'folha': '🍃',
      'areia': '🏜️',
      'névoa': '🌫️',
      'pedra': '🗿',
      'nuvem': '☁️',
      'som': '🔊',
      'chuva': '🌧️'
    };
    return villages[village.toLowerCase() as keyof typeof villages] || '🏘️';
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho com navegação */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link
              href="/admin/players"
              className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {player.nickname || player.username}
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                Detalhes completos do jogador
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <Link
              href={`/admin/players/${player.id}/edit`}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <Edit className="h-4 w-4 mr-2" />
              Editar
            </Link>
            
            {player.is_banned ? (
              <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700">
                <Unlock className="h-4 w-4 mr-2" />
                Desbanir
              </button>
            ) : (
              <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700">
                <Ban className="h-4 w-4 mr-2" />
                Banir
              </button>
            )}
            
            <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-700 hover:bg-red-800">
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir
            </button>
          </div>
        </div>

        {/* Status do jogador */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Status do Jogador</h2>
          </div>
          <div className="px-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-full ${
                  player.is_banned ? 'bg-red-100' : player.is_active ? 'bg-green-100' : 'bg-gray-100'
                }`}>
                  {player.is_banned ? (
                    <Ban className="h-6 w-6 text-red-600" />
                  ) : player.is_active ? (
                    <UserCheck className="h-6 w-6 text-green-600" />
                  ) : (
                    <User className="h-6 w-6 text-gray-600" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {player.is_banned ? 'Banido' : player.is_active ? 'Ativo' : 'Inativo'}
                  </p>
                  {player.is_banned && player.ban_expires_at && (
                    <p className="text-xs text-gray-500">
                      Expira: {formatDate(player.ban_expires_at)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-full bg-blue-100">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Membro desde</p>
                  <p className="text-sm text-gray-500">{formatDate(player.created_at)}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-full bg-purple-100">
                  <Clock className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Último acesso</p>
                  <p className="text-sm text-gray-500">
                    {player.last_login_at ? formatDate(player.last_login_at) : 'Nunca'}
                  </p>
                </div>
              </div>
            </div>

            {player.is_banned && player.ban_reason && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
                <div className="flex">
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Motivo do banimento</h3>
                    <p className="text-sm text-red-700 mt-1">{player.ban_reason}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Informações do personagem */}
        {player.character && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Personagem</h2>
            </div>
            <div className="px-6 py-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Informações Básicas</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Nome:</span>
                        <span className="text-sm font-medium">{player.character.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Nível:</span>
                        <span className="text-sm font-medium">{player.character.level}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Experiência:</span>
                        <span className="text-sm font-medium">{formatCurrency(player.character.experience)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Aldeia:</span>
                        <span className="text-sm font-medium flex items-center">
                          <span className="mr-1">{getVillageIcon(player.character.village)}</span>
                          {player.character.village}
                        </span>
                      </div>
                      {player.character.clan && (
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Clã:</span>
                          <span className="text-sm font-medium">{player.character.clan}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Atributos Vitais</h3>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">HP</span>
                          <span className="font-medium">{player.character.health}/{player.character.max_health}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-red-600 h-2 rounded-full"
                            style={{ width: `${(player.character.health / player.character.max_health) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">Chakra</span>
                          <span className="font-medium">{player.character.chakra}/{player.character.max_chakra}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-purple-600 h-2 rounded-full"
                            style={{ width: `${(player.character.chakra / player.character.max_chakra) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Estatísticas de Batalha</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center">
                        <Target className="h-4 w-4 text-red-500 mr-2" />
                        <span>Força: {player.character.strength}</span>
                      </div>
                      <div className="flex items-center">
                        <Zap className="h-4 w-4 text-yellow-500 mr-2" />
                        <span>Agilidade: {player.character.agility}</span>
                      </div>
                      <div className="flex items-center">
                        <Star className="h-4 w-4 text-blue-500 mr-2" />
                        <span>Inteligência: {player.character.intelligence}</span>
                      </div>
                      <div className="flex items-center">
                        <Heart className="h-4 w-4 text-green-500 mr-2" />
                        <span>Stamina: {player.character.stamina}</span>
                      </div>
                      <div className="flex items-center">
                        <Activity className="h-4 w-4 text-orange-500 mr-2" />
                        <span>Taijutsu: {player.character.taijutsu}</span>
                      </div>
                      <div className="flex items-center">
                        <Droplets className="h-4 w-4 text-cyan-500 mr-2" />
                        <span>Ninjutsu: {player.character.ninjutsu}</span>
                      </div>
                      <div className="flex items-center">
                        <Eye className="h-4 w-4 text-purple-500 mr-2" />
                        <span>Genjutsu: {player.character.genjutsu}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Estatísticas do jogador */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Award className="h-8 w-8 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Missões Completadas</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.completedMissions}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Target className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Vitórias em Combate</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.combatVictories}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <RefreshCw className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Itens no Inventário</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.inventoryItems}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Crown className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Torneios Participados</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.tournamentParticipations}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Informações de conta */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Informações da Conta</h2>
            </div>
            <div className="px-6 py-4">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <p className="mt-1 text-sm text-gray-900">{player.email}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Username</label>
                  <p className="mt-1 text-sm text-gray-900">{player.username}</p>
                </div>
                
                {player.nickname && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Apelido</label>
                    <p className="mt-1 text-sm text-gray-900">{player.nickname}</p>
                  </div>
                )}
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Data de Cadastro</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(player.created_at)}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Última Atualização</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(player.updated_at)}</p>
                </div>
                
                {player.last_ip && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Último IP</label>
                    <p className="mt-1 text-sm text-gray-900">{player.last_ip}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Recursos</h2>
            </div>
            <div className="px-6 py-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 flex items-center">
                    <span className="text-yellow-500 mr-2">💰</span>
                    Moedas
                  </span>
                  <span className="text-lg font-semibold text-gray-900">
                    {formatCurrency(player.coins)}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 flex items-center">
                    <span className="text-blue-500 mr-2">💎</span>
                    Gemas
                  </span>
                  <span className="text-lg font-semibold text-gray-900">
                    {formatCurrency(player.gems)}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 flex items-center">
                    <TrendingUp className="h-4 w-4 text-green-500 mr-2" />
                    Nível
                  </span>
                  <span className="text-lg font-semibold text-gray-900">
                    {player.level}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 flex items-center">
                    <Star className="h-4 w-4 text-purple-500 mr-2" />
                    Experiência
                  </span>
                  <span className="text-lg font-semibold text-gray-900">
                    {formatCurrency(player.experience)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Atividades recentes */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Atividades Recentes</h2>
          </div>
          <div className="px-6 py-4">
            {activity.recentActivities.length > 0 ? (
              <div className="space-y-4">
                {activity.recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <Activity className="h-5 w-5 text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900">{activity.action}</p>
                      {activity.details && (
                        <p className="text-sm text-gray-500">{activity.details}</p>
                      )}
                      <p className="text-xs text-gray-400">
                        {formatDate(activity.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">Nenhuma atividade recente encontrada.</p>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}