import type { QuestStats } from '@/types/quest';

interface QuestStatsProps {
  stats: QuestStats;
}

export function QuestStats({ stats }: QuestStatsProps) {
  const getProgressPercentage = (completed: number, total: number) => {
    return total > 0 ? (completed / total) * 100 : 0;
  };

  const getQuestTypeIcon = (type: string) => {
    const icons = {
      main: '🎯',
      side: '📋',
      daily: '⏰',
      weekly: '📅',
      event: '🎉'
    };
    return icons[type as keyof typeof icons] || '📋';
  };

  const getQuestTypeLabel = (type: string) => {
    const labels = {
      main: 'Principal',
      side: 'Secundária',
      daily: 'Diária',
      weekly: 'Semanal',
      event: 'Evento'
    };
    return labels[type as keyof typeof labels] || type;
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span>📊</span>
        Estatísticas de Missões
      </h2>

      {/* Overall Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-700/50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{stats.completed_quests}</div>
          <div className="text-sm text-gray-300">Completadas</div>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-blue-400">{stats.active_quests}</div>
          <div className="text-sm text-gray-300">Ativas</div>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-yellow-400">{stats.total_quests}</div>
          <div className="text-sm text-gray-300">Total</div>
        </div>
        <div className="bg-slate-700/50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-purple-400">
            {Math.floor((stats.total_quests ? stats.completed_quests / stats.total_quests : 0) * 100)}%
          </div>
          <div className="text-sm text-gray-300">Taxa</div>
        </div>
      </div>

      {/* Type Breakdown */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-white mb-4">Por Tipo</h3>
        <div className="space-y-3">
          {Object.entries(stats.quests_by_type).map(([type, count]) => (
            <div key={type} className="bg-slate-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{getQuestTypeIcon(type)}</span>
                  <span className="text-white font-medium">{getQuestTypeLabel(type)}</span>
                </div>
                <span className="text-sm text-gray-300">{count as number}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Difficulty Breakdown */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-white mb-4">Por Dificuldade</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(stats.quests_by_difficulty).map(([difficulty, count]) => {
            const colors = {
              easy: 'text-green-400',
              medium: 'text-yellow-400',
              hard: 'text-orange-400',
              extreme: 'text-red-400'
            };
            const labels = {
              easy: 'Fácil',
              medium: 'Média',
              hard: 'Difícil',
              extreme: 'Extrema'
            };

            return (
              <div key={difficulty} className="bg-slate-700/50 rounded-lg p-3">
                <div className={`text-center font-medium ${colors[difficulty as keyof typeof colors]} mb-1`}>
                  {labels[difficulty as keyof typeof labels]}
                </div>
                <div className="text-center text-sm text-gray-300">{count as number}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Activity omitted */}

      {/* Achievement Summary */}
      <div className="mt-6 p-4 bg-gradient-to-r from-purple-900/50 to-blue-900/50 rounded-lg border border-purple-500/30">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-2xl">🏆</span>
          <h3 className="text-lg font-semibold text-white">Resumo de Conquistas</h3>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-300">Total de XP ganho:</span>
            <span className="text-green-400 font-semibold ml-2">{stats.total_experience_gained}</span>
          </div>
          <div>
            <span className="text-gray-300">Total de moedas:</span>
            <span className="text-yellow-400 font-semibold ml-2">{stats.total_currency_gained}</span>
          </div>
        </div>
      </div>
    </div>
  );
}