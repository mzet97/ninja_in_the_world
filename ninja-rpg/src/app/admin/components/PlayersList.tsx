'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  User, 
  Shield, 
  Unlock, 
  Ban,
  Eye,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  MoreVertical,
  UserX,
  Crown,
  Star
} from 'lucide-react';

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
  last_login_at?: string;
  created_at: string;
  updated_at: string;
  character?: Character;
}

interface PlayersListProps {
  players: Player[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
  };
  filters: {
    search?: string;
    status?: string;
    levelMin?: number;
    levelMax?: number;
    village?: string;
    clan?: string;
    sortBy?: string;
    sortOrder?: string;
  };
}

export default function PlayersList({ players, pagination, filters }: PlayersListProps) {
  const [searchTerm, setSearchTerm] = useState(filters.search || '');
  const [statusFilter, setStatusFilter] = useState(filters.status || '');
  const [levelMin, setLevelMin] = useState(filters.levelMin?.toString() || '');
  const [levelMax, setLevelMax] = useState(filters.levelMax?.toString() || '');
  const [villageFilter, setVillageFilter] = useState(filters.village || '');
  const [clanFilter, setClanFilter] = useState(filters.clan || '');
  const [sortBy, setSortBy] = useState(filters.sortBy || 'created_at');
  const [sortOrder, setSortOrder] = useState(filters.sortOrder || 'desc');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchTerm) params.set('search', searchTerm);
    if (statusFilter) params.set('status', statusFilter);
    if (levelMin) params.set('levelMin', levelMin);
    if (levelMax) params.set('levelMax', levelMax);
    if (villageFilter) params.set('village', villageFilter);
    if (clanFilter) params.set('clan', clanFilter);
    if (sortBy) params.set('sortBy', sortBy);
    if (sortOrder) params.set('sortOrder', sortOrder);
    
    window.location.href = `/admin/players?${params.toString()}`;
  };

  const handlePlayerSelect = (playerId: string, checked: boolean) => {
    if (checked) {
      setSelectedPlayers([...selectedPlayers, playerId]);
    } else {
      setSelectedPlayers(selectedPlayers.filter(id => id !== playerId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedPlayers(players.map(p => p.id));
    } else {
      setSelectedPlayers([]);
    }
  };

  const getStatusBadge = (player: Player) => {
    if (player.is_banned) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <Ban className="w-3 h-3 mr-1" />
          Banido
        </span>
      );
    }
    
    if (!player.is_active) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          <UserX className="w-3 h-3 mr-1" />
          Inativo
        </span>
      );
    }
    
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <User className="w-3 h-3 mr-1" />
        Ativo
      </span>
    );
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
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

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header com filtros */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col space-y-4">
          {/* Barra de busca principal */}
          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por email, username ou nickname..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filtros
            </button>
            
            <button
              onClick={handleSearch}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Buscar
            </button>
          </div>

          {/* Filtros avançados */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Todos</option>
                  <option value="active">Ativos</option>
                  <option value="inactive">Inativos</option>
                  <option value="banned">Banidos</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nível Mín</label>
                <input
                  type="number"
                  value={levelMin}
                  onChange={(e) => setLevelMin(e.target.value)}
                  placeholder="1"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nível Máx</label>
                <input
                  type="number"
                  value={levelMax}
                  onChange={(e) => setLevelMax(e.target.value)}
                  placeholder="100"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Aldeia</label>
                <input
                  type="text"
                  value={villageFilter}
                  onChange={(e) => setVillageFilter(e.target.value)}
                  placeholder="Folha, Areia, Névoa..."
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Clã</label>
                <input
                  type="text"
                  value={clanFilter}
                  onChange={(e) => setClanFilter(e.target.value)}
                  placeholder="Uchiha, Hyuga..."
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ordenar</label>
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [field, order] = e.target.value.split('-');
                    setSortBy(field);
                    setSortOrder(order);
                  }}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="created_at-desc">Mais Recentes</option>
                  <option value="created_at-asc">Mais Antigos</option>
                  <option value="level-desc">Nível (Maior)</option>
                  <option value="level-asc">Nível (Menor)</option>
                  <option value="username-asc">Nome (A-Z)</option>
                  <option value="username-desc">Nome (Z-A)</option>
                </select>
              </div>
            </div>
          )}

          {/* Ações em lote */}
          {selectedPlayers.length > 0 && (
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
              <span className="text-sm text-blue-800">
                {selectedPlayers.length} jogador(es) selecionado(s)
              </span>
              <div className="flex items-center space-x-2">
                <button className="inline-flex items-center px-3 py-1 border border-blue-300 rounded-md text-sm font-medium text-blue-700 bg-white hover:bg-blue-50">
                  <Ban className="h-4 w-4 mr-1" />
                  Banir
                </button>
                <button className="inline-flex items-center px-3 py-1 border border-green-300 rounded-md text-sm font-medium text-green-700 bg-white hover:bg-green-50">
                  <Unlock className="h-4 w-4 mr-1" />
                  Desbanir
                </button>
                <button className="inline-flex items-center px-3 py-1 border border-red-300 rounded-md text-sm font-medium text-red-700 bg-white hover:bg-red-50">
                  <Trash2 className="h-4 w-4 mr-1" />
                  Excluir
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lista de jogadores */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Jogador
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Personagem
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Progresso
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Recursos
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Último Acesso
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {players.map((player) => (
              <tr key={player.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={selectedPlayers.includes(player.id)}
                    onChange={(e) => handlePlayerSelect(player.id, e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10">
                      <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                        <User className="h-5 w-5 text-gray-600" />
                      </div>
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">
                        {player.nickname || player.username}
                      </div>
                      <div className="text-sm text-gray-500">
                        {player.email}
                      </div>
                      <div className="text-xs text-gray-400">
                        Nível {player.level}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {player.character ? (
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {player.character.name}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center">
                        <span className="mr-1">{getVillageIcon(player.character.village)}</span>
                        {player.character.village}
                      </div>
                      {player.character.clan && (
                        <div className="text-xs text-gray-400">
                          Clã: {player.character.clan}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500 italic">
                      Sem personagem
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>XP</span>
                        <span>{formatCurrency(player.experience)}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${getLevelProgress(player.experience, player.level)}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    {player.character && (
                      <>
                        <div>
                          <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>HP</span>
                            <span>{player.character.health}/{player.character.max_health}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-red-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${(player.character.health / player.character.max_health) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                        
                        <div>
                          <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>Chakra</span>
                            <span>{player.character.chakra}/{player.character.max_chakra}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${(player.character.chakra / player.character.max_chakra) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="space-y-1">
                    <div className="flex items-center text-sm">
                      <span className="text-yellow-500 mr-1">💰</span>
                      <span className="text-gray-900 font-medium">{formatCurrency(player.coins)}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <span className="text-blue-500 mr-1">💎</span>
                      <span className="text-gray-900 font-medium">{formatCurrency(player.gems)}</span>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getStatusBadge(player)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {player.last_login_at ? (
                    <div>
                      <div>{formatDate(player.last_login_at)}</div>
                      <div className="text-xs text-gray-400">
                        {new Date(player.last_login_at).toLocaleTimeString('pt-BR')}
                      </div>
                    </div>
                  ) : (
                    <div className="text-gray-400 italic">Nunca</div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex items-center space-x-2">
                    <Link
                      href={`/admin/players/${player.id}`}
                      className="text-blue-600 hover:text-blue-900"
                      title="Ver detalhes"
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                    <Link
                      href={`/admin/players/${player.id}/edit`}
                      className="text-green-600 hover:text-green-900"
                      title="Editar"
                    >
                      <Edit className="h-4 w-4" />
                    </Link>
                    {player.is_banned ? (
                      <button
                        className="text-orange-600 hover:text-orange-900"
                        title="Desbanir"
                        onClick={() => alert(`Desbanir jogador: ${player.username}`)}
                      >
                        <Unlock className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        className="text-red-600 hover:text-red-900"
                        title="Banir"
                        onClick={() => alert(`Banir jogador: ${player.username}`)}
                      >
                        <Ban className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      className="text-red-600 hover:text-red-900"
                      title="Excluir"
                      onClick={() => alert(`Excluir jogador: ${player.username}`)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Paginação */}
      {pagination.totalPages > 1 && (
        <div className="px-6 py-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Mostrando{' '}
              <span className="font-medium">{(pagination.currentPage - 1) * pagination.pageSize + 1}</span>
              {' '}até{' '}
              <span className="font-medium">
                {Math.min(pagination.currentPage * pagination.pageSize, pagination.totalItems)}
              </span>
              {' '}de{' '}
              <span className="font-medium">{pagination.totalItems}</span>
              {' '}resultados
            </div>
            
            <div className="flex items-center space-x-2">
              <Link
                href={`/admin/players?page=${pagination.currentPage - 1}`}
                className={`inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                  pagination.currentPage <= 1 ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Link>
              
              <div className="flex items-center space-x-1">
                {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
                  let pageNum;
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.currentPage >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i;
                  } else {
                    pageNum = pagination.currentPage - 2 + i;
                  }
                  
                  return (
                    <Link
                      key={pageNum}
                      href={`/admin/players?page=${pageNum}`}
                      className={`px-3 py-2 text-sm font-medium rounded-md ${
                        pageNum === pagination.currentPage
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                      }`}
                    >
                      {pageNum}
                    </Link>
                  );
                })}
              </div>
              
              <Link
                href={`/admin/players?page=${pagination.currentPage + 1}`}
                className={`inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                  pagination.currentPage >= pagination.totalPages ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
                }`}
              >
                Próximo
                <ChevronRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}