"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

interface Character {
  id: string;
  name: string;
  village: string;
  style: string;
  element: string;
  level: number;
  experience: number;
  ryo: number;
  health: number;
  max_health: number;
  chakra: number;
  max_chakra: number;
  attack: number;
  defense: number;
  speed: number;
  created_at: string;
}

interface InventoryItem {
  id: string;
  item_id: string;
  quantidade: number;
  items: {
    nome: string;
    descricao: string;
    tipo: string;
    raridade: string;
  };
}

export default function CharacterPage() {
  const router = useRouter();
  const [character, setCharacter] = useState<Character | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'stats' | 'inventory' | 'skills'>('stats');

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadCharacter = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        
        if (!userId) {
          router.replace("/auth/login?next=/character");
          return;
        }

        // Carregar dados do personagem
        const { data: charData, error: charError } = await supabase
          .from('characters')
          .select('*')
          .eq('user_id', userId)
          .single();

        if (charError || !charData) {
          console.error("Erro ao carregar personagem:", charError);
          router.replace("/create-character");
          return;
        }

        // Carregar inventário do personagem
        const { data: invData, error: invError } = await supabase
          .from('inventario')
          .select(`
            *,
            items (*)
          `)
          .eq('personagem_id', charData.id);

        if (invError) {
          console.error("Erro ao carregar inventário:", invError);
          setErrorMsg(invError.message || 'Falha ao carregar inventário. Tente novamente.');
        }

        setCharacter(charData);
        setInventory(invData || []);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        setErrorMsg((error as Error)?.message || 'Erro inesperado ao carregar dados.');
      } finally {
        setLoading(false);
      }
    };

    loadCharacter();
  }, [router]);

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

  const getElementColor = (element: string) => {
    switch (element.toLowerCase()) {
      case 'fogo': return 'text-red-400';
      case 'agua': return 'text-blue-400';
      case 'terra': return 'text-yellow-600';
      case 'ar': return 'text-green-400';
      case 'raio': return 'text-yellow-400';
      default: return 'text-purple-400';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-purple-200 text-xl">Carregando personagem...</div>
      </div>
    );
  }

  if (!character) {
    return null;
  }

  const expPercent = (character.experience / (character.level * 100)) * 100;
  const healthPercent = Math.min(100, Math.max(0, (character.health / Math.max(character.max_health || 1, 1)) * 100));
  const chakraPercent = Math.min(100, Math.max(0, (character.chakra / Math.max(character.max_chakra || 1, 1)) * 100));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-white">Personagem</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-purple-700 text-white rounded-lg hover:bg-purple-800 transition-colors"
          >
            Voltar ao Menu
          </button>
        </div>

        {/* Informações Básicas */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 mb-6">
          {errorMsg && (
            <div className="mb-4 p-3 rounded bg-red-900/30 border border-red-700 text-red-200 text-sm">
              {errorMsg}
            </div>
          )}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-3xl font-bold text-white">{character.name}</h2>
              <p className="text-purple-300">
                Nível {character.level} • {character.village} • 
                <span className={getElementColor(character.element)}> {character.element}</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-yellow-400 text-xl font-bold">{(typeof character.ryo === 'number' ? character.ryo : Number(character.ryo) || 0).toLocaleString()} Ryo</p>
              <p className="text-purple-300">Estilo: {character.style}</p>
            </div>
          </div>

          {/* Barras de Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-300">Vida</span>
                <span className="text-red-400">{character.health}/{character.max_health}</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-3">
                <div 
                  className="bg-red-500 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${healthPercent}%` }}
                ></div>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-300">Chakra</span>
                <span className="text-blue-400">{character.chakra}/{character.max_chakra}</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-3">
                <div 
                  className="bg-blue-500 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${chakraPercent}%` }}
                ></div>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-300">Experiência</span>
                <span className="text-purple-400">{character.experience}/{character.level * 100}</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-3">
                <div 
                  className="bg-purple-500 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${expPercent}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Abas de Navegação */}
        <div className="flex space-x-1 mb-6">
          {[
            { id: 'stats', label: 'Atributos' },
            { id: 'inventory', label: 'Inventário' },
            { id: 'skills', label: 'Jutsus' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-purple-700 text-white'
                  : 'bg-slate-800/50 text-gray-300 hover:bg-slate-700/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Conteúdo das Abas */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
          {activeTab === 'stats' && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center p-4 bg-slate-700/50 rounded-lg">
                <div className="text-3xl font-bold text-red-400">{character.attack}</div>
                <div className="text-gray-300 mt-1">Ataque</div>
              </div>
              <div className="text-center p-4 bg-slate-700/50 rounded-lg">
                <div className="text-3xl font-bold text-blue-400">{character.defense}</div>
                <div className="text-gray-300 mt-1">Defesa</div>
              </div>
              <div className="text-center p-4 bg-slate-700/50 rounded-lg">
                <div className="text-3xl font-bold text-green-400">{character.speed}</div>
                <div className="text-gray-300 mt-1">Velocidade</div>
              </div>
              <div className="text-center p-4 bg-slate-700/50 rounded-lg">
                <div className="text-3xl font-bold text-purple-400">{character.max_health}</div>
                <div className="text-gray-300 mt-1">Vida Máxima</div>
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div>
              {Array.isArray(inventory) && inventory.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  Seu inventário está vazio.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(inventory || []).map((item) => (
                    <div key={item.id} className="bg-slate-700/50 border border-slate-600 rounded-lg p-4">
                      <h3 className={`font-bold ${getRarityColor(item.items?.raridade || 'comum')}`}>
                        {item.items?.nome || 'Item Desconhecido'}
                      </h3>
                      <p className="text-gray-300 text-sm mt-1">{item.items?.descricao || 'Sem descrição'}</p>
                      <div className="flex justify-between items-center mt-3">
                        <span className="text-xs text-gray-400">Tipo: {item.items?.tipo || 'n/d'}</span>
                        <span className="text-sm text-purple-400">Qtd: {item.quantidade ?? 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="text-center text-gray-400 py-8">
              <p>Sistema de Jutsus em desenvolvimento...</p>
              <p className="text-sm mt-2">Em breve você poderá aprender e usar técnicas ninja!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}