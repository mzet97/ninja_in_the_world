"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { Dumbbell, Target, Zap, TrendingUp, BookOpen, Clock, Award, Plus } from "lucide-react";

interface Training {
  id: string;
  nome: string;
  tipo: string;
  descricao: string;
  duracao_minutos: number;
  custo_ryo: number;
  recompensa_exp: number;
  recompensa_atributos: {
    forca?: number;
    agilidade?: number;
    inteligencia?: number;
    chakra?: number;
    resistencia?: number;
  };
  nivel_minimo: number;
  intensidade: string;
  categoria: string;
}

interface TrainingSession {
  id: string;
  personagem_id: string;
  treinamento_id: string;
  data_inicio: string;
  data_fim: string;
  status: string;
  progresso: number;
  treinamentos: Training;
}

interface CharacterStats {
  forca: number;
  agilidade: number;
  inteligencia: number;
  chakra: number;
  resistencia: number;
}

export default function TrainingPage() {
  const router = useRouter();
  const [availableTrainings, setAvailableTrainings] = useState<Training[]>([]);
  const [activeSession, setActiveSession] = useState<TrainingSession | null>(null);
  const [characterLevel, setCharacterLevel] = useState(1);
  const [characterStats, setCharacterStats] = useState<CharacterStats>({
    forca: 0,
    agilidade: 0,
    inteligencia: 0,
    chakra: 0,
    resistencia: 0
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'available' | 'active' | 'stats'>('available');
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadTrainingData = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        
        if (!userId) {
          router.replace("/auth/login?next=/training");
          return;
        }

        // Carregar personagem do usuário
        const { data: charData, error: charError } = await supabase
          .from('characters')
          .select('*')
          .eq('user_id', userId)
          .single();

        if (charError || !charData) {
          router.replace("/create-character");
          return;
        }

        setCharacterLevel(charData.level);
        setCharacterStats({
          forca: charData.forca || 0,
          agilidade: charData.agilidade || 0,
          inteligencia: charData.inteligencia || 0,
          chakra: charData.chakra || 0,
          resistencia: charData.resistencia || 0
        });

        // Carregar treinamentos disponíveis
        const { data: trainingsData } = await supabase
          .from('trainings')
          .select('*')
          .lte('nivel_minimo', charData.level)
          .order('nivel_minimo', { ascending: true });

        setAvailableTrainings(trainingsData || []);

        // Carregar sessão de treinamento ativa
        const { data: activeTrainingData } = await supabase
          .from('training_sessions')
          .select(`
            *,
            treinamentos (*)
          `)
          .eq('personagem_id', charData.id)
          .eq('status', 'ativo')
          .single();

        setActiveSession(activeTrainingData);
      } catch (error) {
        console.error("Erro ao carregar dados de treinamento:", error);
      } finally {
        setLoading(false);
      }
    };

    loadTrainingData();
  }, [router]);

  // Timer para sessão ativa
  useEffect(() => {
    if (activeSession && activeSession.status === 'ativo') {
      const timer = setInterval(() => {
        const now = new Date();
        const endTime = new Date(activeSession.data_fim);
        const diff = endTime.getTime() - now.getTime();

        if (diff <= 0) {
          setTimeRemaining("Concluído!");
          clearInterval(timer);
          // Recarregar dados
          window.location.reload();
        } else {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
        }
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [activeSession]);

  const getTrainingTypeIcon = (tipo: string) => {
    switch (tipo.toLowerCase()) {
      case 'forca': return <Dumbbell className="w-5 h-5 text-red-400" />;
      case 'agilidade': return <Zap className="w-5 h-5 text-yellow-400" />;
      case 'inteligencia': return <BookOpen className="w-5 h-5 text-blue-400" />;
      case 'chakra': return <Target className="w-5 h-5 text-purple-400" />;
      case 'resistencia': return <TrendingUp className="w-5 h-5 text-green-400" />;
      default: return <Dumbbell className="w-5 h-5 text-purple-400" />;
    }
  };

  const getIntensityColor = (intensidade: string) => {
    switch (intensidade.toLowerCase()) {
      case 'baixa': return 'text-green-400 bg-green-900/30 border-green-700';
      case 'media': return 'text-yellow-400 bg-yellow-900/30 border-yellow-700';
      case 'alta': return 'text-red-400 bg-red-900/30 border-red-700';
      case 'extrema': return 'text-purple-400 bg-purple-900/30 border-purple-700';
      default: return 'text-purple-400 bg-purple-900/30 border-purple-700';
    }
  };

  const startTraining = async (training: Training) => {
    const supabase = createSupabaseBrowserClient();
    
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;
      
      if (!userId) return;

      const { data: charData } = await supabase
        .from('characters')
        .select('id, ryo')
        .eq('user_id', userId)
        .single();

      if (!charData) return;

      // Verificar se já tem sessão ativa
      if (activeSession) {
        alert('Você já tem um treinamento em andamento!');
        return;
      }

      // Verificar ryo suficiente
      if (charData.ryo < training.custo_ryo) {
        alert('Ryo insuficiente para este treinamento!');
        return;
      }

      const startTime = new Date();
      const endTime = new Date(startTime.getTime() + training.duracao_minutos * 60000);

      const { error } = await supabase
        .from('training_sessions')
        .insert({
          personagem_id: charData.id,
          treinamento_id: training.id,
          data_inicio: startTime.toISOString(),
          data_fim: endTime.toISOString(),
          status: 'ativo',
          progresso: 0
        });

      if (error) {
        console.error('Erro ao iniciar treinamento:', error);
        alert('Erro ao iniciar treinamento!');
      } else {
        // Atualizar ryo do personagem
        await supabase
          .from('characters')
          .update({ ryo: charData.ryo - training.custo_ryo })
          .eq('id', charData.id);

        // Recarregar página
        window.location.reload();
      }
    } catch (error) {
      console.error('Erro ao iniciar treinamento:', error);
      alert('Erro ao iniciar treinamento!');
    }
  };

  const cancelTraining = async () => {
    if (!activeSession) return;

    const supabase = createSupabaseBrowserClient();
    
    try {
      const { error } = await supabase
        .from('training_sessions')
        .update({ status: 'cancelado' })
        .eq('id', activeSession.id);

      if (error) {
        console.error('Erro ao cancelar treinamento:', error);
        alert('Erro ao cancelar treinamento!');
      } else {
        window.location.reload();
      }
    } catch (error) {
      console.error('Erro ao cancelar treinamento:', error);
      alert('Erro ao cancelar treinamento!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-purple-200 text-xl">Carregando treinamentos...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-white">Centro de Treinamento</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-purple-700 text-white rounded-lg hover:bg-purple-800 transition-colors"
          >
            Voltar ao Menu
          </button>
        </div>

        {/* Abas de Navegação */}
        <div className="flex space-x-1 mb-6 bg-slate-800/50 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('available')}
            className={`flex-1 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'available' 
                ? 'bg-green-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <Dumbbell className="w-4 h-4 inline mr-2" />
            Disponíveis
          </button>
          <button
            onClick={() => setActiveTab('active')}
            className={`flex-1 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'active' 
                ? 'bg-blue-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <Clock className="w-4 h-4 inline mr-2" />
            Ativo
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`flex-1 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'stats' 
                ? 'bg-yellow-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <TrendingUp className="w-4 h-4 inline mr-2" />
            Estatísticas
          </button>
        </div>

        {/* Conteúdo Principal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lista de Treinamentos */}
          <div className="lg:col-span-2">
            {activeTab === 'available' && (
              <div className="space-y-4">
                {availableTrainings.map((training) => (
                  <div key={training.id} className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center">
                        {getTrainingTypeIcon(training.tipo)}
                        <div className="ml-3">
                          <h3 className="text-xl font-bold text-white">{training.nome}</h3>
                          <p className="text-purple-300 text-sm">{training.categoria}</p>
                        </div>
                      </div>
                      <div className={`px-3 py-1 rounded-full border ${getIntensityColor(training.intensidade)}`}>
                        <span className="font-medium text-sm">{training.intensidade}</span>
                      </div>
                    </div>

                    <p className="text-purple-300 mb-4">{training.descricao}</p>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-purple-300 text-sm">Duração</p>
                        <p className="text-white font-semibold">{training.duracao_minutos} min</p>
                      </div>
                      <div>
                        <p className="text-purple-300 text-sm">Custo</p>
                        <p className="text-white font-semibold">{training.custo_ryo.toLocaleString()} Ryo</p>
                      </div>
                      <div>
                        <p className="text-purple-300 text-sm">EXP</p>
                        <p className="text-white font-semibold">{training.recompensa_exp.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-purple-300 text-sm">Nível Mín.</p>
                        <p className="text-white font-semibold">{training.nivel_minimo}</p>
                      </div>
                    </div>

                    {/* Bônus de Atributos */}
                    {Object.keys(training.recompensa_atributos).length > 0 && (
                      <div className="mb-4">
                        <p className="text-purple-300 text-sm mb-2">Bônus de Atributos:</p>
                        <div className="flex flex-wrap gap-2">
                          {training.recompensa_atributos.forca && (
                            <span className="px-2 py-1 bg-red-900/30 text-red-400 rounded text-xs">+{training.recompensa_atributos.forca} Força</span>
                          )}
                          {training.recompensa_atributos.agilidade && (
                            <span className="px-2 py-1 bg-yellow-900/30 text-yellow-400 rounded text-xs">+{training.recompensa_atributos.agilidade} Agilidade</span>
                          )}
                          {training.recompensa_atributos.inteligencia && (
                            <span className="px-2 py-1 bg-blue-900/30 text-blue-400 rounded text-xs">+{training.recompensa_atributos.inteligencia} Inteligência</span>
                          )}
                          {training.recompensa_atributos.chakra && (
                            <span className="px-2 py-1 bg-purple-900/30 text-purple-400 rounded text-xs">+{training.recompensa_atributos.chakra} Chakra</span>
                          )}
                          {training.recompensa_atributos.resistencia && (
                            <span className="px-2 py-1 bg-green-900/30 text-green-400 rounded text-xs">+{training.recompensa_atributos.resistencia} Resistência</span>
                          )}
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => startTraining(training)}
                      className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Iniciar Treinamento
                    </button>
                  </div>
                ))}

                {availableTrainings.length === 0 && (
                  <div className="text-center py-12">
                    <Dumbbell className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                    <p className="text-purple-300">Nenhum treinamento disponível para seu nível.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'active' && (
              <div className="space-y-4">
                {activeSession ? (
                  <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-2xl font-bold text-white">Treinamento em Andamento</h2>
                      <Clock className="w-6 h-6 text-blue-400" />
                    </div>

                    <div className="mb-6">
                      <h3 className="text-xl font-semibold text-white mb-2">{activeSession.treinamentos.nome}</h3>
                      <p className="text-purple-300 mb-4">{activeSession.treinamentos.descricao}</p>
                      
                      <div className="bg-slate-700/50 rounded-lg p-4 mb-4">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-purple-300">Tempo Restante:</span>
                          <span className="text-blue-400 font-bold text-lg">{timeRemaining}</span>
                        </div>
                        
                        <div className="w-full bg-slate-600 rounded-full h-2 mb-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                            style={{ width: `${activeSession.progresso}%` }}
                          />
                        </div>
                        
                        <p className="text-purple-300 text-sm text-center">{activeSession.progresso}% completo</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="text-center">
                          <p className="text-purple-300 text-sm">Duração Total</p>
                          <p className="text-white font-semibold">{activeSession.treinamentos.duracao_minutos} min</p>
                        </div>
                        <div className="text-center">
                          <p className="text-purple-300 text-sm">EXP ao Finalizar</p>
                          <p className="text-green-400 font-semibold">{activeSession.treinamentos.recompensa_exp.toLocaleString()}</p>
                        </div>
                      </div>

                      <div className="flex space-x-4">
                        <button
                          onClick={cancelTraining}
                          className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                        >
                          Cancelar Treinamento
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Clock className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                    <p className="text-purple-300">Nenhum treinamento em andamento.</p>
                    <button
                      onClick={() => setActiveTab('available')}
                      className="mt-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      Ver Treinamentos Disponíveis
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'stats' && (
              <div className="space-y-4">
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                  <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                    <TrendingUp className="w-6 h-6 mr-2 text-yellow-400" />
                    Suas Estatísticas de Treinamento
                  </h2>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-slate-700/50 rounded-lg p-4 text-center">
                      <p className="text-purple-300 text-sm">Nível Atual</p>
                      <p className="text-white font-bold text-2xl">{characterLevel}</p>
                    </div>
                    <div className="bg-slate-700/50 rounded-lg p-4 text-center">
                      <p className="text-purple-300 text-sm">Treinamentos Completos</p>
                      <p className="text-white font-bold text-2xl">0</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-white">Atributos Atuais</h3>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <Dumbbell className="w-4 h-4 text-red-400 mr-2" />
                          <span className="text-purple-300">Força</span>
                        </div>
                        <span className="text-white font-bold">{characterStats.forca}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <Zap className="w-4 h-4 text-yellow-400 mr-2" />
                          <span className="text-purple-300">Agilidade</span>
                        </div>
                        <span className="text-white font-bold">{characterStats.agilidade}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <BookOpen className="w-4 h-4 text-blue-400 mr-2" />
                          <span className="text-purple-300">Inteligência</span>
                        </div>
                        <span className="text-white font-bold">{characterStats.inteligencia}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <Target className="w-4 h-4 text-purple-400 mr-2" />
                          <span className="text-purple-300">Chakra</span>
                        </div>
                        <span className="text-white font-bold">{characterStats.chakra}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center">
                          <TrendingUp className="w-4 h-4 text-green-400 mr-2" />
                          <span className="text-purple-300">Resistência</span>
                        </div>
                        <span className="text-white font-bold">{characterStats.resistencia}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Dicas de Treinamento</h3>
                  
                  <div className="space-y-2 text-sm text-purple-300">
                    <p>• Treinos de intensidade alta dão mais bônus mas custam mais</p>
                    <p>• Foque em atributos que complementam seu estilo de jogo</p>
                    <p>• Treinos mais longos são mais eficientes em termos de tempo</p>
                    <p>• Alterne entre diferentes tipos de treinamento para crescimento equilibrado</p>
                    <p>• Novos treinamentos desbloqueiam conforme você sobe de nível</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Painel de Informações */}
          <div className="space-y-6">
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Seu Progresso</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-purple-300">Nível:</span>
                  <span className="text-blue-400 font-bold">{characterLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-300">Treinos Ativos:</span>
                  <span className="text-green-400 font-bold">{activeSession ? 1 : 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-300">Treinos Completos:</span>
                  <span className="text-yellow-400 font-bold">0</span>
                </div>
              </div>
            </div>

            {activeSession && (
              <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h3 className="text-xl font-bold text-white mb-4">Treino Atual</h3>
                
                <div className="space-y-3">
                  <div>
                    <p className="text-purple-300 text-sm">Tipo</p>
                    <p className="text-white font-semibold">{activeSession.treinamentos.nome}</p>
                  </div>
                  <div>
                    <p className="text-purple-300 text-sm">Tempo Restante</p>
                    <p className="text-blue-400 font-bold">{timeRemaining}</p>
                  </div>
                  <div>
                    <p className="text-purple-300 text-sm">Progresso</p>
                    <div className="w-full bg-slate-600 rounded-full h-2 mt-1">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                        style={{ width: `${activeSession.progresso}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Próximos Desbloqueios</h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-2 bg-slate-700/50 rounded">
                  <div>
                    <p className="text-white text-sm font-medium">Treino Avançado</p>
                    <p className="text-purple-300 text-xs">Nível 15</p>
                  </div>
                  <Award className="w-4 h-4 text-purple-400" />
                </div>
                <div className="flex items-center justify-between p-2 bg-slate-700/50 rounded">
                  <div>
                    <p className="text-white text-sm font-medium">Treino Mestre</p>
                    <p className="text-purple-300 text-xs">Nível 25</p>
                  </div>
                  <Award className="w-4 h-4 text-purple-400" />
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Tipos de Treino</h3>
              
              <div className="space-y-2 text-sm">
                <div className="flex items-center">
                  <Dumbbell className="w-4 h-4 text-red-400 mr-2" />
                  <span className="text-red-400">Força</span>
                </div>
                <div className="flex items-center">
                  <Zap className="w-4 h-4 text-yellow-400 mr-2" />
                  <span className="text-yellow-400">Agilidade</span>
                </div>
                <div className="flex items-center">
                  <BookOpen className="w-4 h-4 text-blue-400 mr-2" />
                  <span className="text-blue-400">Inteligência</span>
                </div>
                <div className="flex items-center">
                  <Target className="w-4 h-4 text-purple-400 mr-2" />
                  <span className="text-purple-400">Chakra</span>
                </div>
                <div className="flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-400 mr-2" />
                  <span className="text-green-400">Resistência</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}