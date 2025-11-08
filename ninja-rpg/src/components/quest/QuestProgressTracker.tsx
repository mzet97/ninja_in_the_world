import { useState } from 'react';
import { UserQuest, QuestStatus } from '@/types/quest';
import { formatTimeRemaining } from '@/utils/timeUtils';

interface QuestProgressTrackerProps {
  activeQuests: UserQuest[];
  onUpdateProgress: (questId: string, objectiveId: string, progress: number) => void;
  onCompleteQuest: (questId: string) => void;
  onAbandonQuest: (questId: string) => void;
}

export function QuestProgressTracker({ 
  activeQuests, 
  onUpdateProgress, 
  onCompleteQuest,
  onAbandonQuest 
}: QuestProgressTrackerProps) {
  const [selectedQuest, setSelectedQuest] = useState<string | null>(null);

  const getDifficultyColor = (difficulty: string) => {
    const colors = {
      easy: 'text-green-400',
      medium: 'text-yellow-400',
      hard: 'text-orange-400',
      extreme: 'text-red-400'
    };
    return colors[difficulty as keyof typeof colors] || 'text-gray-400';
  };

  const getTypeIcon = (type: string) => {
    const icons = {
      main: '🎯',
      side: '📋',
      daily: '⏰',
      weekly: '📅',
      event: '🎉'
    };
    return icons[type as keyof typeof icons] || '📋';
  };

  if (activeQuests.length === 0) {
    return (
      <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 text-center">
        <div className="text-4xl mb-3">🎯</div>
        <h3 className="text-lg font-semibold text-white mb-2">Nenhuma missão ativa</h3>
        <p className="text-gray-400">Comece uma missão para ver seu progresso aqui.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activeQuests.map((userQuest) => {
        const quest = userQuest.quest;
        const isSelected = selectedQuest === userQuest.id;
        const totalProgress = (userQuest.current_objectives || []).reduce((sum, obj) => sum + (obj.current || 0), 0);
        const totalRequired = (userQuest.current_objectives || []).reduce((sum, obj) => sum + (obj.quantity || 0), 0);
        const overallProgress = totalRequired > 0 ? (totalProgress / totalRequired) * 100 : 0;
        const canComplete = (userQuest.current_objectives || []).every(obj => (obj.current || 0) >= (obj.quantity || 0));
        const timeRemaining = (quest?.time_limit_minutes && userQuest.started_at) ?
          Math.max(0, quest.time_limit_minutes - Math.floor((Date.now() - new Date(userQuest.started_at).getTime()) / (1000 * 60))) : null;

        return (
          <div key={userQuest.id} className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
            {/* Header */}
            <div 
              className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-700/50 transition-colors"
              onClick={() => setSelectedQuest(isSelected ? null : userQuest.id)}
            >
              <div className="flex items-center gap-3 flex-1">
                <span className="text-2xl">{getTypeIcon(quest?.type || 'side')}</span>
                <div className="flex-1">
                  <h3 className="text-white font-semibold">{quest?.title || 'Missão'}</h3>
                  <div className="flex items-center gap-3 text-sm">
                    <span className={`${getDifficultyColor(quest?.difficulty || 'easy')}`}>
                      {(quest?.difficulty || 'easy').charAt(0).toUpperCase() + (quest?.difficulty || 'easy').slice(1)}
                    </span>
                    <span className="text-gray-400">Lv. {quest?.level_requirement ?? '-'}</span>
                    {timeRemaining !== null && (
                      <span className={`${timeRemaining <= 30 ? 'text-red-400' : 'text-yellow-400'}`}>
                        ⏱️ {formatTimeRemaining(timeRemaining)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm text-gray-400">Progresso</div>
                  <div className="text-white font-semibold">{Math.floor(overallProgress)}%</div>
                </div>
                <span className={`transition-transform ${isSelected ? 'rotate-180' : ''}`}>
                  ▼
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="px-4 pb-3">
              <div className="w-full bg-slate-700 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    overallProgress >= 100 ? 'bg-green-500' :
                    overallProgress >= 75 ? 'bg-yellow-500' :
                    overallProgress >= 50 ? 'bg-orange-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>

            {/* Expanded Content */}
            {isSelected && (
              <div className="border-t border-slate-700 p-4 space-y-4">
                {/* Objectives */}
                <div>
                  <h4 className="text-white font-medium mb-3">Objetivos</h4>
                  <div className="space-y-3">
                    {(userQuest.current_objectives || []).map((objective, index) => {
                      const objectiveData = quest?.objectives?.[index];
                      const progress = ((objective.current || 0) / (objective.quantity || 0)) * 100;
                      const isComplete = (objective.current || 0) >= (objective.quantity || 0);

                      return (
                        <div key={index} className="bg-slate-700/50 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-white text-sm">{objectiveData?.description || 'Objetivo'}</span>
                            <span className={`text-xs px-2 py-1 rounded ${
                              isComplete ? 'bg-green-600 text-white' : 'bg-slate-600 text-gray-300'
                            }`}>
                              {(objective.current || 0)}/{(objective.quantity || 0)}
                            </span>
                          </div>
                          <div className="w-full bg-slate-600 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-300 ${
                                isComplete ? 'bg-green-500' : 'bg-blue-500'
                              }`}
                              style={{ width: `${Math.min(100, isFinite(progress) ? progress : 0)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rewards */}
                <div>
                  <h4 className="text-white font-medium mb-2">Recompensas</h4>
                  <div className="flex flex-wrap gap-2">
                    {(quest?.rewards || []).map((reward, index) => (
                      <div key={index} className="bg-slate-700 rounded-lg px-3 py-2 text-sm">
                        <span className="text-purple-400">
                          {reward.amount} {reward.type}
                        </span>
                        {reward.item_id && (
                          <span className="text-gray-300 ml-1">(item: {reward.item_id})</span>
                        )}
                        {reward.skill_id && (
                          <span className="text-gray-300 ml-1">(skill: {reward.skill_id})</span>
                        )}
                        {reward.title && (
                          <span className="text-gray-300 ml-1">(título: {reward.title})</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-3 border-t border-slate-600">
                  <button
                    onClick={() => onCompleteQuest(userQuest.id)}
                    disabled={!canComplete}
                    className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                      canComplete
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-slate-600 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Completar Missão
                  </button>
                  <button
                    onClick={() => onAbandonQuest(userQuest.id)}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                  >
                    Abandonar
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}