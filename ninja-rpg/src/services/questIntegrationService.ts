import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { QuestService } from './questService';
import { tracedLogger } from '@/lib/observability/logger';

export class QuestIntegrationService {
  private questService: QuestService;

  constructor(private supabase: SupabaseClient) {
    this.questService = new QuestService(supabase);
  }

  /**
   * Update quest progress based on combat results
   */
  async updateCombatProgress(
    userId: string,
    characterId: string,
    combatResult: {
      targetId: string;
      targetType: 'player' | 'npc' | 'enemy';
      damageDealt: number;
      defeated: boolean;
      attackType: 'physical' | 'ninjutsu' | 'taijutsu' | 'genjutsu';
      enemyName?: string;
    }
  ): Promise<void> {
    try {
      // Get active quests for the user
      const userQuests = await this.questService.getUserQuests(userId, characterId);
      const activeQuests = userQuests.filter(q => q.status === 'active');

      for (const userQuest of activeQuests) {
        const quest = userQuest.quest;
        if (!quest) continue;

        for (const objective of quest.objectives) {
          let shouldUpdate = false;
          let progressIncrement = 0;

          // Check if objective matches combat action
          switch (objective.type) {
            case 'kill':
              if (combatResult.defeated) {
                // Optional target matching by id or name
                if (!objective.target_id || objective.target_id === combatResult.targetId) {
                  shouldUpdate = true;
                  progressIncrement = 1;
                }
              }
              break;
            case 'defeat_player':
              if (combatResult.defeated && combatResult.targetType === 'player') {
                shouldUpdate = true;
                progressIncrement = 1;
              }
              break;
            default:
              // Unsupported objective types ignored here
              break;
          }

          if (shouldUpdate) {
            await this.questService.updateQuestProgress({
              quest_id: userQuest.quest_id,
              objective_type: objective.type,
              target_id: objective.target_id,
              progress_amount: progressIncrement
            });
          }
        }
      }
    } catch (error) {
      tracedLogger.error('Error updating combat quest progress', {
        userId,
        characterId,
        combatResult,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Update quest progress for collection objectives
   */
  async updateCollectionProgress(
    userId: string,
    characterId: string,
    collectionResult: {
      itemId: string;
      itemName: string;
      quantity: number;
      collectionType: 'gather' | 'craft' | 'find';
      location?: string;
    }
  ): Promise<void> {
    try {
      const userQuests = await this.questService.getUserQuests(userId, characterId);
      const activeQuests = userQuests.filter(q => q.status === 'active');

      for (const userQuest of activeQuests) {
        const quest = userQuest.quest;
        if (!quest) continue;

        for (const objective of quest.objectives) {
          let shouldUpdate = false;

          if (objective.type === 'collect' && 
              (objective.target_id === collectionResult.itemId || 
               objective.target === collectionResult.itemName)) {
            shouldUpdate = true;
          }

          if (shouldUpdate) {
            await this.questService.updateQuestProgress({
              quest_id: userQuest.quest_id,
              objective_type: objective.type,
              target_id: objective.target_id,
              progress_amount: collectionResult.quantity
            });
          }
        }
      }
    } catch (error) {
      tracedLogger.error('Error updating collection quest progress', {
        userId,
        characterId,
        collectionResult,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Update quest progress for exploration objectives
   */
  async updateExplorationProgress(
    userId: string,
    characterId: string,
    explorationResult: {
      location: string;
      locationType: 'area' | 'dungeon' | 'village' | 'map';
      discovered: boolean;
      visited: boolean;
    }
  ): Promise<void> {
    try {
      const userQuests = await this.questService.getUserQuests(userId, characterId);
      const activeQuests = userQuests.filter(q => q.status === 'active');

      for (const userQuest of activeQuests) {
        const quest = userQuest.quest;
        if (!quest) continue;

        for (const objective of quest.objectives) {
          let shouldUpdate = false;

          if (objective.type === 'explore' && 
              (objective.location === explorationResult.location ||
               objective.target === explorationResult.locationType)) {
            shouldUpdate = true;
          }

          if (shouldUpdate) {
            await this.questService.updateQuestProgress({
              quest_id: userQuest.quest_id,
              objective_type: objective.type,
              target_id: objective.target_id,
              progress_amount: 1
            });
          }
        }
      }
    } catch (error) {
      tracedLogger.error('Error updating exploration quest progress', {
        userId,
        characterId,
        explorationResult,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Update quest progress for social/interaction objectives
   */
  async updateSocialProgress(
    userId: string,
    characterId: string,
    socialResult: {
      interactionType: 'talk' | 'trade' | 'team_up' | 'challenge';
      targetCharacterId?: string;
      targetCharacterName?: string;
      success: boolean;
    }
  ): Promise<void> {
    try {
      const userQuests = await this.questService.getUserQuests(userId, characterId);
      const activeQuests = userQuests.filter(q => q.status === 'active');

      for (const userQuest of activeQuests) {
        const quest = userQuest.quest;
        if (!quest) continue;

        for (const objective of quest.objectives) {
          let shouldUpdate = false;

          if (objective.type === 'talk' && 
              socialResult.interactionType === 'talk' && 
              socialResult.success) {
            shouldUpdate = true;
          }

          if (shouldUpdate) {
            await this.questService.updateQuestProgress({
              quest_id: userQuest.quest_id,
              objective_type: objective.type,
              target_id: objective.target_id,
              progress_amount: 1
            });
          }
        }
      }
    } catch (error) {
      tracedLogger.error('Error updating social quest progress', {
        userId,
        characterId,
        socialResult,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Update quest progress for training/skill objectives
   */
  async updateTrainingProgress(
    userId: string,
    characterId: string,
    trainingResult: {
      skillId?: string;
      skillName?: string;
      statTrained?: string;
      trainingType: 'skill' | 'stat' | 'jutsu';
      progress: number;
      success: boolean;
    }
  ): Promise<void> {
    try {
      const userQuests = await this.questService.getUserQuests(userId, characterId);
      const activeQuests = userQuests.filter(q => q.status === 'active');

      for (const userQuest of activeQuests) {
        const quest = userQuest.quest;
        if (!quest) continue;

        for (const objective of quest.objectives) {
          let shouldUpdate = false;

          if (objective.type === 'train' && 
              trainingResult.success) {
            shouldUpdate = true;
          }

          if (shouldUpdate) {
            await this.questService.updateQuestProgress({
              quest_id: userQuest.quest_id,
              objective_type: objective.type,
              target_id: objective.target_id,
              progress_amount: trainingResult.progress
            });
          }
        }
      }
    } catch (error) {
      tracedLogger.error('Error updating training quest progress', {
        userId,
        characterId,
        trainingResult,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Check and auto-complete quests that have met all objectives
   */
  async checkAutoCompletion(userId: string, characterId: string): Promise<void> {
    try {
      const userQuests = await this.questService.getUserQuests(userId, characterId);
      const activeQuests = userQuests.filter(q => q.status === 'active');

      for (const userQuest of activeQuests) {
        const quest = userQuest.quest;
        if (!quest) continue;

        // Check if all objectives are completed
        const allObjectivesCompleted = (userQuest.current_objectives || []).every(o => o.completed || (o.current >= o.quantity));

        if (allObjectivesCompleted) {
          // Auto-complete the quest
          await this.questService.completeQuest({ quest_id: userQuest.quest_id, character_id: characterId });
          
          tracedLogger.info('Quest auto-completed', {
            userId,
            characterId,
            questId: quest.id,
            questTitle: quest.title
          });
        }
      }
    } catch (error) {
      tracedLogger.error('Error checking quest auto-completion', {
        userId,
        characterId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Handle quest completion notifications and rewards
   */
  async handleQuestCompletion(
    userId: string,
    characterId: string,
    questId: string
  ): Promise<void> {
    try {
      // Complete the quest and get rewards
      const result = await this.questService.completeQuest({ quest_id: questId, character_id: characterId });
      
      if (result.success && result.rewards) {
        // Log quest completion for analytics
        tracedLogger.info('Quest completed with rewards', {
          userId,
          characterId,
          questId,
          experienceGained: result.experience_gained,
          currencyGained: result.currency_gained,
          itemsGained: result.items_gained
        });

        // Check if this unlocks new quests
        await this.checkNewQuestUnlocks(userId, characterId);
      }
    } catch (error) {
      tracedLogger.error('Error handling quest completion', {
        userId,
        characterId,
        questId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Check if completing a quest unlocks new quests
   */
  private async checkNewQuestUnlocks(userId: string, characterId: string): Promise<void> {
    try {
      // Auto-assign quests that might be unlocked
      await this.questService.autoAssignQuests(userId, characterId);
    } catch (error) {
      tracedLogger.error('Error checking new quest unlocks', {
        userId,
        characterId,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}