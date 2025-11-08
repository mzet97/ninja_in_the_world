'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase';
import { 
  formatAttributeValue, 
  calculateTrainingProgress, 
  calculateMaxTrainingPoints,
  NinjaAttribute 
} from '@/lib/ninja-stats';
import { Dumbbell, TrendingUp, Shield, Brain, Zap, Heart } from 'lucide-react';

interface NinjaStats {
  id: string;
  ninja_id: string;
  forca: number;
  agilidade: number;
  inteligencia: number;
  chakra: number;
  resistencia: number;
  vida: number;
  nivel: number;
  pontos_treinamento: number;
  created_at: string;
  updated_at: string;
}

interface TrainingResult {
  success: boolean;
  message: string;
  stats?: NinjaStats;
}

const attributeIcons: Record<NinjaAttribute, React.ComponentType<any>> = {
  forca: Dumbbell,
  agilidade: TrendingUp,
  inteligencia: Brain,
  chakra: Zap,
  resistencia: Shield,
  vida: Heart
};

const attributeLabels: Record<NinjaAttribute, string> = {
  forca: 'Força',
  agilidade: 'Agilidade',
  inteligencia: 'Inteligência',
  chakra: 'Chakra',
  resistencia: 'Resistência',
  vida: 'Vida'
};

export default function NinjaStatsPage() {
  const router = useRouter();
  const [stats, setStats] = useState<NinjaStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [trainingLoading, setTrainingLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [trainingPoints, setTrainingPoints] = useState<Record<NinjaAttribute, number>>({
    forca: 0,
    agilidade: 0,
    inteligencia: 0,
    chakra: 0,
    resistencia: 0,
    vida: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/ninja/stats');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao carregar estatísticas');
      }

      setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar estatísticas');
    } finally {
      setLoading(false);
    }
  };

  const handleTraining = async (attribute: NinjaAttribute, points: number) => {
    if (!stats || points <= 0) return;

    try {
      setTrainingLoading(prev => ({ ...prev, [attribute]: true }));
      setError(null);

      const response = await fetch('/api/ninja/stats/training', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          atributo: attribute,
          pontos: points
        }),
      });

      const data: TrainingResult = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Erro ao aplicar treinamento');
      }

      if (data.stats) {
        setStats(data.stats);
      }

      // Reset training points for this attribute
      setTrainingPoints(prev => ({ ...prev, [attribute]: 0 }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao aplicar treinamento');
    } finally {
      setTrainingLoading(prev => ({ ...prev, [attribute]: false }));
    }
  };

  const handleTrainingPointsChange = (attribute: NinjaAttribute, value: number) => {
    setTrainingPoints(prev => ({ ...prev, [attribute]: Math.max(0, value) }));
  };

  const getMaxTrainingPointsForLevel = (level: number): number => {
    return calculateMaxTrainingPoints(level);
  };

  const getTrainingProgress = (): number => {
    if (!stats) return 0;
    return calculateTrainingProgress(stats.pontos_treinamento, stats.nivel);
  };

  const getRemainingTrainingPoints = (): number => {
    if (!stats) return 0;
    const maxPoints = getMaxTrainingPointsForLevel(stats.nivel);
    return Math.max(0, maxPoints - stats.pontos_treinamento);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-white">Carregando estatísticas...</p>
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="bg-red-900/50 border border-red-500 rounded-lg p-6 max-w-md">
          <h2 className="text-red-400 font-bold text-lg mb-2">Erro</h2>
          <p className="text-red-300 mb-4">{error}</p>
          <button
            onClick={fetchStats}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition-colors"
          >
            Tentar Novamente
          </button>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="bg-yellow-900/50 border border-yellow-500 rounded-lg p-6 max-w-md">
          <h2 className="text-yellow-400 font-bold text-lg mb-2">Nenhum Personagem</h2>
          <p className="text-yellow-300 mb-4">Você precisa criar um personagem primeiro.</p>
          <button
            onClick={() => router.push('/create-character')}
            className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded transition-colors"
          >
            Criar Personagem
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Estatísticas do Ninja</h1>
          <p className="text-purple-300">Nível {stats.nivel} • Pontos de Treinamento: {formatAttributeValue(stats.pontos_treinamento)}</p>
          
          {/* Training Progress Bar */}
          <div className="mt-4 max-w-md mx-auto">
            <div className="bg-slate-800 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-purple-500 to-pink-500 h-full transition-all duration-300"
                style={{ width: `${getTrainingProgress()}%` }}
              ></div>
            </div>
            <p className="text-sm text-purple-300 mt-1">
              Progresso de Treinamento: {getTrainingProgress()}%
            </p>
            <p className="text-xs text-purple-400">
              Pontos restantes: {formatAttributeValue(getRemainingTrainingPoints())}
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 rounded-lg p-4 mb-6">
            <p className="text-red-300">{error}</p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.entries(attributeLabels).map(([attribute, label]) => {
            const attr = attribute as NinjaAttribute;
            const Icon = attributeIcons[attr];
            const currentValue = stats[attr];
            const baseValue = 100 + (stats.nivel * 10);
            const trainingValue = currentValue - baseValue;

            return (
              <div key={attribute} className="bg-slate-800/50 border border-purple-500/30 rounded-lg p-6">
                <div className="flex items-center mb-4">
                  <Icon className="w-8 h-8 text-purple-400 mr-3" />
                  <div>
                    <h3 className="text-xl font-bold text-white">{label}</h3>
                    <p className="text-2xl font-bold text-purple-400">
                      {formatAttributeValue(currentValue)}
                    </p>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="flex justify-between text-sm text-gray-400 mb-1">
                    <span>Base</span>
                    <span>{formatAttributeValue(baseValue)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-green-400 mb-1">
                    <span>Treinamento</span>
                    <span>+{formatAttributeValue(trainingValue)}</span>
                  </div>
                  <div className="border-t border-gray-600 pt-1">
                    <div className="flex justify-between text-sm text-purple-300">
                      <span>Total</span>
                      <span>{formatAttributeValue(currentValue)}</span>
                    </div>
                  </div>
                </div>

                {/* Training Section */}
                <div className="border-t border-gray-600 pt-4">
                  <h4 className="text-sm font-semibold text-white mb-2">Treinamento</h4>
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="number"
                      min="0"
                      max={getRemainingTrainingPoints()}
                      value={trainingPoints[attr]}
                      onChange={(e) => handleTrainingPointsChange(attr, parseInt(e.target.value) || 0)}
                      className="bg-slate-700 border border-gray-600 text-white px-3 py-1 rounded text-sm w-20"
                      placeholder="Pontos"
                    />
                    <button
                      onClick={() => handleTraining(attr, trainingPoints[attr])}
                      disabled={trainingPoints[attr] <= 0 || trainingLoading[attr]}
                      className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      {trainingLoading[attr] ? '...' : 'Treinar'}
                    </button>
                  </div>
                  <p className="text-xs text-gray-400">
                    Mín: 1 • Máx: {getRemainingTrainingPoints()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Training Info */}
        <div className="mt-8 bg-slate-800/30 border border-purple-500/20 rounded-lg p-6">
          <h3 className="text-lg font-bold text-white mb-4">Informações de Treinamento</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-300">
                <span className="font-semibold text-purple-300">Valor Base:</span> 100 + (nível × 10)
              </p>
              <p className="text-gray-300">
                <span className="font-semibold text-purple-300">Limite por Nível:</span> 100 pontos
              </p>
            </div>
            <div>
              <p className="text-gray-300">
                <span className="font-semibold text-purple-300">Nível Máximo:</span> 100
              </p>
              <p className="text-gray-300">
                <span className="font-semibold text-purple-300">Fórmula:</span> (base + treinamento)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}