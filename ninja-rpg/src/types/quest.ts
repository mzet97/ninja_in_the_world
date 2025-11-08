// Quest System Types and Interfaces
export type QuestType = 'main' | 'side' | 'daily' | 'weekly' | 'event';
export type QuestDifficulty = 'easy' | 'medium' | 'hard' | 'extreme';
export type QuestStatus = 'available' | 'active' | 'completed' | 'failed' | 'turned_in';
export type ObjectiveType = 'kill' | 'collect' | 'deliver' | 'talk' | 'explore' | 'craft' | 'train' | 'defeat_player';
export type RewardType = 'experience' | 'currency' | 'item' | 'skill' | 'reputation' | 'title' | 'unlock';
export type RequirementType = 'level' | 'item' | 'skill' | 'quest' | 'reputation' | 'faction';

export interface QuestObjective {
  type: ObjectiveType;
  target: string;
  target_id?: string;
  quantity: number;
  current: number;
  completed: boolean;
  location?: string;
  description?: string;
}

export interface QuestReward {
  type: RewardType;
  amount?: number;
  item_id?: string;
  skill_id?: string;
  reputation_faction?: string;
  title?: string;
  chance?: number;
  is_guaranteed?: boolean;
  // Optional metadata populated during reward processing
  // Experience
  leveled_up?: boolean;
  new_level?: number;
  // Item
  item_name?: string;
  item_rarity?: string;
  // Skill
  already_owned?: boolean;
  skill_name?: string;
  skill_level?: number;
}

export interface QuestRequirement {
  requirement_type: RequirementType;
  requirement_id?: string;
  requirement_value?: string;
  requirement_amount?: number;
  is_optional?: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  type: QuestType;
  difficulty: QuestDifficulty;
  level_requirement: number;
  max_level?: number;
  time_limit_minutes?: number;
  is_repeatable: boolean;
  max_completions: number;
  prerequisites: string[];
  objectives: QuestObjective[];
  rewards: QuestReward[];
  start_location?: string;
  end_location?: string;
  npc_giver?: string;
  npc_turn_in?: string;
  story_line?: string;
  icon?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserQuest {
  id: string;
  user_id: string;
  character_id: string;
  quest_id: string;
  quest?: Quest; // Joined quest data
  status: QuestStatus;
  current_objectives: QuestObjective[];
  progress_percentage: number;
  started_at?: string;
  completed_at?: string;
  failed_at?: string;
  turned_in_at?: string;
  expires_at?: string;
  completion_count: number;
  created_at: string;
  updated_at: string;
}

export interface QuestProgress {
  quest_id: string;
  status: QuestStatus;
  progress_percentage: number;
  current_objectives: QuestObjective[];
  time_remaining?: number; // in minutes
  can_turn_in: boolean;
  rewards_preview: QuestReward[];
}

export interface QuestFilter {
  type?: QuestType[];
  difficulty?: QuestDifficulty[];
  status?: QuestStatus[];
  level_min?: number;
  level_max?: number;
  is_repeatable?: boolean;
  search_query?: string;
}

export interface QuestStats {
  total_quests: number;
  completed_quests: number;
  active_quests: number;
  failed_quests: number;
  total_experience_gained: number;
  total_currency_gained: number;
  quests_by_type: Record<QuestType, number>;
  quests_by_difficulty: Record<QuestDifficulty, number>;
}

export interface StartQuestRequest {
  quest_id: string;
  character_id: string;
}

export interface StartQuestResponse {
  success: boolean;
  user_quest?: UserQuest;
  error?: string;
}

export interface UpdateQuestProgressRequest {
  quest_id: string;
  objective_type: ObjectiveType;
  target_id?: string;
  progress_amount: number;
}

export interface UpdateQuestProgressResponse {
  success: boolean;
  quest_progress?: QuestProgress;
  quest_completed?: boolean;
  rewards_gained?: QuestReward[];
  error?: string;
}

export interface CompleteQuestRequest {
  quest_id: string;
  character_id: string;
}

export interface CompleteQuestResponse {
  success: boolean;
  rewards?: QuestReward[];
  experience_gained?: number;
  currency_gained?: number;
  items_gained?: string[];
  error?: string;
}

export interface QuestLogEntry {
  id: string;
  user_id: string;
  character_id: string;
  quest_id: string;
  quest_title: string;
  action: 'started' | 'completed' | 'failed' | 'turned_in';
  details?: Record<string, any>;
  created_at: string;
}

export interface DailyQuestReset {
  user_id: string;
  character_id: string;
  reset_date: string;
  quests_reset: string[];
  new_daily_quests: string[];
}

// API Response Types
export interface QuestListResponse {
  quests: Quest[];
  user_quests: UserQuest[];
  available_quests: Quest[];
  active_quests: UserQuest[];
  completed_quests: UserQuest[];
}

export interface QuestDetailResponse {
  quest: Quest;
  user_quest?: UserQuest;
  requirements: QuestRequirement[];
  rewards: QuestReward[];
  can_start: boolean;
  prerequisites_met: boolean;
}

export interface QuestProgressResponse {
  active_quests: UserQuest[];
  available_quests: Quest[];
  daily_quests_available: boolean;
  weekly_quests_available: boolean;
  next_daily_reset?: string;
  next_weekly_reset?: string;
}