interface Activity {
  id: string;
  action: string;
  resource: string;
  resourceId?: string;
  userEmail?: string;
  details?: Record<string, any>;
  timestamp: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
}

interface DashboardActivityProps {
  activities: Activity[];
}

export default function DashboardActivity({ activities }: DashboardActivityProps) {
  const getSeverityColor = (severity: string) => {
    const colors = {
      info: 'bg-blue-100 text-blue-800 border-blue-200',
      warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      error: 'bg-red-100 text-red-800 border-red-200',
      critical: 'bg-red-200 text-red-900 border-red-300'
    };
    return colors[severity as keyof typeof colors] || colors.info;
  };

  const getActionIcon = (action: string) => {
    const icons = {
      'create': '📝',
      'update': '✏️',
      'delete': '🗑️',
      'ban': '🔨',
      'unban': '🔓',
      'login': '🔐',
      'logout': '🚪',
      'create_tournament': '🏆',
      'start_tournament': '▶️',
      'end_tournament': '⏹️',
      'create_quest': '📋',
      'update_quest': '📋',
      'delete_quest': '🗑️',
      'create_item': '🎒',
      'update_item': '🎒',
      'delete_item': '🗑️',
      'create_skill': '⚡',
      'update_skill': '⚡',
      'delete_skill': '🗑️'
    };
    return icons[action as keyof typeof icons] || '📄';
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'agora';
    if (diffInMinutes < 60) return `${diffInMinutes}m atrás`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h atrás`;
    return `${Math.floor(diffInMinutes / 1440)}d atrás`;
  };

  const getResourceName = (resource: string) => {
    const names = {
      'players': 'Jogador',
      'characters': 'Personagem',
      'quests': 'Missão',
      'items': 'Item',
      'skills': 'Habilidade',
      'tournaments': 'Torneio',
      'users': 'Usuário',
      'roles': 'Função',
      'permissions': 'Permissão',
      'analytics': 'Analytics',
      'settings': 'Configuração'
    };
    return names[resource as keyof typeof names] || resource;
  };

  // Dados mockados se não houver atividades
  const mockActivities: Activity[] = [
    {
      id: '1',
      action: 'create',
      resource: 'players',
      resourceId: 'user123',
      userEmail: 'admin@ninjagame.com',
      details: { username: 'ShadowNinja' },
      timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 minutos atrás
      severity: 'info'
    },
    {
      id: '2',
      action: 'update',
      resource: 'quests',
      resourceId: 'quest456',
      userEmail: 'admin@ninjagame.com',
      details: { title: 'Missão da Aldeia Oculta' },
      timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(), // 15 minutos atrás
      severity: 'info'
    },
    {
      id: '3',
      action: 'ban',
      resource: 'players',
      resourceId: 'user789',
      userEmail: 'admin@ninjagame.com',
      details: { username: 'Cheater123', reason: 'Uso de trapaças' },
      timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutos atrás
      severity: 'warning'
    },
    {
      id: '4',
      action: 'create_tournament',
      resource: 'tournaments',
      resourceId: 'tournament001',
      userEmail: 'admin@ninjagame.com',
      details: { name: 'Torneio de Verão' },
      timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(), // 1 hora atrás
      severity: 'info'
    },
    {
      id: '5',
      action: 'update',
      resource: 'items',
      resourceId: 'item123',
      userEmail: 'admin@ninjagame.com',
      details: { name: 'Katana Lendária' },
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 horas atrás
      severity: 'info'
    }
  ];

  const displayActivities = activities.length > 0 ? activities : mockActivities;

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Atividades Recentes</h3>
          <a href="/admin/activity-logs" className="text-sm text-blue-600 hover:text-blue-800">
            Ver todas
          </a>
        </div>
      </div>
      
      <div className="p-6">
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {displayActivities.map((activity) => (
            <div key={activity.id} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex-shrink-0">
                <span className="text-2xl">{getActionIcon(activity.action)}</span>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-900">
                    {activity.userEmail && (
                      <span className="font-medium">{activity.userEmail}</span>
                    )}
                    <span className="mx-1">{activity.action}</span>
                    <span className="font-medium">{getResourceName(activity.resource)}</span>
                  </p>
                  <span className="text-xs text-gray-500">
                    {formatTimestamp(activity.timestamp)}
                  </span>
                </div>
                
                {activity.details && (
                  <div className="mt-1">
                    {activity.details.username && (
                      <p className="text-sm text-gray-600">
                        Usuário: <span className="font-medium">{activity.details.username}</span>
                      </p>
                    )}
                    {activity.details.title && (
                      <p className="text-sm text-gray-600">
                        Título: <span className="font-medium">{activity.details.title}</span>
                      </p>
                    )}
                    {activity.details.name && (
                      <p className="text-sm text-gray-600">
                        Nome: <span className="font-medium">{activity.details.name}</span>
                      </p>
                    )}
                    {activity.details.reason && (
                      <p className="text-sm text-gray-600">
                        Motivo: <span className="font-medium">{activity.details.reason}</span>
                      </p>
                    )}
                  </div>
                )}
                
                <div className="mt-2">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getSeverityColor(activity.severity)}`}>
                    {activity.severity.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {displayActivities.length === 0 && (
          <div className="text-center py-8">
            <div className="text-gray-400 text-4xl mb-2">📊</div>
            <p className="text-gray-500">Nenhuma atividade recente</p>
            <p className="text-sm text-gray-400 mt-1">
              As atividades aparecerão aqui quando houver ações no sistema
            </p>
          </div>
        )}
      </div>
    </div>
  );
}