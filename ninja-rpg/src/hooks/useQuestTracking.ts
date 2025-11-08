import { useState, useEffect, useCallback } from 'react';
import { QuestService } from '@/services/questService';
import { 
  Quest, 
  UserQuest, 
  QuestFilter, 
  QuestProgress, 
  QuestStats,
  QuestListResponse,
  ObjectiveType
} from '@/types/quest';
import { useAuth } from '@/hooks/useAuth';
import { useCharacter } from '@/hooks/useCharacter';

export function useQuestTracking() {
  const { user } = useAuth();
  const { currentCharacter } = useCharacter();
  const questService = new QuestService();

  const [quests, setQuests] = useState<Quest[]>([]);
  const [userQuests, setUserQuests] = useState<UserQuest[]>([]);
  const [availableQuests, setAvailableQuests] = useState<Quest[]>([]);
  const [activeQuests, setActiveQuests] = useState<UserQuest[]>([]);
  const [completedQuests, setCompletedQuests] = useState<UserQuest[]>([]);
  const [questStats, setQuestStats] = useState<QuestStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all quest data
  const fetchQuestData = useCallback(async () => {
    if (!user?.id || !currentCharacter?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch quest list
      const questList = await questService.getQuestList(user.id, currentCharacter.id);
      
      setQuests(questList.quests);
      setUserQuests(questList.user_quests);
      setAvailableQuests(questList.available_quests);
      setActiveQuests(questList.active_quests);
      setCompletedQuests(questList.completed_quests);

      // Fetch quest stats
      const stats = await questService.getQuestStats(user.id, currentCharacter.id);
      setQuestStats(stats);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch quest data');
      console.error('Error fetching quest data:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id, currentCharacter?.id, questService]);

  // Start a quest
  const startQuest = useCallback(async (questId: string) => {
    if (!user?.id || !currentCharacter?.id) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      const result = await questService.startQuest({
        quest_id: questId,
        character_id: currentCharacter.id
      });

      if (result.success) {
        // Refresh quest data
        await fetchQuestData();
        return result;
      }

      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to start quest';
      return { success: false, error };
    }
  }, [user?.id, currentCharacter?.id, questService, fetchQuestData]);

  // Update quest progress
  const updateQuestProgress = useCallback(async (
    questId: string, 
    objectiveType: ObjectiveType, 
    targetId?: string, 
    progressAmount: number = 1
  ) => {
    if (!user?.id || !currentCharacter?.id) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      const result = await questService.updateQuestProgress({
        quest_id: questId,
        objective_type: objectiveType,
        target_id: targetId,
        progress_amount: progressAmount
      });

      if (result.success) {
        // Refresh quest data
        await fetchQuestData();
        return result;
      }

      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to update quest progress';
      return { success: false, error };
    }
  }, [user?.id, currentCharacter?.id, questService, fetchQuestData]);

  // Complete a quest
  const completeQuest = useCallback(async (questId: string) => {
    if (!user?.id || !currentCharacter?.id) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      const result = await questService.completeQuest({
        quest_id: questId,
        character_id: currentCharacter.id
      });

      if (result.success) {
        // Refresh quest data
        await fetchQuestData();
        return result;
      }

      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to complete quest';
      return { success: false, error };
    }
  }, [user?.id, currentCharacter?.id, questService, fetchQuestData]);

  // Check for expired quests
  const checkExpiredQuests = useCallback(async () => {
    if (!user?.id || !currentCharacter?.id) {
      return [];
    }

    try {
      const expiredQuestIds = await questService.checkExpiredQuests(user.id, currentCharacter.id);
      
      if (expiredQuestIds.length > 0) {
        // Refresh quest data
        await fetchQuestData();
      }

      return expiredQuestIds;
    } catch (err) {
      console.error('Error checking expired quests:', err);
      return [];
    }
  }, [user?.id, currentCharacter?.id, questService, fetchQuestData]);

  // Auto-assign available quests
  const autoAssignQuests = useCallback(async () => {
    if (!user?.id || !currentCharacter?.id) {
      return 0;
    }

    try {
      const assignedCount = await questService.autoAssignQuests(user.id, currentCharacter.id);
      
      if (assignedCount > 0) {
        // Refresh quest data
        await fetchQuestData();
      }

      return assignedCount;
    } catch (err) {
      console.error('Error auto-assigning quests:', err);
      return 0;
    }
  }, [user?.id, currentCharacter?.id, questService, fetchQuestData]);

  // Get quest by ID
  const getQuestById = useCallback(async (questId: string) => {
    if (!user?.id || !currentCharacter?.id) {
      return null;
    }

    try {
      return await questService.getQuestDetail(questId, user.id, currentCharacter.id);
    } catch (err) {
      console.error('Error fetching quest detail:', err);
      return null;
    }
  }, [user?.id, currentCharacter?.id, questService]);

  // Get quests by filter
  const getQuestsByFilter = useCallback(async (filter: QuestFilter) => {
    try {
      return await questService.getQuests(filter);
    } catch (err) {
      console.error('Error fetching quests by filter:', err);
      return [];
    }
  }, [questService]);

  // Abandon quest
  const abandonQuest = useCallback(async (questId: string) => {
    if (!user?.id || !currentCharacter?.id) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      const result = await questService.abandonQuest({
        quest_id: questId,
        character_id: currentCharacter.id
      });

      if (result.success) {
        await fetchQuestData();
      }

      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to abandon quest';
      return { success: false, error };
    }
  }, [user?.id, currentCharacter?.id, questService, fetchQuestData]);

  // Initialize quest tracking
  useEffect(() => {
    fetchQuestData();
  }, [fetchQuestData]);

  // Auto-check for expired quests periodically
  useEffect(() => {
    const interval = setInterval(() => {
      checkExpiredQuests();
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [checkExpiredQuests]);

  return {
    // Data
    quests,
    userQuests,
    availableQuests,
    activeQuests,
    completedQuests,
    questStats,
    loading,
    error,

    // Actions
    fetchQuestData,
    startQuest,
    updateQuestProgress,
    completeQuest,
    checkExpiredQuests,
    autoAssignQuests,
    getQuestById,
    getQuestsByFilter,
    abandonQuest
  };
}