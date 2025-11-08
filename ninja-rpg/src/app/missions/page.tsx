"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useCharacter } from "@/hooks/useCharacter";
import { useQuestTracking } from "@/hooks/useQuestTracking";
import { QuestCard } from "@/components/quest/QuestCard";
import { QuestProgressTracker } from "@/components/quest/QuestProgressTracker";
import { QuestFilter } from "@/components/quest/QuestFilter";
import { QuestStats } from "@/components/quest/QuestStats";
import { QuestDetailModal } from "@/components/quest/QuestDetailModal";
import { QuestFilter as QuestFilterType, ObjectiveType } from "@/types/quest";

export default function MissionsPage() {
  const [filter, setFilter] = useState<QuestFilterType>({});
  const [selectedQuestId, setSelectedQuestId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'available' | 'active' | 'completed' | 'stats'>('available');
  const router = useRouter();
  
  const { user } = useAuth();
  const { currentCharacter } = useCharacter();
  const {
    availableQuests,
    activeQuests,
    completedQuests,
    questStats,
    loading,
    error,
    startQuest,
    updateQuestProgress,
    completeQuest,
    abandonQuest,
    autoAssignQuests
  } = useQuestTracking();

  useEffect(() => {
    if (!user) {
      router.push('/login');
    }
  }, [user, router]);

  useEffect(() => {
    // Auto-assign quests when user levels up or new quests become available
    if (currentCharacter && availableQuests.length > 0) {
      autoAssignQuests();
    }
  }, [currentCharacter?.level, availableQuests.length]);

  const handleStartQuest = async (questId: string) => {
    try {
      await startQuest(questId);
      setActiveTab('active');
    } catch (err) {
      console.error('Erro ao iniciar missão:', err);
      alert('Erro ao iniciar missão: ' + (err instanceof Error ? err.message : 'Erro desconhecido'));
    }
  };

  const handleCompleteQuest = async (questId: string) => {
    try {
      await completeQuest(questId);
      setActiveTab('completed');
    } catch (err) {
      console.error('Erro ao completar missão:', err);
      alert('Erro ao completar missão: ' + (err instanceof Error ? err.message : 'Erro desconhecido'));
    }
  };

  const handleAbandonQuest = async (questId: string) => {
    if (confirm('Tem certeza que deseja abandonar esta missão?')) {
      try {
        await abandonQuest(questId);
      } catch (err) {
        console.error('Erro ao abandonar missão:', err);
        alert('Erro ao abandonar missão: ' + (err instanceof Error ? err.message : 'Erro desconhecido'));
      }
    }
  };

  const handleUpdateProgress = async (
    questId: string,
    objectiveType: ObjectiveType,
    progress: number,
    targetId?: string
  ) => {
    try {
      await updateQuestProgress(questId, objectiveType, targetId, progress);
    } catch (err) {
      console.error('Erro ao atualizar progresso:', err);
    }
  };

  const filterQuests = (quests: any[]) => {
    return quests.filter((quest) => {
      const q = quest?.quest ?? quest;

      // Search filter
      if (filter.search_query) {
        const searchLower = filter.search_query.toLowerCase();
        const title = (q?.title ?? '').toLowerCase();
        const description = (q?.description ?? '').toLowerCase();
        if (!title.includes(searchLower) && !description.includes(searchLower)) {
          return false;
        }
      }

      // Type filter
      const types = filter.type ?? [];
      if (types.length > 0 && !types.includes(q?.type)) {
        return false;
      }

      // Difficulty filter
      const diffs = filter.difficulty ?? [];
      if (diffs.length > 0 && !diffs.includes(q?.difficulty)) {
        return false;
      }

      // Level filter
      if (filter.level_min && currentCharacter && (q?.level_requirement ?? 0) < filter.level_min) {
        return false;
      }
      if (filter.level_max && currentCharacter && (q?.level_requirement ?? 0) > filter.level_max) {
        return false;
      }

      // Repeatable filter
      if (filter.is_repeatable !== undefined && q?.is_repeatable !== filter.is_repeatable) {
        return false;
      }

      return true;
    });
  };

  const getFilteredQuests = () => {
    switch (activeTab) {
      case 'available':
        return filterQuests(availableQuests);
      case 'active':
        return filterQuests(activeQuests);
      case 'completed':
        return filterQuests(completedQuests);
      default:
        return [];
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'facil': return 'text-green-400';
      case 'medio': return 'text-yellow-400';
      case 'dificil': return 'text-orange-400';
      case 'extremo': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-purple-200 text-xl">Carregando missões...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-white">Missões Ninja</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-purple-700 text-white rounded-lg hover:bg-purple-800 transition-colors"
          >
            Voltar ao Menu
          </button>
        </div>

        {activeQuests.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-4">Missões em Progresso</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeQuests.map((userQuest) => (
                <div key={userQuest.id} className="bg-purple-800/30 border border-purple-600 rounded-lg p-4">
                  <h3 className="text-white font-bold">{userQuest.quest?.title ?? 'Missão'}</h3>
                  <p className="text-purple-300 text-sm">Progresso: {userQuest.progress_percentage}%</p>
                  <div className="w-full bg-purple-900 rounded-full h-2 mt-2">
                    <div 
                      className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${userQuest.progress_percentage}%` }}
                    ></div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => handleCompleteQuest(userQuest.quest_id)}
                      disabled={userQuest.progress_percentage < 100}
                      className={`px-3 py-2 rounded-md font-semibold transition-colors ${userQuest.progress_percentage >= 100 ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}
                    >
                      Concluir missão
                    </button>
                    <button
                      onClick={() => handleAbandonQuest(userQuest.quest_id)}
                      className="px-3 py-2 rounded-md font-semibold transition-colors bg-red-700 hover:bg-red-600 text-white"
                    >
                      Abandonar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-2xl font-bold text-white mb-4">Missões Disponíveis</h2>
          {availableQuests.length === 0 ? (
            <div className="text-center text-purple-300 py-8">
              Nenhuma missão disponível no momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableQuests.map((quest) => (
                <div key={quest.id} className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 hover:border-purple-500 transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-xl font-bold text-white">{quest.title}</h3>
                    <span className={`text-sm font-semibold ${getDifficultyColor(quest.difficulty)}`}>
                      {quest.difficulty}
                    </span>
                  </div>
                  
                  <p className="text-gray-300 text-sm mb-4 line-clamp-3">{quest.description}</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Recompensa:</span>
                      <span className="text-yellow-400">--</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Experiência:</span>
                      <span className="text-blue-400">--</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Duração:</span>
                      <span className="text-purple-400">--</span>
                    </div>
                    {quest.level_requirement && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Requisito:</span>
                        <span className="text-orange-400">Nv. {quest.level_requirement}</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleStartQuest(quest.id)}
                    className="w-full py-2 px-4 rounded-lg font-semibold transition-colors bg-purple-700 text-white hover:bg-purple-600"
                  >
                    Iniciar Missão
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}