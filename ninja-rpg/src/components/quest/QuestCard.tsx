import { useState } from 'react';
import { Quest, UserQuest, QuestStatus } from '@/types/quest';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface QuestCardProps {
  quest: Quest;
  userQuest?: UserQuest;
  onStartQuest: (questId: string) => Promise<void>;
  onCompleteQuest: (questId: string) => Promise<void>;
  onViewDetails: (quest: Quest) => void;
  loading?: boolean;
}

export function QuestCard({ 
  quest, 
  userQuest, 
  onStartQuest, 
  onCompleteQuest, 
  onViewDetails,
  loading = false 
}: QuestCardProps) {
  const [isStarting, setIsStarting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'easy': return 'text-green-400 border-green-400';
      case 'medium': return 'text-yellow-400 border-yellow-400';
      case 'hard': return 'text-orange-400 border-orange-400';
      case 'extreme': return 'text-red-400 border-red-400';
      default: return 'text-gray-400 border-gray-400';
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

  const getStatusColor = (status: QuestStatus) => {
    switch (status) {
      case 'active': return 'bg-blue-500/20 text-blue-400 border-blue-500';
      case 'completed': return 'bg-green-500/20 text-green-400 border-green-500';
      case 'failed': return 'bg-red-500/20 text-red-400 border-red-500';
      case 'turned_in': return 'bg-purple-500/20 text-purple-400 border-purple-500';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500';
    }
  };

  const handleStartQuest = async () => {
    setIsStarting(true);
    try {
      await onStartQuest(quest.id);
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
    } catch (error) {
      console.error('Error completing quest:', error);
    } finally {
      setIsCompleting(false);
    }
  };

  const getProgressPercentage = () => {
    if (!userQuest) return 0;
    return userQuest.progress_percentage || 0;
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

  const getTimeRemaining = () => {
    if (!userQuest?.expires_at) return null;
    
    const now = new Date();
    const expiresAt = new Date(userQuest.expires_at);
    
    if (expiresAt <= now) return 'Expirado';
    
    return formatDistanceToNow(expiresAt, { 
      addSuffix: true, 
      locale: ptBR 
    });
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 hover:border-purple-500 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/20">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{getQuestTypeIcon(quest.type)}</span>
          <div>
            <h3 className="text-xl font-bold text-white line-clamp-2">{quest.title}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-xs px-2 py-1 rounded-full border ${getDifficultyColor(quest.difficulty)}`}>
                {quest.difficulty}
              </span>
              <span className="text-xs text-purple-400">
                Nv. {quest.level_requirement}
              </span>
            </div>
          </div>
        </div>
        
        {userQuest && (
          <span className={`text-xs px-2 py-1 rounded-full border ${getStatusColor(userQuest.status)}`}>
            {userQuest.status}
          </span>
        )}
      </div>

      {/* Description */}
      <p className="text-gray-300 text-sm mb-4 line-clamp-3">
        {quest.description}
      </p>

      {/* Objectives Preview */}
      {quest.objectives && quest.objectives.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-purple-300 mb-2">Objetivos:</h4>
          <div className="space-y-1">
            {quest.objectives.slice(0, 2).map((objective, index) => (
              <div key={index} className="flex items-center gap-2 text-xs text-gray-400">
                <span className={`w-2 h-2 rounded-full ${
                  userQuest?.current_objectives?.[index]?.completed 
                    ? 'bg-green-500' 
                    : 'bg-gray-600'
                }`}></span>
                <span>{objective.description}</span>
              </div>
            ))}
            {quest.objectives.length > 2 && (
              <span className="text-xs text-purple-400">
                +{quest.objectives.length - 2} mais...
              </span>
            )}
          </div>
        </div>
      )}

      {/* Progress Bar */}
      {isQuestActive() && (
        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-purple-300">Progresso</span>
            <span className="text-sm text-white">{getProgressPercentage()}%</span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${getProgressPercentage()}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Time Remaining */}
      {isQuestActive() && getTimeRemaining() && (
        <div className="mb-4">
          <div className="flex items-center gap-2 text-xs text-yellow-400">
            <span>⏱️</span>
            <span>{getTimeRemaining()}</span>
          </div>
        </div>
      )}

      {/* Rewards Preview */}
      {quest.rewards && quest.rewards.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-purple-300 mb-2">Recompensas:</h4>
          <div className="flex flex-wrap gap-2">
            {quest.rewards.slice(0, 3).map((reward, index) => (
              <span key={index} className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded">
                {reward.amount} {reward.type === 'currency' ? 'Ryo' : 'EXP'}
              </span>
            ))}
            {quest.rewards.length > 3 && (
              <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded">
                +{quest.rewards.length - 3}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => onViewDetails(quest)}
          className="flex-1 px-3 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors text-sm"
          disabled={loading}
        >
          Detalhes
        </button>
        
        {canCompleteQuest() && (
          <button
            onClick={handleCompleteQuest}
            className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold"
            disabled={isCompleting || loading}
          >
            {isCompleting ? 'Completando...' : 'Completar'}
          </button>
        )}
        
        {canStartQuest() && (
          <button
            onClick={handleStartQuest}
            className="flex-1 px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm font-semibold"
            disabled={isStarting || loading}
          >
            {isStarting ? 'Iniciando...' : 'Iniciar'}
          </button>
        )}
        
        {isQuestActive() && (
          <button
            className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg cursor-not-allowed text-sm"
            disabled
          >
            Ativa
          </button>
        )}
      </div>
    </div>
  );
}