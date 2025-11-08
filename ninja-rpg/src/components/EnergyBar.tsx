'use client';

import { useState, useEffect } from 'react';
import { useEnergySystem } from '@/hooks/useEnergySystem';
import { Zap, Battery, Clock, Activity } from 'lucide-react';

interface EnergyBarProps {
  ninjaId: string;
  showControls?: boolean;
  compact?: boolean;
}

export function EnergyBar({ ninjaId, showControls = false, compact = false }: EnergyBarProps) {
  const { energy, loading, error, restoreEnergy, formatTimeToNextRegen } = useEnergySystem(ninjaId);
  const [isRestoring, setIsRestoring] = useState(false);

  const handleRestore = async (type: 'natural' | 'item' | 'skill' | 'rest') => {
    try {
      setIsRestoring(true);
      await restoreEnergy(type);
    } catch (err) {
      console.error('Failed to restore energy:', err);
    } finally {
      setIsRestoring(false);
    }
  };

  const getEnergyColor = () => {
    if (energy.percentage >= 70) return 'bg-green-500';
    if (energy.percentage >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getEnergyTextColor = () => {
    if (energy.percentage >= 70) return 'text-green-600';
    if (energy.percentage >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className={`bg-gray-800 rounded-lg p-4 ${compact ? 'p-2' : ''}`}>
        <div className="animate-pulse">
          <div className="h-4 bg-gray-600 rounded mb-2"></div>
          <div className="h-3 bg-gray-600 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900 border border-red-700 rounded-lg p-4">
        <p className="text-red-300 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className={`bg-gray-800 rounded-lg p-4 ${compact ? 'p-2' : ''}`}>
      {/* Barra de Energia */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-yellow-400" />
            <span className={`text-sm font-medium ${compact ? 'text-xs' : ''}`}>
              Energy
            </span>
          </div>
          <span className={`text-sm font-bold ${getEnergyTextColor()} ${compact ? 'text-xs' : ''}`}>
            {energy.currentEnergy}/{energy.maxEnergy}
          </span>
        </div>
        
        <div className="w-full bg-gray-700 rounded-full h-3">
          <div 
            className={`h-3 rounded-full transition-all duration-300 ${getEnergyColor()}`}
            style={{ width: `${energy.percentage}%` }}
          ></div>
        </div>
        
        {energy.isRegenerating && (
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center space-x-1">
              <Activity className="w-3 h-3 text-blue-400 animate-pulse" />
              <span className="text-xs text-blue-400">Regenerating</span>
            </div>
            {energy.nextRegenTime && (
              <div className="flex items-center space-x-1">
                <Clock className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-400">
                  {formatTimeToNextRegen()}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controles de Restauração */}
      {showControls && !compact && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleRestore('rest')}
              disabled={isRestoring || energy.percentage >= 100}
              className="flex items-center justify-center space-x-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-3 py-2 rounded text-xs transition-colors"
            >
              <Battery className="w-3 h-3" />
              <span>Rest</span>
            </button>
            
            <button
              onClick={() => handleRestore('item')}
              disabled={isRestoring || energy.percentage >= 100}
              className="flex items-center justify-center space-x-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-3 py-2 rounded text-xs transition-colors"
            >
              <Zap className="w-3 h-3" />
              <span>Item</span>
            </button>
          </div>
          
          {isRestoring && (
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-400"></div>
              <span className="text-xs text-gray-400 ml-2">Restoring...</span>
            </div>
          )}
        </div>
      )}

      {/* Versão compacta */}
      {compact && (
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-gray-400">
            {energy.percentage}%
          </span>
          {energy.isRegenerating && energy.nextRegenTime && (
            <span className="text-xs text-blue-400">
              {formatTimeToNextRegen()}
            </span>
          )}
        </div>
      )}
    </div>
  );
}