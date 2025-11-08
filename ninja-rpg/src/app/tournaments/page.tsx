"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { Trophy, Users, Clock, TrendingUp, Calendar, Crown, Medal } from "lucide-react";

interface Tournament {
  id: string;
  nome: string;
  tipo: string;
  status: string;
  data_inicio: string;
  data_fim: string;
  premio_ryo: number;
  premio_exp: number;
  participantes_atual: number;
  participantes_max: number;
  nivel_minimo: number;
  nivel_maximo: number;
}

interface Participant {
  id: string;
  personagem_id: string;
  torneio_id: string;
  posicao: number;
  vitorias: number;
  derrotas: number;
  pontos: number;
  characters: {
    name: string;
    level: number;
    village: string;
  };
}

interface RankingEntry {
  id: string;
  personagem_id: string;
  pontos_torneio: number;
  vitorias_torneio: number;
  posicao_ranking: number;
  characters: {
    name: string;
    level: number;
    village: string;
  };
}

export default function TournamentsPage() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  // Tabs conforme p4.html
  const [modeTab, setModeTab] = useState<'pve' | 'pvp'>('pve');
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadTournamentData = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        
        if (!userId) {
          router.replace("/auth/login?next=/tournaments");
          return;
        }

        // Avatar do usuário (se disponível)
        const avatarUrl = (sessionData?.session?.user as any)?.user_metadata?.avatar_url || null;
        setUserAvatar(avatarUrl);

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

        // Carregar torneios ativos e futuros
        const [activeTournaments, upcomingTournaments, rankingData] = await Promise.all([
          supabase.from('tournaments').select('*').eq('status', 'ativo').order('data_inicio', { ascending: true }),
          supabase.from('tournaments').select('*').eq('status', 'aberto').order('data_inicio', { ascending: true }),
          supabase.from('tournament_ranking').select(`
            *,
            characters (
              name,
              level,
              village
            )
          `).order('posicao_ranking', { ascending: true }).limit(10)
        ]);

        const allTournaments = [
          ...(activeTournaments.data || []),
          ...(upcomingTournaments.data || [])
        ];

        setTournaments(allTournaments);
        setRanking(rankingData.data || []);

        // Se houver torneio selecionado, carregar participantes
        if (selectedTournament) {
          const { data: participantsData } = await supabase
            .from('tournament_participants')
            .select(`
              *,
              characters (
                name,
                level,
                village
              )
            `)
            .eq('torneio_id', selectedTournament.id)
            .order('pontos', { ascending: false });

          setParticipants(participantsData || []);
        }
      } catch (error) {
        console.error("Erro ao carregar dados de torneios:", error);
      } finally {
        setLoading(false);
      }
    };

    loadTournamentData();
  }, [router, selectedTournament]);

  const getTournamentStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'ativo': return 'text-green-400 bg-green-900/30 border-green-700';
      case 'aberto': return 'text-blue-400 bg-blue-900/30 border-blue-700';
      case 'encerrado': return 'text-gray-400 bg-gray-900/30 border-gray-700';
      default: return 'text-purple-400 bg-purple-900/30 border-purple-700';
    }
  };

  const getTournamentTypeIcon = (tipo: string) => {
    switch (tipo.toLowerCase()) {
      case 'eliminacao': return <Trophy className="w-5 h-5 text-yellow-400" />;
      case 'liga': return <TrendingUp className="w-5 h-5 text-blue-400" />;
      case 'grupo': return <Users className="w-5 h-5 text-green-400" />;
      default: return <Medal className="w-5 h-5 text-purple-400" />;
    }
  };

  const joinTournament = async (tournament: Tournament) => {
    console.log(`Entrando no torneio: ${tournament.nome}`);
    // TODO: Implementar inscrição no torneio via supabase (tournament_participants)
  };

  const formatCountdown = (startIso: string) => {
    const start = new Date(startIso).getTime();
    const now = Date.now();
    let diff = Math.max(0, start - now);
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    diff -= days * 24 * 60 * 60 * 1000;
    const hours = Math.floor(diff / (60 * 60 * 1000));
    diff -= hours * 60 * 60 * 1000;
    const minutes = Math.floor(diff / (60 * 1000));
    diff -= minutes * 60 * 1000;
    const seconds = Math.floor(diff / 1000);
    if (days > 0) return `${days}d ${hours.toString().padStart(2,'0')}:${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;
    return `${hours.toString().padStart(2,'0')}:${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;
  };

  const difficultyLabel = (minLevel: number) => {
    if (minLevel >= 20) return 'Jonin';
    if (minLevel >= 10) return 'Chunin';
    return 'Genin';
  };

  const activeAndUpcoming = useMemo(() => {
    // Combina abertos e ativos para o carrossel
    const opened = tournaments.filter(t => t.status === 'aberto');
    const active = tournaments.filter(t => t.status === 'ativo');
    // Ordena por data de início
    return [...opened, ...active].sort((a,b) => new Date(a.data_inicio).getTime() - new Date(b.data_inicio).getTime());
  }, [tournaments]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}>
        <div className="bg-[rgba(24,17,17,0.85)] backdrop-blur-md rounded-lg px-6 py-4 text-white">Carregando torneios...</div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden" style={{
      backgroundImage: `url('https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.0.3')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
    }}>
      <div className="bg-[rgba(24,17,17,0.85)] backdrop-blur-md min-h-screen">
        <div className="px-4 sm:px-8 md:px-16 lg:px-24 xl:px-40 flex justify-center py-5">
          <div className="flex flex-col w-full max-w-7xl">
            {/* Header */}
            <header className="flex items-center justify-between border-b border-[#392828] px-4 sm:px-6 md:px-10 py-3">
              <div className="flex items-center gap-4 text-white">
                <div className="size-6 text-[#d41111]">
                  <svg fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
                    <path d="M24 4C25.7818 14.2173 33.7827 22.2182 44 24C33.7827 25.7818 25.7818 33.7827 24 44C22.2182 33.7827 14.2173 25.7818 4 24C14.2173 22.2182 22.2182 14.2173 24 4Z" fill="currentColor"></path>
                  </svg>
                </div>
                <h2 className="text-white text-lg font-bold leading-tight tracking-[-0.015em]">Ninja MMORPG</h2>
              </div>
              <div className="hidden md:flex flex-1 justify-center gap-8">
                <nav className="flex items-center gap-9">
                  <Link className="text-white/70 hover:text-white text-sm font-medium" href="/dashboard">Início</Link>
                  <Link className="text-white/70 hover:text-white text-sm font-medium" href="/missions">Missões</Link>
                  <Link className="text-white/70 hover:text-white text-sm font-medium" href="/clan">Clã</Link>
                  <Link className="text-white/70 hover:text-white text-sm font-medium" href="/shop">Loja</Link>
                  <Link className="text-white text-sm font-bold" href="/tournaments" aria-current="page">Torneios</Link>
                </nav>
              </div>
              <div className="flex items-center justify-end gap-4">
                <button
                  onClick={() => router.push('/dashboard')}
                  className="flex min-w-[84px] h-10 px-4 items-center justify-center rounded-lg bg-[#d41111] text-white text-sm font-bold hover:bg-[#d41111]/90 transition-colors"
                >
                  Jogar
                </button>
                <div
                  className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-10"
                  style={{
                    backgroundImage: `url('${userAvatar || "https://lh3.googleusercontent.com/aida-public/AB6AXuCutIn0LieNHDBC9Qr2dWqaWT5-b52SSZz4v8H5Ai61GNU_D0g4A7mcq-kZtnuajhZryBtQ8ZfxVfke8WiHArgULIgIGVZynD9QpE3j2FLrwaP2aTvTW1wkx5MjB6r1UNtFi_K8EdNIgb4fT1JPEwk6weiMjhY2XpagLY_bwFGgx1ZkDT8h6DjD1AZcvUY0_Epv6IU05DUV8djx3upuVAZqwU1KI1i2yrTUBagwV8bIpUQmmG0volqEJACWzbsosgYJlO36wyqGSu4"}')`
                  }}
                />
              </div>
            </header>

            <main className="flex-1 mt-6">
              {/* Título */}
              <div className="flex flex-wrap justify-between gap-3 p-4">
                <p className="text-white text-4xl font-black leading-tight tracking-[-0.033em] min-w-72">Arena de Combate</p>
              </div>

              {/* Tabs */}
              <div className="pb-3">
                <div className="flex border-b border-[#543b3b] px-4 gap-8">
                  <button
                    className={`flex flex-col items-center justify-center border-b-[3px] pb-[13px] pt-4 ${modeTab === 'pve' ? 'border-b-[#d41111] text-white' : 'border-b-transparent text-[#b99d9d] hover:text-white transition-colors'}`}
                    onClick={() => setModeTab('pve')}
                  >
                    <p className="text-sm font-bold tracking-[0.015em]">Torneios Oficiais (PvE)</p>
                  </button>
                  <button
                    className={`flex flex-col items-center justify-center border-b-[3px] pb-[13px] pt-4 ${modeTab === 'pvp' ? 'border-b-[#d41111] text-white' : 'border-b-transparent text-[#b99d9d] hover:text-white transition-colors'}`}
                    onClick={() => setModeTab('pvp')}
                  >
                    <p className="text-sm font-bold tracking-[0.015em]">Arena Online (PvP)</p>
                  </button>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row gap-6 p-4">
                {/* Lista de Torneios - Carrossel */}
                <div className="flex-1 flex flex-col gap-6">
                  <section>
                    <h2 className="text-white text-[22px] font-bold leading-tight tracking-[-0.015em] px-4 pb-3 pt-5">Torneios Disponíveis</h2>
                    <div className="flex overflow-x-auto [-ms-scrollbar-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      <div className="flex items-stretch p-4 gap-4">
                        {activeAndUpcoming.map((tournament) => (
                          <div key={tournament.id} className={`flex h-full flex-1 flex-col gap-4 rounded-lg bg-[#271c1c]/80 shadow-lg min-w-64 border ${tournament.status === 'ativo' ? 'border-[#d41111]' : 'border-transparent hover:border-[#d41111] transition-all'}`}>
                            <div
                              className="w-full bg-center bg-no-repeat aspect-video bg-cover rounded-t-lg flex flex-col"
                              style={{ backgroundImage: `url('${
                                tournament.tipo?.toLowerCase() === 'eliminacao'
                                  ? 'https://lh3.googleusercontent.com/aida-public/AB6AXuAx9ERhxzXULbsmbyNV93doer4Cb_IDC9bw-cvsmojzjOOJIGwzaq-7m7DoN4EApYZdYt_HySFlosloa9byhpEcO6QvM056trsqjzMvBw0igKwC7rQ7p9vhlODgA5D-aK_rREn3xdWwPLNOU9Er3HGPhoVOASvE1um8u6CsZDNXwF8SXpKnUxc4iZPDN_0SofRSy_ZnthKKA1QhrccR5UWpffYbgr--mtCqVwm6bNuXOajzt8vJXoVroWylnLwrtZOh3xwfHazhnr8'
                                  : tournament.tipo?.toLowerCase() === 'liga'
                                  ? 'https://lh3.googleusercontent.com/aida-public/AB6AXuDM7Gvh2pQ9P-jww82sw4hUktSv6ph58RPlDdG98ugiH76nVQCH9ye8OL9JgtAyo8idyQeUMBWWK3WWCiTQ8rZwiI49Rd3uzM3lMHUIij6Kw_aBlKpgmkb51kTjnIz0x7AuQA89AvOTcI5yy8W-E0hZyOLw7JRY3bBcw8zarBPzXE2ftq7yc2Y7FqXdDnKykCypAie6ufoVRt4fLSNWCqs8kV0ySYFL2yLSQGERT6GU9fnXUKoP7f6IBKIPzaYFBP9ViYOtrC5qZKk'
                                  : 'https://lh3.googleusercontent.com/aida-public/AB6AXuBqPYPp2X4TQPdVqv5Gwjj71xgR7iiT2Vw_uPWjyIriNbiEEl5isaA43fzjCQ2JpZQvSPY1S5tNS4xvDF-fbr-LesJRu_J7z5NxRhT-ivYewniaDEOS8QSFuSCMZmNCwJO28ZnBz0PKjei8mnFfmJVNEI8xM8mGjRV93PkLZaaL8qXaKtgTpUAUXa01Lp2b_uEW1nFzKg8if_0Q_NKwI9pIcF1fbkHPt7RPiZPOO8qs3DJlsRf177H9zTp94Dauq9UNAGXBdtaIIq8'
                              }')` }}
                            />
                            <div className="flex flex-col flex-1 justify-between p-4 pt-0 gap-4">
                              <div>
                                <p className="text-white text-base font-medium leading-normal">{tournament.nome}</p>
                                <p className="text-[#b99d9d] text-sm">Dificuldade: {difficultyLabel(tournament.nivel_minimo)}. Recompensas: Ryo, EXP.</p>
                                <div className="flex items-center gap-2 mt-2 text-amber-400 text-sm">
                                  <Clock className="w-4 h-4" />
                                  <span>Inicia em: {formatCountdown(tournament.data_inicio)}</span>
                                </div>
                              </div>
                              <button
                                onClick={() => joinTournament(tournament)}
                                className={`flex min-w-[84px] items-center justify-center rounded-lg h-10 px-4 text-white text-sm font-bold tracking-[0.015em] ${tournament.status === 'ativo' ? 'bg-[#d41111]' : 'bg-[#392828] hover:bg-[#4a3535] transition-colors'}`}
                                disabled={tournament.status === 'ativo'}
                              >
                                <span className="truncate">{tournament.status === 'ativo' ? 'Inscrito' : 'Inscrever-se'}</span>
                              </button>
                            </div>
                          </div>
                        ))}
                        {activeAndUpcoming.length === 0 && (
                          <div className="text-[#b99d9d]">Nenhum torneio disponível.</div>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Seção de Chaves */}
                  <section className="flex-1 flex flex-col bg-[#271c1c]/60 rounded-lg p-6 border border-[#392828]">
                    <h3 className="text-white text-xl font-bold mb-4">Chaves do Torneio</h3>
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-[#b99d9d]">Visualização da árvore de chaves do torneio aparecerá aqui.</p>
                    </div>
                  </section>
                </div>

                {/* Sidebar Hall da Fama */}
                <aside className="w-full lg:w-80 flex-shrink-0">
                  <div className="bg-[#271c1c]/80 rounded-lg p-6 border border-[#392828] sticky top-6">
                    <h3 className="text-xl font-bold text-amber-400 mb-4 flex items-center gap-2">
                      <Crown className="w-5 h-5 text-amber-400" />
                      Hall da Fama
                    </h3>
                    <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                      {ranking.map((entry) => (
                        <div key={entry.id} className="flex items-center gap-4">
                          <img
                            className="w-12 h-12 rounded-full object-cover"
                            src={
                              // Placeholder avatar; se houver avatar no futuro, usar aqui
                              "https://lh3.googleusercontent.com/aida-public/AB6AXuBTu4eLxpDC-a-w1A3CPkOvjnFKWiDK61N5jD2cvf5yPFXjf-h3b4KK_gM6i4jomd4E4HI7XES_Idy_eEc5BGYcZhpqOB72Nc_CJfd1Dw8sGa9xtK8QjTqJr-HD8eV_NZByofEnrQoIVlDpS4bgwlz0EGlhvZes-UyQVD3d5if5Gq53dWGFtykRiZXFZ3gmpjFmhTgB5iOzwx8RoHVdlyV-k8_eOsWYJ75WpzLEIJhqwiyzE_zNlK23cQ8sIJUfxuM1RCDYW9Iq4uk"
                            }
                            alt={`Avatar de ${entry.characters.name}`}
                          />
                          <div>
                            <p className="font-bold text-white">{entry.characters.name}</p>
                            <p className="text-xs text-[#b99d9d]">{entry.posicao_ranking ? `#${entry.posicao_ranking} do Ranking` : 'Participante de Torneios'}</p>
                          </div>
                        </div>
                      ))}
                      {ranking.length === 0 && (
                        <p className="text-[#b99d9d]">Sem entradas no hall da fama ainda.</p>
                      )}
                    </div>
                  </div>
                </aside>
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}