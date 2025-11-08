"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { Map, Compass, Package, Mountain, TreePine, Eye, Footprints, Star } from "lucide-react";

interface Location {
  id: string;
  nome: string;
  tipo: string;
  dificuldade: number;
  descoberto: boolean;
  nivel_requerido: number;
  recompensa_exp: number;
  recompensa_ryo: number;
  descricao: string;
}

interface Discovery {
  id: string;
  localizacao_id: string;
  tipo_descoberta: string;
  raridade: string;
  descricao: string;
  created_at: string;
}

interface ExplorationProgress {
  localizacao_id: string;
  progresso: number;
  max_progresso: number;
  em_andamento: boolean;
}

export default function ExplorationPage() {
  const router = useRouter();
  const [locations, setLocations] = useState<Location[]>([]);
  const [discoveries, setDiscoveries] = useState<Discovery[]>([]);
  const [explorationProgress, setExplorationProgress] = useState<ExplorationProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'locations' | 'discoveries' | 'progress'>('locations');
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [isExploring, setIsExploring] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadExplorationData = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        
        if (!userId) {
          router.replace("/auth/login?next=/exploration");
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

        // Carregar localizações e descobertas
        const [locationsResponse, discoveriesResponse] = await Promise.all([
          supabase.from('locations').select('*').order('dificuldade', { ascending: true }),
          supabase.from('discoveries').select(`
            *,
            locations (*)
          `).eq('personagem_id', charData.id).order('created_at', { ascending: false })
        ]);

        if (locationsResponse.data) {
          setLocations(locationsResponse.data);
        }

        if (discoveriesResponse.data) {
          setDiscoveries(discoveriesResponse.data);
        }
      } catch (error) {
        console.error("Erro ao carregar dados de exploração:", error);
      } finally {
        setLoading(false);
      }
    };

    loadExplorationData();
  }, [router]);

  const getLocationIcon = (tipo: string) => {
    switch (tipo.toLowerCase()) {
      case 'floresta': return <TreePine className="w-5 h-5 text-green-400" />;
      case 'montanha': return <Mountain className="w-5 h-5 text-gray-400" />;
      case 'cidade': return <Map className="w-5 h-5 text-blue-400" />;
      case 'templo': return <Star className="w-5 h-5 text-yellow-400" />;
      case 'caverna': return <Eye className="w-5 h-5 text-purple-400" />;
      default: return <Compass className="w-5 h-5 text-purple-400" />;
    }
  };

  const getLocationColor = (tipo: string) => {
    switch (tipo.toLowerCase()) {
      case 'floresta': return 'border-green-700 bg-green-900/30';
      case 'montanha': return 'border-gray-700 bg-gray-900/30';
      case 'cidade': return 'border-blue-700 bg-blue-900/30';
      case 'templo': return 'border-yellow-700 bg-yellow-900/30';
      case 'caverna': return 'border-purple-700 bg-purple-900/30';
      default: return 'border-purple-700 bg-purple-900/30';
    }
  };

  const getRarityColor = (raridade: string) => {
    switch (raridade.toLowerCase()) {
      case 'comum': return 'text-gray-400';
      case 'incomum': return 'text-green-400';
      case 'raro': return 'text-blue-400';
      case 'epico': return 'text-purple-400';
      case 'lendario': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  const startExploration = (location: Location) => {
    if (isExploring) return;
    
    setSelectedLocation(location);
    setIsExploring(true);
    
    // Simular progresso de exploração
    const progressInterval = setInterval(() => {
      setExplorationProgress(prev => {
        if (!prev) return { localizacao_id: location.id, progresso: 10, max_progresso: 100, em_andamento: true };
        
        const newProgress = prev.progresso + 15;
        if (newProgress >= 100) {
          clearInterval(progressInterval);
          setIsExploring(false);
          
          // Adicionar descoberta aleatória
          const newDiscovery: Discovery = {
            id: Date.now().toString(),
            localizacao_id: location.id,
            tipo_descoberta: 'item',
            raridade: Math.random() > 0.8 ? 'raro' : 'comum',
            descricao: `Você descobriu algo interessante em ${location.nome}!`,
            created_at: new Date().toISOString()
          };
          
          setDiscoveries(prev => [newDiscovery, ...prev]);
          return { ...prev, progresso: 100, em_andamento: false };
        }
        
        return { ...prev, progresso: newProgress };
      });
    }, 1000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-purple-200 text-xl">Carregando sistema de exploração...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-white">Exploração</h1>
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
            onClick={() => setActiveTab('locations')}
            className={`flex-1 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'locations' 
                ? 'bg-purple-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <Map className="w-4 h-4 inline mr-2" />
            Localizações
          </button>
          <button
             onClick={() => setActiveTab('discoveries')}
             className={`flex-1 px-4 py-2 rounded-md transition-colors ${
               activeTab === 'discoveries' 
                 ? 'bg-green-600 text-white' 
                 : 'text-purple-300 hover:text-white hover:bg-slate-700'
             }`}
           >
             <Package className="w-4 h-4 inline mr-2" />
             Descobertas
           </button>
          <button
            onClick={() => setActiveTab('progress')}
            className={`flex-1 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'progress' 
                ? 'bg-yellow-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <Compass className="w-4 h-4 inline mr-2" />
            Progresso
          </button>
        </div>

        {/* Conteúdo Principal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lista de Localizações */}
          <div className="lg:col-span-2">
            {activeTab === 'locations' && (
              <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                  <Map className="w-6 h-6 mr-2 text-purple-400" />
                  Áreas de Exploração
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {locations.map((location) => (
                    <div key={location.id} className={`rounded-lg p-4 border ${getLocationColor(location.tipo)}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center">
                          {getLocationIcon(location.tipo)}
                          <h3 className="text-lg font-semibold text-white ml-2">{location.nome}</h3>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center space-x-1">
                            <span className="text-yellow-400 text-sm">Nv.{location.nivel_requerido}</span>
                          </div>
                        </div>
                      </div>
                      
                      <p className="text-purple-300 text-sm mb-3">{location.descricao}</p>
                      
                      <div className="flex items-center justify-between text-sm mb-3">
                        <div className="flex space-x-3">
                          <span className="text-green-400">EXP: {location.recompensa_exp}</span>
                          <span className="text-yellow-400">Ryo: {location.recompensa_ryo}</span>
                        </div>
                        <span className="text-purple-300">Dif.: {location.dificuldade}/10</span>
                      </div>

                      <div className="flex space-x-2">
                        <button
                          onClick={() => startExploration(location)}
                          disabled={isExploring || !location.descoberto}
                          className="flex-1 px-3 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded text-sm transition-colors flex items-center justify-center"
                        >
                          <Footprints className="w-4 h-4 mr-1" />
                          Explorar
                        </button>
                        <button className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm transition-colors">
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'discoveries' && (
              <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                  <Package className="w-6 h-6 mr-2 text-green-400" />
                  Suas Descobertas
                </h2>
                
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {discoveries.map((discovery) => (
                    <div key={discovery.id} className="bg-slate-700/50 rounded-lg p-4 border border-slate-600">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center">
                          <Star className={`w-5 h-5 mr-2 ${getRarityColor(discovery.raridade)}`} />
                          <span className={`font-medium ${getRarityColor(discovery.raridade)}`}>
                            {discovery.tipo_descoberta}
                          </span>
                        </div>
                        <span className="text-purple-300 text-sm">
                          {new Date(discovery.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-purple-200 text-sm">{discovery.descricao}</p>
                    </div>
                  ))}
                  
                  {discoveries.length === 0 && (
                    <div className="text-center py-8">
                      <Package className="w-12 h-12 text-purple-400 mx-auto mb-4" />
                      <p className="text-purple-300">Nenhuma descoberta ainda. Comece a explorar!</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'progress' && (
              <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                  <Compass className="w-6 h-6 mr-2 text-yellow-400" />
                  Progresso de Exploração
                </h2>
                
                {isExploring && selectedLocation && explorationProgress && (
                  <div className="mb-6 p-4 bg-purple-900/30 rounded-lg border border-purple-700">
                    <h3 className="text-lg font-semibold text-white mb-2">Explorando: {selectedLocation.nome}</h3>
                    <div className="mb-2">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-purple-300">Progresso</span>
                        <span className="text-purple-300">{explorationProgress.progresso}%</span>
                      </div>
                      <div className="w-full bg-slate-700 rounded-full h-3">
                        <div 
                          className="bg-purple-500 h-3 rounded-full transition-all duration-500"
                          style={{ width: `${explorationProgress.progresso}%` }}
                        ></div>
                      </div>
                    </div>
                    <p className="text-purple-200 text-sm">Você está explorando esta área...</p>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-slate-700/50 rounded-lg p-4 text-center border border-slate-600">
                      <Map className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-white">{locations.length}</p>
                      <p className="text-purple-300 text-sm">Total Áreas</p>
                    </div>
                    <div className="bg-slate-700/50 rounded-lg p-4 text-center border border-slate-600">
                      <Eye className="w-8 h-8 text-green-400 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-white">{locations.filter(l => l.descoberto).length}</p>
                      <p className="text-purple-300 text-sm">Descobertas</p>
                    </div>
                    <div className="bg-slate-700/50 rounded-lg p-4 text-center border border-slate-600">
                      <Package className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-white">{discoveries.length}</p>
                      <p className="text-purple-300 text-sm">Tesouros</p>
                    </div>
                    <div className="bg-slate-700/50 rounded-lg p-4 text-center border border-slate-600">
                      <Star className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-white">
                        {discoveries.filter(d => d.raridade === 'lendario').length}
                      </p>
                      <p className="text-purple-300 text-sm">Lendários</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Painel de Exploração */}
          <div className="space-y-6">
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Explorador Ninja</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-purple-300">Nível de Exploração:</span>
                  <span className="text-yellow-400 font-bold">{Math.floor(discoveries.length / 5) + 1}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-300">Próximo Nível:</span>
                  <span className="text-purple-400">{discoveries.length % 5}/5</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-300">Taxa de Descoberta:</span>
                  <span className="text-green-400 font-bold">
                    {locations.length > 0 ? Math.round((discoveries.length / locations.length) * 100) : 0}%
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Áreas Recentes</h3>
              
              <div className="space-y-2">
                {locations.slice(0, 3).map((location) => (
                  <div key={location.id} className="flex items-center justify-between p-2 bg-slate-700/50 rounded">
                    <div className="flex items-center">
                      {getLocationIcon(location.tipo)}
                      <span className="text-white text-sm ml-2">{location.nome}</span>
                    </div>
                    <span className="text-purple-300 text-xs">Nv.{location.nivel_requerido}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Ações Rápidas</h3>
              
              <div className="space-y-2">
                <button className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors">
                  Exploração Automática
                </button>
                <button className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                  Mapa Completo
                </button>
                <button className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors">
                  Procurar Tesouros
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}