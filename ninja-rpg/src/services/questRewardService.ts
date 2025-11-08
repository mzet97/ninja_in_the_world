import { createSupabaseBrowserClient } from '@/lib/supabase';
import { 
  QuestReward,
  CompleteQuestResponse 
} from '@/types/quest';
import { calculateBaseAttributeValue } from '@/lib/ninja-stats';

export class QuestRewardService {
  private supabase;

  constructor() {
    this.supabase = createSupabaseBrowserClient();
  }

  // Process quest rewards
  async processQuestRewards(
    userId: string,
    characterId: string,
    rewards: QuestReward[]
  ): Promise<CompleteQuestResponse> {
    try {
      let totalExperience = 0;
      let totalCurrency = 0;
      const itemsGained: string[] = [];
      const processedRewards: QuestReward[] = [];

      // Process each reward
      for (const reward of rewards) {
        const processedReward = await this.processSingleReward(
          userId,
          characterId,
          reward
        );

        if (processedReward.success) {
          processedRewards.push(processedReward.reward);

          if (processedReward.reward.type === 'experience') {
            totalExperience += processedReward.reward.amount || 0;
          } else if (processedReward.reward.type === 'currency') {
            totalCurrency += processedReward.reward.amount || 0;
          } else if (processedReward.reward.type === 'item' && processedReward.reward.item_id) {
            itemsGained.push(processedReward.reward.item_id);
          }
        }
      }

      return {
        success: true,
        rewards: processedRewards,
        experience_gained: totalExperience,
        currency_gained: totalCurrency,
        items_gained: itemsGained
      };

    } catch (error) {
      console.error('Error processing quest rewards:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process quest rewards'
      };
    }
  }

  // Process a single reward
  private async processSingleReward(
    userId: string,
    characterId: string,
    reward: QuestReward
  ): Promise<{ success: boolean; reward: QuestReward }> {
    try {
      switch (reward.type) {
        case 'experience':
          return await this.grantExperience(userId, characterId, reward);
        case 'currency':
          return await this.grantCurrency(userId, characterId, reward);
        case 'item':
          return await this.grantItem(userId, characterId, reward);
        case 'skill':
          return await this.grantSkill(userId, characterId, reward);
        case 'title':
          return await this.grantTitle(userId, characterId, reward);
        default:
          throw new Error(`Unknown reward type: ${reward.type}`);
      }
    } catch (error) {
      console.error(`Error processing reward ${reward.type}:`, error);
      return {
        success: false,
        reward: { ...reward, amount: 0, item_id: undefined }
      };
    }
  }

  // Grant experience reward
  private async grantExperience(
    userId: string,
    characterId: string,
    reward: QuestReward
  ): Promise<{ success: boolean; reward: QuestReward }> {
    try {
      const { data: character, error: fetchError } = await this.supabase
        .from('characters')
        .select('experience, level')
        .eq('id', characterId)
        .eq('user_id', userId)
        .single();

      if (fetchError || !character) {
        throw new Error('Character not found');
      }

      const newExperience = character.experience + (reward.amount || 0);

      // Check for level up
      const newLevel = this.calculateLevelFromExperience(newExperience);
      const leveledUp = newLevel > character.level;

      const { error: updateError } = await this.supabase
        .from('characters')
        .update({
          experience: newExperience,
          level: newLevel,
          updated_at: new Date().toISOString()
        })
        .eq('id', characterId)
        .eq('user_id', userId);

      if (updateError) throw updateError;

      // If leveled up, synchronize atributos in estatisticas_ninja
      if (leveledUp) {
        try {
          const baseValue = calculateBaseAttributeValue(newLevel);
          const { error: statsError } = await this.supabase
            .from('estatisticas_ninja')
            .update({
              nivel: newLevel,
              forca: baseValue,
              agilidade: baseValue,
              inteligencia: baseValue,
              chakra: baseValue,
              resistencia: baseValue,
              vida: baseValue,
              updated_at: new Date().toISOString()
            })
            .eq('ninja_id', characterId);

          if (statsError) {
            // Log but do not fail reward processing
            console.error('Error updating estatisticas_ninja on level up:', statsError);
          }
        } catch (e) {
          console.error('Error calculating or updating stats on level up:', e);
        }
      }

      // Log the reward
      await this.logQuestReward(userId, characterId, 'experience', reward.amount || 0);

      return {
        success: true,
        reward: {
          ...reward,
          amount: reward.amount,
          leveled_up: leveledUp,
          new_level: newLevel
        }
      };

    } catch (error) {
      console.error('Error granting experience:', error);
      return {
        success: false,
        reward: { ...reward, amount: 0 }
      };
    }
  }

  // Grant currency reward
  private async grantCurrency(
    userId: string,
    characterId: string,
    reward: QuestReward
  ): Promise<{ success: boolean; reward: QuestReward }> {
    try {
      const { data: character, error: fetchError } = await this.supabase
        .from('characters')
        .select('ryo')
        .eq('id', characterId)
        .eq('user_id', userId)
        .single();

      if (fetchError || !character) {
        throw new Error('Character not found');
      }

      const newCurrency = character.ryo + (reward.amount || 0);

      const { error: updateError } = await this.supabase
        .from('characters')
        .update({
          ryo: newCurrency,
          updated_at: new Date().toISOString()
        })
        .eq('id', characterId)
        .eq('user_id', userId);

      if (updateError) throw updateError;

      // Log the reward
      await this.logQuestReward(userId, characterId, 'currency', reward.amount || 0);

      return {
        success: true,
        reward: {
          ...reward,
          amount: reward.amount
        }
      };

    } catch (error) {
      console.error('Error granting currency:', error);
      return {
        success: false,
        reward: { ...reward, amount: 0 }
      };
    }
  }

  // Grant item reward
  private async grantItem(
    userId: string,
    characterId: string,
    reward: QuestReward
  ): Promise<{ success: boolean; reward: QuestReward }> {
    try {
      if (!reward.item_id) {
        throw new Error('Item ID not specified for item reward');
      }

      // Check if item exists
      const { data: item, error: itemError } = await this.supabase
        .from('items')
        .select('*')
        .eq('id', reward.item_id)
        .single();

      if (itemError || !item) {
        throw new Error('Item not found');
      }

      // Add item to inventory
      const { error: inventoryError } = await this.supabase
        .from('inventario')
        .insert({
          user_id: userId,
          character_id: characterId,
          item_id: reward.item_id,
          quantidade: reward.amount || 1,
          equipado: false,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (inventoryError) throw inventoryError;

      // Log the reward
      await this.logQuestReward(userId, characterId, 'item', reward.amount || 1, reward.item_id);

      return {
        success: true,
        reward: {
          ...reward,
          amount: reward.amount || 1,
          item_name: item.nome,
          item_rarity: item.raridade
        }
      };

    } catch (error) {
      console.error('Error granting item:', error);
      return {
        success: false,
        reward: { ...reward, amount: 0, item_id: undefined }
      };
    }
  }

  // Grant skill reward
  private async grantSkill(
    userId: string,
    characterId: string,
    reward: QuestReward
  ): Promise<{ success: boolean; reward: QuestReward }> {
    try {
      if (!reward.skill_id) {
        throw new Error('Skill ID not specified for skill reward');
      }

      // Check if skill exists
      const { data: skill, error: skillError } = await this.supabase
        .from('skills')
        .select('*')
        .eq('id', reward.skill_id)
        .single();

      if (skillError || !skill) {
        throw new Error('Skill not found');
      }

      // Check if character already has this skill
      const { data: existingSkill } = await this.supabase
        .from('character_skills')
        .select('id')
        .eq('character_id', characterId)
        .eq('skill_id', reward.skill_id)
        .single();

      if (existingSkill) {
        // Character already has this skill
        return {
          success: true,
          reward: {
            ...reward,
            already_owned: true,
            skill_name: skill.nome
          }
        };
      }

      // Add skill to character
      const { error: addError } = await this.supabase
        .from('character_skills')
        .insert({
          character_id: characterId,
          skill_id: reward.skill_id,
          nivel: 1,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (addError) throw addError;

      // Log the reward
      await this.logQuestReward(userId, characterId, 'skill', 1, undefined, reward.skill_id);

      return {
        success: true,
        reward: {
          ...reward,
          skill_name: skill.nome,
          skill_level: 1
        }
      };

    } catch (error) {
      console.error('Error granting skill:', error);
      return {
        success: false,
        reward: { ...reward, amount: 0 }
      };
    }
  }

  // Grant title reward
  private async grantTitle(
    userId: string,
    characterId: string,
    reward: QuestReward
  ): Promise<{ success: boolean; reward: QuestReward }> {
    try {
      if (!reward.title) {
        throw new Error('Title not specified for title reward');
      }

      // Update character title
      const { error: updateError } = await this.supabase
        .from('characters')
        .update({
          titulo: reward.title,
          updated_at: new Date().toISOString()
        })
        .eq('id', characterId)
        .eq('user_id', userId);

      if (updateError) throw updateError;

      // Log the reward
      await this.logQuestReward(userId, characterId, 'title', 1, undefined, undefined, reward.title);

      return {
        success: true,
        reward: {
          ...reward,
          amount: 1
        }
      };

    } catch (error) {
      console.error('Error granting title:', error);
      return {
        success: false,
        reward: { ...reward, amount: 0 }
      };
    }
  }

  // Calculate level from experience
  private calculateLevelFromExperience(experience: number): number {
    // Simple level calculation - you can adjust this formula
    const baseLevel = 1;
    const experiencePerLevel = 100;
    
    return Math.floor(experience / experiencePerLevel) + baseLevel;
  }

  // Log quest reward for audit purposes
  private async logQuestReward(
    userId: string,
    characterId: string,
    rewardType: string,
    amount: number,
    itemId?: string,
    skillId?: string,
    title?: string
  ): Promise<void> {
    try {
      await this.supabase
        .from('quest_reward_logs')
        .insert({
          user_id: userId,
          character_id: characterId,
          reward_type: rewardType,
          amount,
          item_id: itemId,
          skill_id: skillId,
          title,
          created_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('Error logging quest reward:', error);
      // Don't throw error here as logging is not critical
    }
  }

  // Get reward history for a character
  async getRewardHistory(userId: string, characterId: string, limit: number = 50) {
    try {
      const { data, error } = await this.supabase
        .from('quest_reward_logs')
        .select(`
          *,
          item:items(*),
          skill:skills(*)
        `)
        .eq('user_id', userId)
        .eq('character_id', characterId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching reward history:', error);
      return [];
    }
  }

  // Get total rewards earned by type
  async getTotalRewards(userId: string, characterId: string) {
    try {
      const { data, error } = await this.supabase
        .from('quest_reward_logs')
        .select('reward_type, amount')
        .eq('user_id', userId)
        .eq('character_id', characterId);

      if (error) throw error;

      const totals = {
        experience: 0,
        currency: 0,
        items: 0,
        skills: 0,
        titles: 0
      };

      data?.forEach(log => {
        if (log.reward_type === 'experience') {
          totals.experience += log.amount;
        } else if (log.reward_type === 'currency') {
          totals.currency += log.amount;
        } else if (log.reward_type === 'item') {
          totals.items += log.amount;
        } else if (log.reward_type === 'skill') {
          totals.skills += log.amount;
        } else if (log.reward_type === 'title') {
          totals.titles += log.amount;
        }
      });

      return totals;
    } catch (error) {
      console.error('Error fetching total rewards:', error);
      return {
        experience: 0,
        currency: 0,
        items: 0,
        skills: 0,
        titles: 0
      };
    }
  }
}