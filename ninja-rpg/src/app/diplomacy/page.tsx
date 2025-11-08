"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { Shield, Users, Handshake, Swords, Flag } from "lucide-react";

interface Village {
  id: string;
  nome: string;
  lider: string;
  poderio: number;
  aliados: number;
  inimigos: number;
  relacao: string;
}

interface DiplomaticRelation {
  id: string;
  village_id: string;
  target_village_id: string;
  tipo: string;
  status: string;
  created_at: string;
}

export default function DiplomacyPage() {
  const router = useRouter();
  const [villages, setVillages] = useState<Village[]>([]);
  const [relations, setRelations] = useState<DiplomaticRelation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'alliances' | 'enemies' | 'negotiations'>('alliances');

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadDiplomacyData = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        
        if (!userId) {
          router.replace("/auth/login?next=/diplomacy");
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

        // Carregar vilas e relações diplomáticas
        const [villagesResponse, relationsResponse] = await Promise.all([
          supabase.from('villages').select('*').order('poderio', { ascending: false }),
          supabase.from('diplomatic_relations').select('*').or(`village_id.eq.${charData.village},target_village_id.eq.${charData.village}`)
        ]);

        if (villagesResponse.data) {
          setVillages(villagesResponse.data);
        }

        if (relationsResponse.data) {
          setRelations(relationsResponse.data);
        }
      } catch (error) {
        console.error("Erro ao carregar dados diplomáticos:", error);
      } finally {
        setLoading(false);
      }
    };

    loadDiplomacyData();
  }, [router]);

  const getRelationIcon = (relacao: string) => {
    switch (relacao.toLowerCase()) {
      case 'aliado': return <Handshake className="w-5 h-5 text-green-400" />;
      case 'neutro': return <Users className="w-5 h-5 text-gray-400" />;
      case 'inimigo': return <Swords className="w-5 h-5 text-red-400" />;
      default: return <Flag className="w-5 h-5 text-gray-400" />;
    }
  };

  const getRelationColor = (relacao: string) => {
    switch (relacao.toLowerCase()) {
      case 'aliado': return 'text-green-400';
      case 'neutro': return 'text-gray-400';
      case 'inimigo': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-purple-200 text-xl">Carregando diplomacia...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-white">Diplomacia</h1>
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
            onClick={() => setActiveTab('alliances')}
            className={`flex-1 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'alliances' 
                ? 'bg-purple-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <Handshake className="w-4 h-4 inline mr-2" />
            Alianças
          </button>
          <button
            onClick={() => setActiveTab('enemies')}
            className={`flex-1 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'enemies' 
                ? 'bg-red-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <Swords className="w-4 h-4 inline mr-2" />
            Inimigos
          </button>
          <button
            onClick={() => setActiveTab('negotiations')}
            className={`flex-1 px-4 py-2 rounded-md transition-colors ${
              activeTab === 'negotiations' 
                ? 'bg-yellow-600 text-white' 
                : 'text-purple-300 hover:text-white hover:bg-slate-700'
            }`}
          >
            <Users className="w-4 h-4 inline mr-2" />
            Negociações
          </button>
        </div>

        {/* Conteúdo Principal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lista de Vilas */}
          <div className="lg:col-span-2">
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                <Shield className="w-6 h-6 mr-2 text-purple-400" />
                Vilas Ninja
              </h2>
              
              <div className="space-y-4">
                {villages.map((village) => (
                  <div key={village.id} className="bg-slate-700/50 rounded-lg p-4 border border-slate-600">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="text-xl font-semibold text-white">{village.nome}</h3>
                        <p className="text-purple-300 text-sm">Líder: {village.lider}</p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center space-x-2">
                          {getRelationIcon(village.relacao)}
                          <span className={`font-medium ${getRelationColor(village.relacao)}`}>
                            {village.relacao}
                          </span>
                        </div>
                        <p className="text-yellow-400 font-bold">{village.poderio.toLocaleString()} Poder</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex space-x-4">
                        <span className="text-green-400">Aliados: {village.aliados}</span>
                        <span className="text-red-400">Inimigos: {village.inimigos}</span>
                      </div>
                      
                      <div className="space-x-2">
                        <button className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs transition-colors">
          Propor Aliança
                        </button>
                        <button className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs transition-colors">
                            Declarar Guerra
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Painel de Status Diplomático */}
          <div className="space-y-6">
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Status Diplomático</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-green-900/30 rounded-lg border border-green-700">
                  <div className="flex items-center">
                    <Handshake className="w-5 h-5 text-green-400 mr-2" />
                    <span className="text-green-400">Alianças Ativas</span>
                  </div>
                  <span className="text-green-400 font-bold">
                    {relations.filter(r => r.tipo === 'alianca' && r.status === 'ativa').length}
                  </span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-red-900/30 rounded-lg border border-red-700">
                  <div className="flex items-center">
                    <Swords className="w-5 h-5 text-red-400 mr-2" />
                    <span className="text-red-400">Guerras Declaradas</span>
                  </div>
                  <span className="text-red-400 font-bold">
                    {relations.filter(r => r.tipo === 'guerra' && r.status === 'ativa').length}
                  </span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-yellow-900/30 rounded-lg border border-yellow-700">
                  <div className="flex items-center">
                    <Users className="w-5 h-5 text-yellow-400 mr-2" />
                    <span className="text-yellow-400">Negociações Pendentes</span>
                  </div>
                  <span className="text-yellow-400 font-bold">
                    {relations.filter(r => r.status === 'pendente').length}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Ações Rápidas</h3>
              
              <div className="space-y-3">
                <button className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors">
                  Enviar Mensagem Diplomática
                </button>
                <button className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">
                  Propor Tratado de Paz
                </button>
                <button className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg transition-colors">
                  Organizar Cúpula de Líderes
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}