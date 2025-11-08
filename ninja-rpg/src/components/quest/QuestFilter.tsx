import { useState } from 'react';
import type { QuestType, QuestDifficulty, QuestFilter } from '@/types/quest';

interface QuestFilterProps {
  onFilterChange: (filter: QuestFilter) => void;
  currentFilter: QuestFilter;
}

export function QuestFilter({ onFilterChange, currentFilter }: QuestFilterProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const questTypes: QuestType[] = ['main', 'side', 'daily', 'weekly', 'event'];
  const difficulties: QuestDifficulty[] = ['easy', 'medium', 'hard', 'extreme'];

  const handleTypeChange = (type: QuestType) => {
    const newTypes = currentFilter.type?.includes(type)
      ? currentFilter.type.filter(t => t !== type)
      : [...(currentFilter.type || []), type];

    onFilterChange({
      ...currentFilter,
      type: newTypes
    });
  };

  const handleDifficultyChange = (difficulty: QuestDifficulty) => {
    const newDifficulties = currentFilter.difficulty?.includes(difficulty)
      ? currentFilter.difficulty.filter(d => d !== difficulty)
      : [...(currentFilter.difficulty || []), difficulty];

    onFilterChange({
      ...currentFilter,
      difficulty: newDifficulties
    });
  };

  const handleSearchChange = (search_query: string) => {
    onFilterChange({
      ...currentFilter,
      search_query
    });
  };

  const handleRepeatableChange = (is_repeatable?: boolean) => {
    onFilterChange({
      ...currentFilter,
      is_repeatable
    });
  };

  const clearFilters = () => {
    onFilterChange({});
  };

  const hasActiveFilters = 
    (currentFilter.type?.length ?? 0) > 0 ||
    (currentFilter.difficulty?.length ?? 0) > 0 ||
    (currentFilter.search_query?.length ?? 0) > 0 ||
    currentFilter.is_repeatable !== undefined;

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg">
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-700/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <span className="text-purple-400">🔍</span>
          <span className="text-white font-semibold">Filtros</span>
          {hasActiveFilters && (
            <span className="text-xs bg-purple-600 text-white px-2 py-1 rounded-full">
              Ativo
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                clearFilters();
              }}
              className="text-xs text-purple-400 hover:text-purple-300"
            >
              Limpar
            </button>
          )}
          <span className={`text-purple-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="p-4 border-t border-slate-700 space-y-6">
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-2">
              Buscar missão
            </label>
            <input
              type="text"
              placeholder="Título ou descrição..."
              value={currentFilter.search_query || ''}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>

          {/* Quest Types */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-3">
              Tipo de Missão
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {questTypes.map((type) => {
                const icons = {
                  main: '🎯',
                  side: '📋',
                  daily: '⏰',
                  weekly: '📅',
                  event: '🎉'
                };
                const labels = {
                  main: 'Principal',
                  side: 'Secundária',
                  daily: 'Diária',
                  weekly: 'Semanal',
                  event: 'Evento'
                };

                return (
                  <button
                    key={type}
                    onClick={() => handleTypeChange(type)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                      currentFilter.type?.includes(type)
                        ? 'bg-purple-600 border-purple-500 text-white'
                        : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'
                    }`}
                  >
                    <span>{icons[type]}</span>
                    <span className="text-sm">{labels[type]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulties */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-3">
              Dificuldade
            </label>
            <div className="grid grid-cols-2 gap-2">
              {difficulties.map((difficulty) => {
                const colors = {
                  easy: 'text-green-400 border-green-400',
                  medium: 'text-yellow-400 border-yellow-400',
                  hard: 'text-orange-400 border-orange-400',
                  extreme: 'text-red-400 border-red-400'
                };
                const labels = {
                  easy: 'Fácil',
                  medium: 'Média',
                  hard: 'Difícil',
                  extreme: 'Extrema'
                };

                return (
                  <button
                    key={difficulty}
                    onClick={() => handleDifficultyChange(difficulty)}
                    className={`px-3 py-2 rounded-lg border transition-colors ${
                      currentFilter.difficulty?.includes(difficulty)
                        ? 'bg-slate-600 text-white'
                        : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
                    } ${colors[difficulty]}`}
                  >
                    {labels[difficulty]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Repeatable */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-3">
              Repetibilidade
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => handleRepeatableChange(true)}
                className={`px-3 py-2 rounded-lg border transition-colors ${
                  currentFilter.is_repeatable === true
                    ? 'bg-purple-600 border-purple-500 text-white'
                    : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'
                }`}
              >
                Repetíveis
              </button>
              <button
                onClick={() => handleRepeatableChange(false)}
                className={`px-3 py-2 rounded-lg border transition-colors ${
                  currentFilter.is_repeatable === false
                    ? 'bg-purple-600 border-purple-500 text-white'
                    : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'
                }`}
              >
                Únicas
              </button>
              <button
                onClick={() => handleRepeatableChange(undefined)}
                className={`px-3 py-2 rounded-lg border transition-colors ${
                  currentFilter.is_repeatable === undefined
                    ? 'bg-purple-600 border-purple-500 text-white'
                    : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'
                }`}
              >
                Todas
              </button>
            </div>
          </div>

          {/* Level Range */}
          <div>
            <label className="block text-sm font-medium text-purple-300 mb-3">
              Nível Requerido
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                placeholder="Mín"
                min="1"
                max="100"
                value={currentFilter.level_min || ''}
                onChange={(e) => onFilterChange({
                  ...currentFilter,
                  level_min: e.target.value ? parseInt(e.target.value) : undefined
                })}
                className="w-20 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
              <span className="text-gray-400">até</span>
              <input
                type="number"
                placeholder="Máx"
                min="1"
                max="100"
                value={currentFilter.level_max || ''}
                onChange={(e) => onFilterChange({
                  ...currentFilter,
                  level_max: e.target.value ? parseInt(e.target.value) : undefined
                })}
                className="w-20 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}