"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";

interface RankingPlayer {
  id: string;
  name: string;
  village: string;
  level: number;
  experience: number;
  ryo: number;
  element: string;
  style: string;
  victories: number;
  defeats: number;
  rank: number;
}

interface RankingStats {
  total_players: number;
  my_rank: number;
  my_points: number;
}

export default function RankingPage() {
  const router = useRouter();
  const [players, setPlayers] = useState<RankingPlayer[]>([]);
  const [stats, setStats] = useState<RankingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<'level' | 'experience' | 'victories' | 'ryo'>('level');

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadRanking = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        
        if (!userId) {
          router.replace("/auth/login?next=/ranking");
          return;
        }

        // Carregar ranking baseado na categoria ativa
        let query = supabase
          .from('characters')
          .select(`
            *,
            (
              SELECT COUNT(*) as victories 
              FROM combates 
              WHERE vencedor_id = characters.id
            ),
            (
              SELECT COUNT(*) as defeats 
              FROM combates 
              WHERE perdedor_id = characters.id
            )
          `);

        // Ordenar por categoria
        switch (activeCategory) {
          case 'level':
            query = query.order('level', { ascending: false });
            break;
          case 'experience':
            query = query.order('experience', { ascending: false });
            break;
          case 'victories':
            query = query.order('victories', { ascending: false });
            break;
          case 'ryo':
            query = query.order('ryo', { ascending: false });
            break;
        }

        const { data: playersData, error: playersError } = await query.limit(50);

        if (playersError) {
          console.error("Erro ao carregar ranking:", playersError);
          return;
        }

        // Calcular posições no ranking
        const rankedPlayers = ((playersData || []) as any[]).map((player: any, index: number) => ({
          ...player,
          victories: player?.victories ?? 0,
          defeats: player?.defeats ?? 0,
          rank: index + 1
        }));

        setPlayers(rankedPlayers);

        // Carregar estatísticas do jogador atual
        const { data: charData } = await supabase
          .from('characters')
          .select('id, level, experience, ryo')
          .eq('user_id', userId)
          .single();

        if (charData) {
          // Encontrar posição do jogador no ranking
          const playerRank = rankedPlayers.findIndex(p => p.id === charData.id) + 1;
          
          const myPoints =
            activeCategory === 'level' ? (charData.level ?? 0) :
            activeCategory === 'experience' ? (charData.experience ?? 0) :
            activeCategory === 'ryo' ? (charData.ryo ?? 0) : 0;

          setStats({
            total_players: rankedPlayers.length,
            my_rank: playerRank || 0,
            my_points: myPoints
          });
        }
      } catch (error) {
        console.error("Erro ao carregar ranking:", error);
      } finally {
        setLoading(false);
      }
    };

    loadRanking();
  }, [router, activeCategory]);

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'text-yellow-400';
    if (rank === 2) return 'text-gray-300';
    if (rank === 3) return 'text-orange-600';
    if (rank <= 10) return 'text-purple-400';
    return 'text-gray-400';
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return '👑';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return '🏅';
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

  const categories = [
    { id: 'level', label: 'Nível', icon: '⭐' },
    { id: 'experience', label: 'Experiência', icon: '💫' },
    { id: 'victories', label: 'Vitórias', icon: '⚔️' },
    { id: 'ryo', label: 'Riqueza', icon: '💰' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-purple-200 text-xl">Carregando ranking...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white">Ranking Ninja</h1>
            <p className="text-purple-300 mt-1">Os melhores ninjas do mundo</p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-purple-700 text-white rounded-lg hover:bg-purple-800 transition-colors"
          >
            Voltar ao Menu
          </button>
        </div>

        {/* Suas Estatísticas */}
        {stats && (
          <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 mb-8">
            <h2 className="text-2xl font-bold text-white mb-4">Suas Estatísticas</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-400">#{stats.my_rank}</div>
                <div className="text-gray-300">Sua Posição</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-yellow-400">
                  {stats.my_points.toLocaleString()}
                </div>
                <div className="text-gray-300">
                  {categories.find(c => c.id === activeCategory)?.label}
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-emerald-400">{stats.total_players}</div>
                <div className="text-gray-300">Total de Jogadores</div>
              </div>
            </div>
          </div>
        )}

        {/* Categorias */}
        <div className="flex space-x-2 mb-6 overflow-x-auto">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setActiveCategory(category.id as any)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                activeCategory === category.id
                  ? 'bg-purple-700 text-white'
                  : 'bg-slate-800/50 text-gray-300 hover:bg-slate-700/50'
              }`}
            >
              <span>{category.icon}</span>
              <span>{category.label}</span>
            </button>
          ))}
        </div>

        {/* Tabela de Ranking */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50">
                <tr>
                  <th className="px-6 py-4 text-left text-gray-300 font-semibold">Posição</th>
                  <th className="px-6 py-4 text-left text-gray-300 font-semibold">Jogador</th>
                  <th className="px-6 py-4 text-left text-gray-300 font-semibold">Aldeia</th>
                  <th className="px-6 py-4 text-left text-gray-300 font-semibold">Elemento</th>
                  <th className="px-6 py-4 text-left text-gray-300 font-semibold">
                    {categories.find(c => c.id === activeCategory)?.label}
                  </th>
                  <th className="px-6 py-4 text-left text-gray-300 font-semibold">Vitórias</th>
                  <th className="px-6 py-4 text-left text-gray-300 font-semibold">Derrotas</th>
                </tr>
              </thead>
              <tbody>
                {players.map((player) => (
                  <tr
                    key={player.id}
                    className="border-t border-slate-600 hover:bg-slate-700/30 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{getRankIcon(player.rank)}</span>
                        <span className={`font-bold text-lg ${getRankColor(player.rank)}`}>
                          #{player.rank}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-white font-semibold">{player.name}</div>
                        <div className="text-gray-400 text-sm">Nv. {player.level}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-gray-300">{player.village}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-semibold ${getElementColor(player.element)}`}>
                        {player.element}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-white font-bold">
                        {player[activeCategory].toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-green-400 font-semibold">{player.victories}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-red-400 font-semibold">{player.defeats}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {players.length === 0 && (
            <div className="text-center text-gray-400 py-12">
              <div className="text-6xl mb-4">🏆</div>
              <p>Nenhum jogador encontrado no ranking.</p>
            </div>
          )}
        </div>

        {/* Informações Adicionais */}
        <div className="mt-8 bg-slate-800/30 border border-slate-600 rounded-lg p-6">
          <h3 className="text-lg font-bold text-white mb-4">Sobre o Ranking</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-gray-300">
            <div>
              <h4 className="font-semibold text-white mb-2">Categorias</h4>
              <ul className="space-y-1 text-sm">
                <li>⭐ <strong>Nível:</strong> Baseado no nível do personagem</li>
                <li>💫 <strong>Experiência:</strong> Total de pontos de experiência</li>
                <li>⚔️ <strong>Vitórias:</strong> Número de vitórias em combates</li>
                <li>💰 <strong>Riqueza:</strong> Quantidade de Ryo (moeda)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-2">Premiações</h4>
              <ul className="space-y-1 text-sm">
                <li>🥇 <strong>1º Lugar:</strong> Recompensas especiais mensais</li>
                <li>🥈 <strong>Top 3:</strong> Bônus de experiência e Ryo</li>
                <li>🥉 <strong>Top 10:</strong> Itens exclusivos e reconhecimento</li>
                <li>🏅 <strong>Top 100:</strong> Acesso a eventos especiais</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}