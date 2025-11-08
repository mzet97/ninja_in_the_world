// Tipos principais do sistema administrativo

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  avatar?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  permissions: Permission[];
}

export interface AdminRole {
  id: string;
  name: string;
  level: number;
  permissions: Permission[];
  description: string;
  isActive: boolean;
}

export interface Permission {
  id: string;
  resource: string; // 'players' | 'characters' | 'items' | 'quests' | 'skills' | 'tournaments' | 'analytics' | 'logs'
  actions: PermissionAction[];
  conditions?: PermissionCondition[];
}

export type PermissionAction = 'read' | 'write' | 'delete' | 'moderate' | 'export' | 'manage';

export interface PermissionCondition {
  field: string;
  operator: 'eq' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'contains';
  value: any;
}

// Tipos para CRUDs
export interface Player {
  id: string;
  email: string;
  username: string;
  nickname?: string;
  avatar?: string;
  level: number;
  experience: number;
  coins: number;
  gems: number;
  isActive: boolean;
  isBanned: boolean;
  banReason?: string;
  banExpiresAt?: string;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  character?: Character;
  stats?: PlayerStats;
}

export interface Character {
  id: string;
  userId: string;
  name: string;
  level: number;
  experience: number;
  health: number;
  maxHealth: number;
  chakra: number;
  maxChakra: number;
  strength: number;
  agility: number;
  intelligence: number;
  resistance: number;
  trainingPoints: number;
  specializations: Specializations;
  village: string;
  clan?: string;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Specializations {
  genjutsu: number;
  ninjutsu: number;
  taijutsu: number;
  shinjutsu: number;
}

export interface PlayerStats {
  totalPlayTime: number;
  missionsCompleted: number;
  pvpWins: number;
  pvpLosses: number;
  tournamentsWon: number;
  itemsCrafted: number;
  friendsCount: number;
  guildName?: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  type: QuestType;
  difficulty: QuestDifficulty;
  levelRequirement: number;
  timeLimit?: number;
  objectives: QuestObjective[];
  rewards: QuestReward;
  prerequisites?: string[];
  location?: QuestLocation;
  npcs?: string[];
  isActive: boolean;
  isRepeatable: boolean;
  maxCompletions?: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type QuestType = 'main' | 'side' | 'daily' | 'weekly' | 'event' | 'guild' | 'pvp';
export type QuestDifficulty = 'easy' | 'medium' | 'hard' | 'legendary' | 'epic';

export interface QuestObjective {
  id: string;
  description: string;
  target: number;
  current: number;
  type: ObjectiveType;
  targetId?: string;
  location?: string;
}

export type ObjectiveType = 'kill' | 'collect' | 'deliver' | 'explore' | 'talk' | 'craft' | 'win_pvp' | 'complete_quest';

export interface QuestReward {
  experience: number;
  coins: number;
  gems?: number;
  items?: RewardItem[];
  skills?: string[];
  reputation?: number;
}

export interface RewardItem {
  itemId: string;
  quantity: number;
  chance?: number;
}

export interface QuestLocation {
  region: string;
  area: string;
  coordinates?: {
    x: number;
    y: number;
  };
}

export interface Item {
  id: string;
  name: string;
  description: string;
  type: ItemType;
  category: ItemCategory;
  rarity: Rarity;
  level: number;
  icon?: string;
  stats?: ItemStats;
  requirements?: ItemRequirements;
  effects?: ItemEffect[];
  price: number;
  sellPrice: number;
  isTradeable: boolean;
  isSellable: boolean;
  maxStack: number;
  cooldown?: number;
  durability?: number;
  maxDurability?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ItemType = 'weapon' | 'armor' | 'accessory' | 'consumable' | 'material' | 'cosmetic' | 'quest';
export type ItemCategory = 'katana' | 'kunai' | 'shuriken' | 'armor' | 'helmet' | 'gloves' | 'boots' | 'ring' | 'necklace' | 'potion' | 'food' | 'scroll' | 'material' | 'cosmetic';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface ItemStats {
  strength?: number;
  agility?: number;
  intelligence?: number;
  resistance?: number;
  health?: number;
  chakra?: number;
  attack?: number;
  defense?: number;
  criticalChance?: number;
  criticalDamage?: number;
}

export interface ItemRequirements {
  level?: number;
  strength?: number;
  agility?: number;
  intelligence?: number;
  resistance?: number;
  village?: string;
  clan?: string;
}

export interface ItemEffect {
  type: EffectType;
  value: number;
  duration?: number;
  chance?: number;
}

export type EffectType = 'heal' | 'damage' | 'buff' | 'debuff' | 'shield' | 'teleport' | 'summon' | 'transform';

export interface Skill {
  id: string;
  name: string;
  description: string;
  type: SkillType;
  element: Element;
  category: SkillCategory;
  level: number;
  chakraCost: number;
  healthCost?: number;
  cooldown: number;
  damage?: number;
  healing?: number;
  effects?: SkillEffect[];
  requirements?: SkillRequirements;
  animations?: string[];
  icon?: string;
  isActive: boolean;
  isUltimate?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SkillType = 'ninjutsu' | 'genjutsu' | 'taijutsu' | 'shinjutsu' | 'senjutsu';
export type Element = 'fire' | 'water' | 'earth' | 'wind' | 'lightning' | 'yin' | 'yang' | 'none';
export type SkillCategory = 'offensive' | 'defensive' | 'support' | 'healing' | 'buff' | 'debuff' | 'summon' | 'transformation';

export interface SkillEffect {
  type: EffectType;
  value: number;
  duration: number;
  chance?: number;
  target: 'self' | 'enemy' | 'ally' | 'all_enemies' | 'all_allies';
}

export interface SkillRequirements {
  level?: number;
  specialization?: {
    type: keyof Specializations;
    value: number;
  };
  village?: string;
  clan?: string;
  questCompleted?: string;
}

export interface Tournament {
  id: string;
  name: string;
  description: string;
  type: TournamentType;
  status: TournamentStatus;
  startDate: string;
  endDate: string;
  registrationStart: string;
  registrationEnd: string;
  maxParticipants: number;
  minLevel: number;
  maxLevel?: number;
  entryFee?: number;
  prizes: TournamentPrize[];
  rules: TournamentRules;
  participants: TournamentParticipant[];
  brackets?: TournamentBracket[];
  currentRound: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type TournamentType = 'single_elimination' | 'double_elimination' | 'round_robin' | 'swiss' | 'league';
export type TournamentStatus = 'upcoming' | 'registration_open' | 'registration_closed' | 'ongoing' | 'completed' | 'cancelled';

export interface TournamentPrize {
  position: number;
  coins: number;
  gems?: number;
  items?: string[];
  skills?: string[];
  title?: string;
  badge?: string;
}

export interface TournamentRules {
  timeLimit?: number;
  maxRounds?: number;
  allowedItems?: string[];
  bannedItems?: string[];
  allowedSkills?: string[];
  bannedSkills?: string[];
  specialRules?: string[];
}

export interface TournamentParticipant {
  userId: string;
  characterName: string;
  level: number;
  village: string;
  wins: number;
  losses: number;
  points: number;
  status: 'active' | 'eliminated' | 'disqualified';
}

export interface TournamentBracket {
  round: number;
  matches: TournamentMatch[];
}

export interface TournamentMatch {
  id: string;
  participant1: string;
  participant2: string;
  winner?: string;
  score?: {
    participant1: number;
    participant2: number;
  };
  startTime?: string;
  endTime?: string;
  status: 'pending' | 'ongoing' | 'completed' | 'cancelled';
}

// Tipos para Analytics e Logs
export interface DashboardStats {
  totalPlayers: number;
  activePlayers: number;
  newPlayersToday: number;
  newPlayersThisWeek: number;
  newPlayersThisMonth: number;
  totalRevenue: number;
  revenueToday: number;
  revenueThisWeek: number;
  revenueThisMonth: number;
  averageSessionTime: number;
  retentionRate: number;
  churnRate: number;
  conversionRate: number;
}

export interface ActivityLog {
  id: string;
  userId?: string;
  userEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
  severity: LogSeverity;
}

export type LogSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface AuditLog extends ActivityLog {
  adminId: string;
  adminEmail: string;
  changes?: Record<string, {
    old: any;
    new: any;
  }>;
}

// Tipos para API Responses
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    detail?: string;
  };
  metadata?: {
    total?: number;
    page?: number;
    pageSize?: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  metadata: {
    total: number;
    page: number;
    pageSize: number;
    hasNext: boolean;
    hasPrev: boolean;
    totalPages: number;
  };
}

// Tipos para Forms e Filters
export interface UserFilter {
  search?: string;
  levelMin?: number;
  levelMax?: number;
  status?: 'active' | 'banned' | 'inactive';
  village?: string;
  clan?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'createdAt' | 'lastLoginAt' | 'level' | 'experience';
  sortOrder?: 'asc' | 'desc';
}

export interface QuestFilter {
  search?: string;
  type?: QuestType;
  difficulty?: QuestDifficulty;
  levelMin?: number;
  levelMax?: number;
  status?: 'active' | 'inactive';
  isRepeatable?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

export interface ItemFilter {
  search?: string;
  type?: ItemType;
  category?: ItemCategory;
  rarity?: Rarity;
  levelMin?: number;
  levelMax?: number;
  isTradeable?: boolean;
  priceMin?: number;
  priceMax?: number;
}

// Tipos para Charts e Analytics
export interface ChartData {
  labels: string[];
  datasets: ChartDataset[];
}

export interface ChartDataset {
  label: string;
  data: number[];
  backgroundColor?: string | string[];
  borderColor?: string | string[];
  borderWidth?: number;
  fill?: boolean;
}

export interface TimeSeriesData {
  timestamp: string;
  value: number;
  label?: string;
}

// Tipos para Export
export interface ExportOptions {
  format: 'csv' | 'json' | 'xlsx';
  fields?: string[];
  filters?: Record<string, any>;
  dateRange?: {
    from: string;
    to: string;
  };
}

// Constantes e Enums
export const ADMIN_ROLES = [
  { id: 'super_admin', name: 'Super Admin', level: 100, description: 'Acesso total a todos os sistemas' },
  { id: 'admin_senior', name: 'Admin Sênior', level: 90, description: 'Gerenciamento completo exceto configurações de sistema' },
  { id: 'admin', name: 'Admin', level: 70, description: 'Gerenciamento de jogadores, missões, itens' },
  { id: 'moderator', name: 'Moderador', level: 50, description: 'Gerenciamento de chat, denúncias, eventos' },
  { id: 'support', name: 'Suporte', level: 30, description: 'Visualização de dados, suporte a jogadores' },
] as const;

export const QUEST_TYPES: QuestType[] = ['main', 'side', 'daily', 'weekly', 'event', 'guild', 'pvp'];
export const QUEST_DIFFICULTIES: QuestDifficulty[] = ['easy', 'medium', 'hard', 'legendary', 'epic'];
export const ITEM_TYPES: ItemType[] = ['weapon', 'armor', 'accessory', 'consumable', 'material', 'cosmetic', 'quest'];
export const ITEM_CATEGORIES: ItemCategory[] = ['katana', 'kunai', 'shuriken', 'armor', 'helmet', 'gloves', 'boots', 'ring', 'necklace', 'potion', 'food', 'scroll', 'material', 'cosmetic'];
export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
export const SKILL_TYPES: SkillType[] = ['ninjutsu', 'genjutsu', 'taijutsu', 'shinjutsu', 'senjutsu'];
export const ELEMENTS: Element[] = ['fire', 'water', 'earth', 'wind', 'lightning', 'yin', 'yang', 'none'];
export const TOURNAMENT_TYPES: TournamentType[] = ['single_elimination', 'double_elimination', 'round_robin', 'swiss', 'league'];
export const TOURNAMENT_STATUSES: TournamentStatus[] = ['upcoming', 'registration_open', 'registration_closed', 'ongoing', 'completed', 'cancelled'];