import { useState, useEffect } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase';

const supabase = createSupabaseBrowserClient();

interface EnergySystem {
  currentEnergy: number;
  maxEnergy: number;
  percentage: number;
  isRegenerating: boolean;
  nextRegenTime: Date | null;
}

interface EnergyLog {
  id: string;
  tipo: 'natural' | 'item' | 'skill' | 'rest';
  quantidade: number;
  energia_anterior: number;
  energia_nova: number;
  timestamp: string;
}

export function useEnergySystem(ninjaId: string) {
  const [energy, setEnergy] = useState<EnergySystem>({
    currentEnergy: 0,
    maxEnergy: 110,
    percentage: 0,
    isRegenerating: false,
    nextRegenTime: null,
  });
  const [logs, setLogs] = useState<EnergyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Buscar informações de energia
  const fetchEnergyInfo = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/combat/energy', {
        headers: {
          'x-user-id': ninjaId,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch energy info');
      }

      const data = await response.json();
      
      if (data.success) {
        setEnergy({
          currentEnergy: data.data.currentEnergy,
          maxEnergy: data.data.maxEnergy,
          percentage: data.data.percentage,
          isRegenerating: data.data.percentage < 100,
          nextRegenTime: data.data.nextRegenTime ? new Date(data.data.nextRegenTime) : null,
        });
      }
    } catch (err) {
      console.error('Error fetching energy info:', err);
      setError('Failed to load energy information');
    } finally {
      setLoading(false);
    }
  };

  // Restaurar energia
  const restoreEnergy = async (type: 'natural' | 'item' | 'skill' | 'rest', amount?: number) => {
    try {
      const response = await fetch('/api/combat/energy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': ninjaId,
        },
        body: JSON.stringify({ type, amount }),
      });

      if (!response.ok) {
        throw new Error('Failed to restore energy');
      }

      const data = await response.json();
      
      if (data.success) {
        setEnergy(prev => ({
          ...prev,
          currentEnergy: data.data.newEnergy,
          percentage: Math.round((data.data.newEnergy / data.data.maxEnergy) * 100),
          isRegenerating: data.data.newEnergy < data.data.maxEnergy,
        }));
        
        // Recarregar logs após restauração
        fetchEnergyLogs();
        return data.data;
      }
    } catch (err) {
      console.error('Error restoring energy:', err);
      throw err;
    }
  };

  // Buscar logs de energia
  const fetchEnergyLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('energy_logs')
        .select('*')
        .eq('ninja_id', ninjaId)
        .order('timestamp', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error fetching energy logs:', error);
        return;
      }

      if (data) {
        setLogs(data as EnergyLog[]);
      }
    } catch (err) {
      console.error('Error fetching energy logs:', err);
    }
  };

  // Verificar se pode realizar ação (tem energia suficiente)
  const canPerformAction = (energyCost: number): boolean => {
    return energy.currentEnergy >= energyCost;
  };

  // Formatar tempo até próxima regeneração
  const formatTimeToNextRegen = (): string => {
    if (!energy.nextRegenTime) return '';
    
    const now = new Date();
    const timeDiff = energy.nextRegenTime.getTime() - now.getTime();
    
    if (timeDiff <= 0) return 'Ready';
    
    const minutes = Math.floor(timeDiff / (1000 * 60));
    const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);
    
    return `${minutes}m ${seconds}s`;
  };

  // Efeito para atualizar energia em tempo real
  useEffect(() => {
    fetchEnergyInfo();
    fetchEnergyLogs();

    // Atualizar a cada 30 segundos
    const interval = setInterval(() => {
      fetchEnergyInfo();
    }, 30000);

    return () => clearInterval(interval);
  }, [ninjaId]);

  // Efeito para contador regressivo da regeneração
  useEffect(() => {
    if (!energy.isRegenerating || !energy.nextRegenTime) return;

    const timer = setInterval(() => {
      const now = new Date();
      if (now >= energy.nextRegenTime!) {
        fetchEnergyInfo(); // Recarregar quando chegar a hora
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [energy.isRegenerating, energy.nextRegenTime]);

  return {
    energy,
    logs,
    loading,
    error,
    fetchEnergyInfo,
    restoreEnergy,
    canPerformAction,
    formatTimeToNextRegen,
  };
}