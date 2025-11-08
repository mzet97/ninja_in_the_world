'use client';

import { useState, useEffect } from 'react';
import { Sword, Target, Zap, Heart, Shield, Flame } from 'lucide-react';
import { toast } from 'sonner';

interface CombatSystemProps {
  ninjaId: string;
  targetId?: string;
  onCombatEnd?: (result: any) => void;
}

interface CombatStats {
  forca: number;
  agilidade: number;
  inteligencia: number;
  chakra: number;
  resistencia: number;
  vida: number;
  nivel: number;
}

export function CombatSystem({ ninjaId, targetId, onCombatEnd }: CombatSystemProps) {
  const [isAttacking, setIsAttacking] = useState(false);
  const [attackType, setAttackType] = useState<'physical' | 'ninjutsu' | 'genjutsu' | 'taijutsu'>('physical');
  const [power, setPower] = useState(10);
  const [combatLog, setCombatLog] = useState<any[]>([]);
  const [ninjaStats, setNinjaStats] = useState<CombatStats | null>(null);
  const [targetStats, setTargetStats] = useState<CombatStats | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [lastAttackResult, setLastAttackResult] = useState<any>(null);

  const attackTypes = [
    { id: 'physical', name: 'Physical', icon: Sword, color: 'bg-gray-600 hover:bg-gray-700', description: 'Baseado em Força e Agilidade' },
    { id: 'taijutsu', name: 'Taijutsu', icon: Flame, color: 'bg-orange-600 hover:bg-orange-700', description: 'Baseado em Força e Agilidade' },
    { id: 'ninjutsu', name: 'Ninjutsu', icon: Zap, color: 'bg-blue-600 hover:bg-blue-700', description: 'Baseado em Chakra e Inteligência' },
    { id: 'genjutsu', name: 'Genjutsu', icon: Shield, color: 'bg-purple-600 hover:bg-purple-700', description: 'Baseado em Inteligência' },
  ];

  const fetchNinjaStats = async () => {
    try {
      const response = await fetch('/api/ninja/stats', {
        headers: {
          'x-user-id': ninjaId,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setNinjaStats(data.data);
        }
      }
    } catch (error) {
      console.error('Erro ao buscar stats do ninja:', error);
    }
  };

  const fetchTargetStats = async () => {
    if (!targetId) return;
    
    try {
      // Buscar stats do alvo (precisa de endpoint ou permissão especial)
      const response = await fetch(`/api/ninja/stats/${targetId}`);
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setTargetStats(data.data);
        }
      }
    } catch (error) {
      console.error('Erro ao buscar stats do alvo:', error);
    }
  };

  const performAttack = async () => {
    if (!targetId) {
      alert('Selecione um alvo primeiro!');
      return;
    }

    if (power > (ninjaStats?.vida || 0)) {
      alert('Energia insuficiente para este ataque!');
      return;
    }

    setIsAttacking(true);
    
    try {
      const response = await fetch('/api/combat/attack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': ninjaId,
        },
        body: JSON.stringify({
          targetId,
          attackType,
          power,
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        setLastAttackResult(result.data);
        setCombatLog(prev => [result.data, ...prev.slice(0, 4)]);
        setShowResults(true);
        
        // Recarregar stats após o ataque
        fetchNinjaStats();
        if (targetId) fetchTargetStats();
        
        // Notificar fim do combate se o alvo foi derrotado
        if (result.data.damage >= (targetStats?.vida || 0)) {
          onCombatEnd?.({ victory: true, result: result.data });
          toast.success('Inimigo derrotado! Missões de combate atualizadas.');
        } else {
          toast.success('Ataque realizado com sucesso!');
        }
      } else {
        alert(result.error?.detail || 'Erro ao realizar ataque');
      }
    } catch (error) {
      console.error('Erro ao realizar ataque:', error);
      alert('Erro ao realizar ataque');
    } finally {
      setIsAttacking(false);
    }
  };

  const getAttackEffectiveness = (type: string) => {
    if (!ninjaStats) return 'Unknown';
    
    switch (type) {
      case 'physical':
      case 'taijutsu':
        return `Power: ${Math.round((ninjaStats.forca + ninjaStats.agilidade) / 10)}`;
      case 'ninjutsu':
        return `Power: ${Math.round((ninjaStats.chakra + ninjaStats.inteligencia) / 10)}`;
      case 'genjutsu':
        return `Power: ${Math.round(ninjaStats.inteligencia * 0.15)}`;
      default:
        return 'Unknown';
    }
  };

  useEffect(() => {
    fetchNinjaStats();
    if (targetId) fetchTargetStats();
  }, [ninjaId, targetId]);

  if (!ninjaStats) {
    return (
      <div className="bg-gray-800 rounded-lg p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-600 rounded mb-4"></div>
          <div className="h-32 bg-gray-600 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-6 space-y-6">
      {/* Cabeçalho */}
      <div className="text-center">
        <h3 className="text-xl font-bold text-white mb-2">Combat System</h3>
        <div className="flex items-center justify-center space-x-4 text-sm text-gray-300">
          <div className="flex items-center space-x-1">
            <Heart className="w-4 h-4 text-red-400" />
            <span>Energy: {ninjaStats.vida}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Target className="w-4 h-4 text-blue-400" />
            <span>Level: {ninjaStats.nivel}</span>
          </div>
        </div>
      </div>

      {/* Seletor de Tipo de Ataque */}
      <div>
        <h4 className="text-white font-medium mb-3">Attack Type</h4>
        <div className="grid grid-cols-2 gap-2">
          {attackTypes.map((type) => {
            const Icon = type.icon;
            return (
              <button
                key={type.id}
                onClick={() => setAttackType(type.id as any)}
                className={`p-3 rounded-lg border-2 transition-all ${
                  attackType === type.id
                    ? 'border-yellow-400 bg-gray-700'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  <Icon className="w-4 h-4 text-white" />
                  <span className="text-white text-sm font-medium">{type.name}</span>
                </div>
                <p className="text-xs text-gray-400">{getAttackEffectiveness(type.id)}</p>
                <p className="text-xs text-gray-500">{type.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controle de Poder */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-white font-medium">Power</label>
          <span className="text-gray-300 text-sm">Cost: {Math.round(power * 0.8)} energy</span>
        </div>
        <input
          type="range"
          min="1"
          max={ninjaStats.vida}
          value={power}
          onChange={(e) => setPower(parseInt(e.target.value))}
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
        />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>1</span>
          <span className="font-medium">{power}</span>
          <span>{ninjaStats.vida}</span>
        </div>
      </div>

      {/* Botão de Ataque */}
      <button
        onClick={performAttack}
        disabled={isAttacking || !targetId || power > ninjaStats.vida}
        className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
      >
        {isAttacking ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            <span>Attacking...</span>
          </>
        ) : (
          <>
            <Sword className="w-4 h-4" />
            <span>Attack</span>
          </>
        )}
      </button>

      {/* Resultados do Último Ataque */}
      {showResults && lastAttackResult && (
        <div className="bg-gray-700 rounded-lg p-4">
          <h5 className="text-white font-medium mb-2">Last Attack Result</h5>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-300">Damage:</span>
              <span className="text-red-400 font-medium">{lastAttackResult.damage}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Type:</span>
              <span className="text-blue-400 capitalize">{lastAttackResult.attackType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Time:</span>
              <span className="text-gray-400">
                {new Date(lastAttackResult.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Log de Combate */}
      {combatLog.length > 0 && (
        <div className="bg-gray-700 rounded-lg p-4">
          <h5 className="text-white font-medium mb-2">Combat Log</h5>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {combatLog.map((log, index) => (
              <div key={index} className="text-xs text-gray-300 border-b border-gray-600 pb-1">
                <div className="flex justify-between">
                  <span>Damage: {log.damage}</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="text-gray-400 capitalize">{log.attackType}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}