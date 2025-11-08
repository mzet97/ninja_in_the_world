import { createSupabaseBrowserClient } from '@/lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';
import { 
  Quest, 
  UserQuest, 
  QuestFilter, 
  QuestProgress, 
  QuestStats,
  StartQuestRequest,
  StartQuestResponse,
  UpdateQuestProgressRequest,
  UpdateQuestProgressResponse,
  CompleteQuestRequest,
  CompleteQuestResponse,
  QuestListResponse,
  QuestDetailResponse,
  QuestReward,
  QuestType,
  QuestDifficulty
} from '@/types/quest';
import { QuestRewardService } from '@/services/questRewardService';

export class QuestService {
  private supabase: SupabaseClient;

  constructor(supabase?: SupabaseClient) {
    this.supabase = supabase ?? createSupabaseBrowserClient();
  }

  // Get all quests with optional filtering
  async getQuests(filter?: QuestFilter): Promise<Quest[]> {
    let query = this.supabase
      .from('quests')
      .select('*')
      .eq('is_active', true);

    if (filter) {
      if (filter.type && filter.type.length > 0) {
        query = query.in('type', filter.type);
      }
      if (filter.difficulty && filter.difficulty.length > 0) {
        query = query.in('difficulty', filter.difficulty);
      }
      if (filter.level_min) {
        query = query.gte('level_requirement', filter.level_min);
      }
      if (filter.level_max) {
        query = query.lte('level_requirement', filter.level_max);
      }
      if (filter.is_repeatable !== undefined) {
        query = query.eq('is_repeatable', filter.is_repeatable);
      }
      if (filter.search_query) {
        query = query.or(`title.ilike.%${filter.search_query}%,description.ilike.%${filter.search_query}%`);
      }
    }

    const { data, error } = await query.order('level_requirement', { ascending: true });

    if (error) {
      console.error('Error fetching quests:', error);
      throw new Error('Failed to fetch quests');
    }

    return data || [];
  }

  // Get user's quest progress
  async getUserQuests(userId: string, characterId: string): Promise<UserQuest[]> {
    const { data, error } = await this.supabase
      .from('user_quests')
      .select(`
        *,
        quest:quests(*)
      `)
      .eq('user_id', userId)
      .eq('character_id', characterId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching user quests:', error);
      throw new Error('Failed to fetch user quests');
    }

    return data || [];
  }

  // Get quest by ID with user progress
  async getQuestDetail(questId: string, userId?: string, characterId?: string): Promise<QuestDetailResponse> {
    // Get quest details
    const { data: questData, error: questError } = await this.supabase
      .from('quests')
      .select('*')
      .eq('id', questId)
      .single();

    if (questError || !questData) {
      throw new Error('Quest not found');
    }

    let userQuest: UserQuest | undefined;
    let canStart = true;
    let prerequisitesMet = true;

    if (userId && characterId) {
      // Get user quest progress
      const { data: userQuestData } = await this.supabase
        .from('user_quests')
        .select('*')
        .eq('user_id', userId)
        .eq('character_id', characterId)
        .eq('quest_id', questId)
        .single();

      userQuest = userQuestData;

      // Check if quest is already active or completed
      if (userQuest && (userQuest.status === 'active' || userQuest.status === 'completed')) {
        canStart = false;
      }

      // Check prerequisites
      if (questData.prerequisites && questData.prerequisites.length > 0) {
        const { data: completedQuests } = await this.supabase
          .from('user_quests')
      .select('quest_id')
      .eq('user_id', userId)
      .eq('character_id', characterId)
      .eq('status', 'completed')
      .in('quest_id', questData.prerequisites);

        const completedQuestIds = completedQuests?.map(q => q.quest_id) || [];
        const missingPrerequisites = questData.prerequisites.filter((id: string) => !completedQuestIds.includes(id));
        
        if (missingPrerequisites.length > 0) {
          prerequisitesMet = false;
          canStart = false;
        }
      }

      // Check level requirement
      const { data: characterData } = await this.supabase
        .from('characters')
        .select('level')
        .eq('id', characterId)
        .single();

      if (characterData && characterData.level < questData.level_requirement) {
        canStart = false;
      }
    }

    // Get requirements and rewards
    const { data: requirements } = await this.supabase
      .from('quest_requirements')
      .select('*')
      .eq('quest_id', questId);

    const { data: rewards } = await this.supabase
      .from('quest_rewards')
      .select('*')
      .eq('quest_id', questId);

    return {
      quest: questData,
      user_quest: userQuest,
      requirements: requirements || [],
      rewards: rewards || [],
      can_start: canStart,
      prerequisites_met: prerequisitesMet
    };
  }

  // Start a quest
  async startQuest(request: StartQuestRequest): Promise<StartQuestResponse> {
    try {
      const { quest_id, character_id } = request;

      // Get current user
      const { data: { user } } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Check if quest exists and is active
      const { data: quest } = await this.supabase
        .from('quests')
        .select('*')
        .eq('id', quest_id)
        .eq('is_active', true)
        .single();

      if (!quest) {
        return { success: false, error: 'Quest not found or inactive' };
      }

      // Check if user already has this quest
      const { data: existingQuest } = await this.supabase
        .from('user_quests')
        .select('*')
        .eq('user_id', user.id)
        .eq('character_id', character_id)
        .eq('quest_id', quest_id)
        .single();

      if (existingQuest) {
        if (existingQuest.status === 'active') {
          return { success: false, error: 'Quest already active' };
        }
        if (existingQuest.status === 'completed' && !quest.is_repeatable) {
          return { success: false, error: 'Quest already completed and not repeatable' };
        }
      }

      // Check level requirement
      const { data: character } = await this.supabase
        .from('characters')
        .select('level')
        .eq('id', character_id)
        .eq('user_id', user.id)
        .single();

      if (!character || character.level < quest.level_requirement) {
        return { success: false, error: 'Level requirement not met' };
      }

      // Calculate expiration time if quest has time limit
      const expiresAt = quest.time_limit_minutes 
        ? new Date(Date.now() + quest.time_limit_minutes * 60000).toISOString()
        : null;

      // Create or update user quest
      let userQuest: UserQuest;
      
      if (existingQuest) {
        // Update existing quest
        const { data, error } = await this.supabase
          .from('user_quests')
          .update({
            status: 'active',
            started_at: new Date().toISOString(),
            expires_at: expiresAt,
            current_objectives: quest.objectives,
            progress_percentage: 0,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingQuest.id)
          .select()
          .single();

        if (error) throw error;
        userQuest = data;
      } else {
        // Create new user quest
        const { data, error } = await this.supabase
          .from('user_quests')
          .insert({
            user_id: user.id,
            character_id,
            quest_id,
            status: 'active',
            started_at: new Date().toISOString(),
            expires_at: expiresAt,
            current_objectives: quest.objectives,
            progress_percentage: 0
          })
          .select()
          .single();

        if (error) throw error;
        userQuest = data;
      }

      return {
        success: true,
        user_quest: userQuest
      };

    } catch (error) {
      console.error('Error starting quest:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start quest'
      };
    }
  }

  // Update quest progress
  async updateQuestProgress(request: UpdateQuestProgressRequest): Promise<UpdateQuestProgressResponse> {
    try {
      const { quest_id, objective_type, target_id, progress_amount } = request;

      // Get current user
      const { data: { user } } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Use the database function to update progress
      const { data: result, error } = await this.supabase
        .rpc('update_quest_progress', {
          p_user_id: user.id,
          p_quest_id: quest_id,
          p_objective_type: objective_type,
          p_target_id: target_id,
          p_progress_amount: progress_amount
        });

      if (error) throw error;

      if (!result) {
        return { success: false, error: 'Quest not found or not active' };
      }

      // Get updated quest progress
      const { data: userQuest } = await this.supabase
        .from('user_quests')
        .select(`
          *,
          quest:quests(*)
        `)
        .eq('user_id', user.id)
        .eq('quest_id', quest_id)
        .single();

      const questProgress: QuestProgress = {
        quest_id,
        status: userQuest.status,
        progress_percentage: userQuest.progress_percentage,
        current_objectives: userQuest.current_objectives,
        can_turn_in: userQuest.status === 'completed',
        rewards_preview: userQuest.quest?.rewards || []
      };

      return {
        success: true,
        quest_progress: questProgress,
        quest_completed: result.status === 'completed'
      };

    } catch (error) {
      console.error('Error updating quest progress:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update quest progress'
      };
    }
  }

  // Complete a quest and claim rewards
  async completeQuest(request: CompleteQuestRequest): Promise<CompleteQuestResponse> {
    try {
      const { quest_id, character_id } = request;

      // Get current user
      const { data: { user } } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      // Get quest details
      const { data: userQuest } = await this.supabase
        .from('user_quests')
        .select(`
          *,
          quest:quests(*)
        `)
        .eq('user_id', user.id)
        .eq('character_id', character_id)
        .eq('quest_id', quest_id)
        .single();

      if (!userQuest) {
        return { success: false, error: 'Quest not found' };
      }

      if (userQuest.status !== 'completed') {
        return { success: false, error: 'Quest not completed' };
      }

      // Get quest rewards
      const rewards: QuestReward[] = userQuest.quest?.rewards || [];

      // Process rewards via QuestRewardService (handles XP/level/items and logs)
      const rewardService = new QuestRewardService();
      const processed = await rewardService.processQuestRewards(user.id, character_id, rewards);

      // Mark quest as turned in
      const { error: turnInError } = await this.supabase
        .from('user_quests')
        .update({
          status: 'turned_in',
          turned_in_at: new Date().toISOString(),
          completion_count: userQuest.completion_count + 1,
          updated_at: new Date().toISOString()
        })
        .eq('id', userQuest.id);

      if (turnInError) throw turnInError;

      return {
        success: true,
        rewards: processed.rewards,
        experience_gained: processed.experience_gained,
        currency_gained: processed.currency_gained,
        items_gained: processed.items_gained
      };

    } catch (error) {
      console.error('Error completing quest:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to complete quest'
      };
    }
  }

  // Abandon an active quest
  async abandonQuest(request: { quest_id: string; character_id: string }): Promise<{ success: boolean; error?: string }> {
    try {
      const { quest_id, character_id } = request;

      const { data: { user } } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      const { data: userQuest, error: uqError } = await this.supabase
        .from('user_quests')
        .select('*')
        .eq('user_id', user.id)
        .eq('character_id', character_id)
        .eq('quest_id', quest_id)
        .eq('status', 'active')
        .maybeSingle();

      if (uqError) {
        console.error('Error checking active quest before abandon:', uqError);
        return { success: false, error: 'Failed to check active quest' };
      }

      if (!userQuest) {
        return { success: false, error: 'Active quest not found' };
      }

      const { error: updError } = await this.supabase
        .from('user_quests')
        .update({ status: 'abandoned', ended_at: new Date().toISOString() })
        .eq('id', userQuest.id);

      if (updError) {
        console.error('Error abandoning quest:', updError);
        return { success: false, error: 'Failed to abandon quest' };
      }

      return { success: true };
    } catch (err) {
      console.error('Exception abandoning quest:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }

  // Get quest statistics for a user
  async getQuestStats(userId: string, characterId: string): Promise<QuestStats> {
    const { data: userQuests } = await this.supabase
      .from('user_quests')
      .select(`
        *,
        quest:quests(*)
      `)
      .eq('user_id', userId)
      .eq('character_id', characterId);

    if (!userQuests) {
      return {
        total_quests: 0,
        completed_quests: 0,
        active_quests: 0,
        failed_quests: 0,
        total_experience_gained: 0,
        total_currency_gained: 0,
        quests_by_type: { main: 0, side: 0, daily: 0, weekly: 0, event: 0 },
        quests_by_difficulty: { easy: 0, medium: 0, hard: 0, extreme: 0 }
      };
    }

    const completedQuests = userQuests.filter(uq => uq.status === 'turned_in');
    const activeQuests = userQuests.filter(uq => uq.status === 'active');
    const failedQuests = userQuests.filter(uq => uq.status === 'failed');

    // Calculate total rewards
    let totalExperience = 0;
    let totalCurrency = 0;

    completedQuests.forEach(uq => {
      if (uq.quest?.rewards) {
        uq.quest.rewards.forEach((reward: QuestReward) => {
          if (reward.type === 'experience') {
            totalExperience += reward.amount || 0;
          } else if (reward.type === 'currency') {
            totalCurrency += reward.amount || 0;
          }
        });
      }
    });

    // Count by type and difficulty
    const questsByType: Record<QuestType, number> = { main: 0, side: 0, daily: 0, weekly: 0, event: 0 };
    const questsByDifficulty: Record<QuestDifficulty, number> = { easy: 0, medium: 0, hard: 0, extreme: 0 };

    userQuests.forEach(uq => {
      if (uq.quest) {
        const typeKey = uq.quest.type as QuestType;
        questsByType[typeKey] = (questsByType[typeKey] || 0) + 1;
        const diffKey = uq.quest.difficulty as QuestDifficulty;
        questsByDifficulty[diffKey] = (questsByDifficulty[diffKey] || 0) + 1;
      }
    });

    return {
      total_quests: userQuests.length,
      completed_quests: completedQuests.length,
      active_quests: activeQuests.length,
      failed_quests: failedQuests.length,
      total_experience_gained: totalExperience,
      total_currency_gained: totalCurrency,
      quests_by_type: questsByType,
      quests_by_difficulty: questsByDifficulty
    };
  }

  // Auto-assign available quests to user
  async autoAssignQuests(userId: string, characterId: string): Promise<number> {
    try {
      const { data, error } = await this.supabase
        .rpc('auto_assign_quests_to_user', {
          p_user_id: userId,
          p_character_id: characterId
        });

      if (error) throw error;

      return data || 0;
    } catch (error) {
      console.error('Error auto-assigning quests:', error);
      return 0;
    }
  }

  // Get available quests for a user
  async getAvailableQuests(userId: string, characterId: string): Promise<Quest[]> {
    // Get user's current quests
    const userQuests = await this.getUserQuests(userId, characterId);
    const questIds = userQuests.map(uq => uq.quest_id);

    // Get all active quests
    const allQuests = await this.getQuests();

    // Filter available quests
    return allQuests.filter(quest => {
      // Check if user already has this quest
      const existingQuest = userQuests.find(uq => uq.quest_id === quest.id);
      
      if (existingQuest) {
        // Check if quest is repeatable and user has completed it
        if (quest.is_repeatable && existingQuest.status === 'turned_in') {
          return true;
        }
        return false;
      }

      return true;
    });
  }

  // Get active quests for a user
  async getActiveQuests(userId: string, characterId: string): Promise<UserQuest[]> {
    const userQuests = await this.getUserQuests(userId, characterId);
    return userQuests.filter(uq => uq.status === 'active');
  }

  // Get completed quests for a user
  async getCompletedQuests(userId: string, characterId: string): Promise<UserQuest[]> {
    const userQuests = await this.getUserQuests(userId, characterId);
    return userQuests.filter(uq => uq.status === 'turned_in');
  }

  // Get quest list with all categories
  async getQuestList(userId: string, characterId: string): Promise<QuestListResponse> {
    const [allQuests, userQuests, availableQuests, activeQuests, completedQuests] = await Promise.all([
      this.getQuests(),
      this.getUserQuests(userId, characterId),
      this.getAvailableQuests(userId, characterId),
      this.getActiveQuests(userId, characterId),
      this.getCompletedQuests(userId, characterId)
    ]);

    return {
      quests: allQuests,
      user_quests: userQuests,
      available_quests: availableQuests,
      active_quests: activeQuests,
      completed_quests: completedQuests
    };
  }

  // Fail a quest (timeout or other failure condition)
  async failQuest(questId: string, characterId: string): Promise<boolean> {
    try {
      const { data: { user } } = await this.supabase.auth.getUser();
      if (!user) return false;

      const { error } = await this.supabase
        .from('user_quests')
        .update({
          status: 'failed',
          failed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('character_id', characterId)
        .eq('quest_id', questId)
        .eq('status', 'active');

      return !error;
    } catch (error) {
      console.error('Error failing quest:', error);
      return false;
    }
  }

  // Check for expired quests and fail them
  async checkExpiredQuests(userId: string, characterId: string): Promise<string[]> {
    try {
      const { data: expiredQuests } = await this.supabase
        .from('user_quests')
        .select('quest_id')
        .eq('user_id', userId)
        .eq('character_id', characterId)
        .eq('status', 'active')
        .lt('expires_at', new Date().toISOString());

      if (!expiredQuests || expiredQuests.length === 0) {
        return [];
      }

      const expiredQuestIds = expiredQuests.map(eq => eq.quest_id);

      // Fail all expired quests
      const { error } = await this.supabase
        .from('user_quests')
        .update({
          status: 'failed',
          failed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .eq('character_id', characterId)
        .in('quest_id', expiredQuestIds);

      if (error) throw error;

      return expiredQuestIds;
    } catch (error) {
      console.error('Error checking expired quests:', error);
      return [];
    }
  }
}