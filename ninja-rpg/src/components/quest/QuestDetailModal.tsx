import { useState } from 'react';
import { Quest, UserQuest, QuestObjective, QuestReward, QuestRequirement } from '@/types/quest';

interface QuestDetailModalProps {
  quest: Quest;
  userQuest?: UserQuest;
  onClose: () => void;
  onStartQuest: (questId: string) => Promise<void>;
  onCompleteQuest: (questId: string) => Promise<void>;
}

export function QuestDetailModal({ 
  quest, 
  userQuest, 
  onClose, 
  onStartQuest,
  onCompleteQuest
}: QuestDetailModalProps) {
  const [isStarting, setIsStarting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'easy': return 'text-green-400';
      case 'medium': return 'text-yellow-400';
      case 'hard': return 'text-orange-400';
      case 'extreme': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getQuestTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'main': return '🎯';
      case 'side': return '📋';
      case 'daily': return '⏰';
      case 'weekly': return '📅';
      case 'event': return '🎉';
      default: return '❓';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-blue-500/20 text-blue-400';
      case 'completed': return 'bg-green-500/20 text-green-400';
      case 'failed': return 'bg-red-500/20 text-red-400';
      case 'turned_in': return 'bg-purple-500/20 text-purple-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  const handleStartQuest = async () => {
    setIsStarting(true);
    try {
      await onStartQuest(quest.id);
      onClose();
    } catch (error) {
      console.error('Error starting quest:', error);
    } finally {
      setIsStarting(false);
    }
  };

  const handleCompleteQuest = async () => {
    setIsCompleting(true);
    try {
      await onCompleteQuest(quest.id);
      onClose();
    } catch (error) {
      console.error('Error completing quest:', error);
    } finally {
      setIsCompleting(false);
    }
  };

  const canStartQuest = () => {
    if (!userQuest) return true;
    if (quest.is_repeatable && userQuest.status === 'turned_in') return true;
    return false;
  };

  const canCompleteQuest = () => {
    return userQuest?.status === 'completed';
  };

  const isQuestActive = () => {
    return userQuest?.status === 'active';
  };

  const getProgressPercentage = () => {
    if (!userQuest) return 0;
    return userQuest.progress_percentage || 0;
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-purple-600 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <span className="text-3xl">{getQuestTypeIcon(quest.type)}</span>
              <div>
                <h2 className="text-2xl font-bold text-white">{quest.title}</h2>
                <div className="flex items-center gap-3 mt-2">
                  <span className={`text-sm px-3 py-1 rounded-full border ${getDifficultyColor(quest.difficulty)}`}>
                    {quest.difficulty}
                  </span>
                  <span className="text-sm text-purple-400">
                    Nível {quest.level_requirement}
                  </span>
                  {userQuest && (
                    <span className={`text-sm px-3 py-1 rounded-full ${getStatusColor(userQuest.status)}`}>
                      {userQuest.status}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors text-xl"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Description */}
          <div>
            <h3 className="text-lg font-semibold text-purple-300 mb-2">Descrição</h3>
            <p className="text-gray-300 leading-relaxed">{quest.description}</p>
          </div>

          {/* Objectives */}
          {quest.objectives && quest.objectives.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-purple-300 mb-3">Objetivos</h3>
              <div className="space-y-3">
                {quest.objectives.map((objective, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 ${
                      userQuest?.current_objectives?.[index]?.completed 
                        ? 'bg-green-500 text-white' 
                        : 'bg-slate-700 text-gray-400'
                    }`}>
                      {userQuest?.current_objectives?.[index]?.completed ? '✓' : index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="text-gray-300">{objective.description}</p>
                      {objective.quantity && (
                        <div className="mt-2">
                          <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Progresso</span>
                            <span>{userQuest?.current_objectives?.[index]?.current || 0}/{objective.quantity}</span>
                          </div>
                          <div className="w-full bg-slate-700 rounded-full h-2">
                            <div 
                              className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full transition-all duration-500"
                              style={{ 
                                width: `${Math.min(
                                  100, 
                                  ((userQuest?.current_objectives?.[index]?.current || 0) / objective.quantity) * 100
                                )}%` 
                              }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Progress */}
          {isQuestActive() && (
            <div>
              <h3 className="text-lg font-semibold text-purple-300 mb-3">Progresso Geral</h3>
              <div className="bg-slate-800 rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-300">Conclusão</span>
                  <span className="text-white font-bold">{getProgressPercentage()}%</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-purple-500 to-blue-500 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${getProgressPercentage()}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}

          {/* Prerequisites */}
          {quest.prerequisites && quest.prerequisites.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-purple-300 mb-3">Pré-requisitos</h3>
              <div className="space-y-2">
                {quest.prerequisites.map((prereq, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm text-gray-400">
                    <span className="text-red-400">⚠️</span>
                    <span>{prereq}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rewards */}
          {quest.rewards && quest.rewards.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-purple-300 mb-3">Recompensas</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quest.rewards.map((reward, index) => (
                  <div key={index} className="bg-slate-800 rounded-lg p-3 flex items-center gap-3">
                    <span className="text-2xl">
                      {reward.type === 'experience' && '⭐'}
                      {reward.type === 'currency' && '💰'}
                      {reward.type === 'item' && '🎁'}
                      {reward.type === 'skill' && '📖'}
                      {reward.type === 'title' && '👑'}
                    </span>
                    <div>
                      <p className="text-white font-semibold">
                        {reward.amount} {reward.type === 'currency' ? 'Ryo' : reward.type === 'experience' ? 'EXP' : ''}
                      </p>
                      <p className="text-gray-400 text-sm">
                        {reward.type === 'item' && reward.item_id && `Item: ${reward.item_id}`}
                        {reward.type === 'skill' && reward.skill_id && `Skill: ${reward.skill_id}`}
                        {reward.type === 'title' && reward.title && `Título: ${reward.title}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Additional Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            {quest.time_limit_minutes && (
              <div className="flex items-center gap-2 text-gray-400">
                <span>⏱️</span>
                <span>Limite de tempo: {quest.time_limit_minutes} minutos</span>
              </div>
            )}
            {quest.is_repeatable && (
              <div className="flex items-center gap-2 text-gray-400">
                <span>🔄</span>
                <span>Repetível</span>
              </div>
            )}
            {quest.prerequisites && quest.prerequisites.length > 0 && (
              <div className="flex items-center gap-2 text-gray-400">
                <span>🔗</span>
                <span>Requer missões anteriores</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-700 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
          >
            Fechar
          </button>
          
          {canCompleteQuest() && (
            <button
              onClick={handleCompleteQuest}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
              disabled={isCompleting}
            >
              {isCompleting ? 'Completando...' : 'Completar Missão'}
            </button>
          )}
          
          {canStartQuest() && (
            <button
              onClick={handleStartQuest}
              className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold"
              disabled={isStarting}
            >
              {isStarting ? 'Iniciando...' : 'Iniciar Missão'}
            </button>
          )}
          
          {isQuestActive() && (
            <button
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg cursor-not-allowed"
              disabled
            >
              Missão Ativa
            </button>
          )}
        </div>
      </div>
    </div>
  );
}