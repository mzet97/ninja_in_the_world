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
  health: number;
  max_health: number;
  chakra: number;
  max_chakra: number;
  ryo: number;
}

interface GameOption {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  action: () => void;
}

export default function GameStartPage() {
  const router = useRouter();
  const [character, setCharacter] = useState<Character | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadCharacter = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        
        if (!userId) {
          router.replace("/auth/login?next=/game/start");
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

        setCharacter(charData);
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCharacter();
  }, [router]);

  const gameOptions: GameOption[] = [
    {
      id: 'missions',
      title: 'Missões',
      description: 'Embarque em aventuras e ganhe recompensas',
      icon: '🗺️',
      color: 'from-blue-600 to-blue-800',
      action: () => router.push('/missions')
    },
    {
      id: 'combat',
      title: 'Arena de Batalha',
      description: 'Lute contra outros ninjas e prove sua força',
      icon: '⚔️',
      color: 'from-red-600 to-red-800',
      action: () => router.push('/combat')
    },
    {
      id: 'training',
      title: 'Treinamento',
      description: 'Aprimore suas habilidades e técnicas',
      icon: '🧘',
      color: 'from-purple-600 to-purple-800',
      action: () => router.push('/training')
    },
    {
      id: 'exploration',
      title: 'Exploração',
      description: 'Explore o mundo ninja e descubra segredos',
      icon: '🌲',
      color: 'from-green-600 to-green-800',
      action: () => router.push('/exploration')
    },
    {
      id: 'diplomacy',
      title: 'Diplomacia',
      description: 'Interaja com outras aldeias e faça alianças',
      icon: '🤝',
      color: 'from-yellow-600 to-yellow-800',
      action: () => router.push('/diplomacy')
    },
    {
      id: 'tournaments',
      title: 'Torneios',
      description: 'Participe de competições épicas',
      icon: '🏆',
      color: 'from-orange-600 to-orange-800',
      action: () => router.push('/tournaments')
    }
  ];

  const quickActions = [
    { name: 'Personagem', icon: '👤', action: () => router.push('/character') },
    { name: 'Aldeia', icon: '🏘️', action: () => router.push('/village') },
    { name: 'Inventário', icon: '🎒', action: () => router.push('/character') },
    { name: 'Configurações', icon: '⚙️', action: () => router.push('/settings') }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-purple-200 text-xl">Preparando aventura...</div>
      </div>
    );
  }

  if (!character) {
    return null;
  }

  // Guardar números com defaults seguros
  const safeNumber = (n: any, def = 0) => {
    const v = typeof n === 'number' ? n : Number(n);
    return Number.isFinite(v) ? v : def;
  };
  const ryoDisplay = safeNumber(character.ryo, 0).toLocaleString();
  const health = safeNumber(character.health, 0);
  const maxHealth = Math.max(safeNumber(character.max_health, 1), 1);
  const chakra = safeNumber(character.chakra, 0);
  const maxChakra = Math.max(safeNumber(character.max_chakra, 1), 1);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Cabeçalho do Personagem */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <div className="text-6xl">🥷</div>
              <div>
                <h1 className="text-3xl font-bold text-white">{character.name}</h1>
                <p className="text-purple-300">
                  Nível {character.level} • {character.village} • {character.element}
                </p>
                <p className="text-sm text-gray-400">Estilo: {character.style}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-yellow-400 text-2xl font-bold">{ryoDisplay} Ryo</div>
              <div className="flex space-x-4 mt-2">
                <div>
                  <div className="text-red-400 text-sm">Vida</div>
                  <div className="text-white font-bold">{health}/{maxHealth}</div>
                </div>
                <div>
                  <div className="text-blue-400 text-sm">Chakra</div>
                  <div className="text-white font-bold">{chakra}/{maxChakra}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Menu Principal */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-6">Escolha sua Aventura</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {gameOptions.map((option) => (
              <div
                key={option.id}
                onClick={option.action}
                className={`bg-gradient-to-br ${option.color} rounded-lg p-6 cursor-pointer transform hover:scale-105 transition-all duration-200 hover:shadow-2xl`}
              >
                <div className="text-4xl mb-4">{option.icon}</div>
                <h3 className="text-xl font-bold text-white mb-2">{option.title}</h3>
                <p className="text-gray-200 text-sm">{option.description}</p>
                <div className="mt-4 text-white font-semibold hover:text-yellow-300 transition-colors">
                  Entrar →
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ações Rápidas */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 mb-8">
          <h3 className="text-xl font-bold text-white mb-4">Ações Rápidas</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <button
                key={action.name}
                onClick={action.action}
                className="bg-slate-700/50 hover:bg-slate-600/50 border border-slate-600 rounded-lg p-4 text-center transition-colors"
              >
                <div className="text-2xl mb-2">{action.icon}</div>
                <div className="text-white text-sm font-medium">{action.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Tutorial e Ajuda */}
        <div className="bg-slate-800/30 border border-slate-600 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white mb-2">Novo no mundo ninja?</h3>
              <p className="text-gray-300">Aprenda os fundamentos e domine as artes ninja!</p>
            </div>
            <button
              onClick={() => setShowTutorial(true)}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Iniciar Tutorial
            </button>
          </div>
        </div>

        {/* Modal de Tutorial */}
        {showTutorial && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-slate-800 border border-slate-600 rounded-lg p-8 max-w-2xl mx-4">
              <h3 className="text-2xl font-bold text-white mb-4">Bem-vindo ao Mundo Ninja!</h3>
              <div className="space-y-4 text-gray-300 mb-6">
                <p>🥷 <strong>Sobre o Jogo:</strong> Você é um ninja em um mundo de aventuras e batalhas.</p>
                <p>⚔️ <strong>Missões:</strong> Complete missões para ganhar experiência e recompensas.</p>
                <p>🏆 <strong>Torneios:</strong> Compita contra outros jogadores para provar sua força.</p>
                <p>🏘️ <strong>Aldeia:</strong> Desenvolva sua aldeia e fortaleça sua base.</p>
                <p>🤝 <strong>Diplomacia:</strong> Faça alianças ou declare guerras com outras aldeias.</p>
              </div>
              <div className="flex space-x-4">
                <button
                  onClick={() => setShowTutorial(false)}
                  className="flex-1 px-4 py-2 bg-slate-600 text-white rounded hover:bg-slate-700 transition-colors"
                >
                  Fechar
                </button>
                <button
                  onClick={() => {
                    setShowTutorial(false);
                    router.push('/missions');
                  }}
                  className="flex-1 px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
                >
                  Começar!
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}