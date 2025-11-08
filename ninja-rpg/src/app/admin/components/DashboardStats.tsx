interface DashboardStatsProps {
  stats: {
    totalPlayers: number;
    activePlayers: number;
    newPlayersToday: number;
    bannedPlayers: number;
    totalQuests: number;
    activeQuests: number;
    totalItems: number;
    totalTournaments: number;
  };
}

export default function DashboardStats({ stats }: DashboardStatsProps) {
  const statCards = [
    {
      title: 'Total de Jogadores',
      value: stats.totalPlayers.toLocaleString('pt-BR'),
      change: `+${stats.newPlayersToday} hoje`,
      changeType: 'increase' as const,
      icon: '👥',
      color: 'blue'
    },
    {
      title: 'Jogadores Ativos',
      value: stats.activePlayers.toLocaleString('pt-BR'),
      change: `${stats.activePlayers > 0 ? Math.round((stats.activePlayers / stats.totalPlayers) * 100) : 0}% do total`,
      changeType: 'neutral' as const,
      icon: '✅',
      color: 'green'
    },
    {
      title: 'Jogadores Banidos',
      value: stats.bannedPlayers.toLocaleString('pt-BR'),
      change: `${stats.totalPlayers > 0 ? Math.round((stats.bannedPlayers / stats.totalPlayers) * 100) : 0}% do total`,
      changeType: 'decrease' as const,
      icon: '🚫',
      color: 'red'
    },
    {
      title: 'Missões Ativas',
      value: stats.activeQuests.toLocaleString('pt-BR'),
      change: `${stats.totalQuests > 0 ? Math.round((stats.activeQuests / stats.totalQuests) * 100) : 0}% do total`,
      changeType: 'neutral' as const,
      icon: '📋',
      color: 'purple'
    },
    {
      title: 'Itens no Jogo',
      value: stats.totalItems.toLocaleString('pt-BR'),
      change: 'Disponíveis',
      changeType: 'neutral' as const,
      icon: '🎒',
      color: 'yellow'
    },
    {
      title: 'Torneios',
      value: stats.totalTournaments.toLocaleString('pt-BR'),
      change: 'Realizados',
      changeType: 'neutral' as const,
      icon: '🏆',
      color: 'orange'
    }
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-100 text-blue-800 border-blue-200',
      green: 'bg-green-100 text-green-800 border-green-200',
      red: 'bg-red-100 text-red-800 border-red-200',
      purple: 'bg-purple-100 text-purple-800 border-purple-200',
      yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      orange: 'bg-orange-100 text-orange-800 border-orange-200'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
      {statCards.map((card, index) => (
        <div key={index} className="bg-white rounded-lg shadow p-6 border border-gray-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-600 mb-1">{card.title}</p>
              <p className="text-2xl font-bold text-gray-900 mb-2">{card.value}</p>
              <div className="flex items-center">
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getColorClasses(card.color)}`}>
                  {card.icon} {card.change}
                </span>
              </div>
            </div>
            <div className={`p-3 rounded-full ${getColorClasses(card.color)}`}>
              <span className="text-2xl">{card.icon}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}