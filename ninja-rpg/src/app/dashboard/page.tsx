"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { ChevronDown, Plus, Minus, Settings, Users, Sword, Package, User, MessageSquare, Bug, Power, Trophy } from "lucide-react";

type Character = {
  id: string;
  name: string;
  village: string;
  style: string;
  element: string;
  level: number;
  hp: number;
  maxHp: number;
  chakra: number;
  maxChakra: number;
  xp: number;
  maxXp: number;
  avatar_url?: string;
  // atributos detalhados
  forca?: number;
  agilidade?: number;
  inteligencia?: number;
  resistencia?: number;
  pontos_treinamento?: number;
  // especializações
  genjutsu?: number;
  ninjutsu?: number;
  taijutsu?: number;
  shinjutsu?: number;
};

type Mission = {
  id: string;
  title: string;
  objectives: string[];
  progress: { [key: string]: { current: number; total: number } };
};

type ChatMessage = {
  id: string;
  sender: string;
  message: string;
  type: 'system' | 'player';
  color: string;
};

type Skill = {
  id: string;
  name: string;
  icon: string;
  key: string;
  cooldown?: number;
};

export default function DashboardPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [character, setCharacter] = useState<Character | null>(null);
  const [activeTab, setActiveTab] = useState('geral');
  const [chatMessage, setChatMessage] = useState('');
  const go = (path: string) => router.push(path);
  const openSupport = () => {
    // Se tivermos página de suporte futura, redirecionar; por ora usar mailto
    window.open('mailto:support@ninja-rpg.local?subject=Bug%20Report');
  };
  const logout = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.replace('/auth/logout');
    } catch {}
  };
  
  // Mock data for demo
  const [missions] = useState<Mission[]>([
    {
      id: '1',
      title: 'O Pergaminho Perdido',
      objectives: ['Derrote 5 Ninjas Renegados', 'Fale com o Hokage'],
      progress: { 'Derrote 5 Ninjas Renegados': { current: 2, total: 5 } }
    },
    {
      id: '2', 
      title: 'Coleta de Ervas',
      objectives: ['Colete 10 Ervas Medicinais'],
      progress: { 'Colete 10 Ervas Medicinais': { current: 8, total: 10 } }
    }
  ]);
  
  const [chatMessages] = useState<ChatMessage[]>([
    { id: '1', sender: 'Sistema', message: 'Você recebeu 150 XP.', type: 'system', color: 'text-yellow-400' },
    { id: '2', sender: 'Sasuke', message: 'Encontrei o pergaminho!', type: 'player', color: 'text-blue-400' },
    { id: '3', sender: 'Sakura', message: 'Cuidado, mais inimigos se aproximando!', type: 'player', color: 'text-pink-400' },
    { id: '4', sender: 'Kakashi', message: 'Bom trabalho, equipe.', type: 'player', color: 'text-green-400' }
  ]);
  
  const [skills] = useState<Skill[]>([
    { id: '1', name: 'Fireball', icon: '🔥', key: '1' },
    { id: '2', name: 'Water Dragon', icon: '🌊', key: '2' },
    { id: '3', name: 'Shadow Clone', icon: '👥', key: '3' },
    { id: '4', name: 'Healing', icon: '💚', key: '4', cooldown: 30 },
    { id: '5', name: 'Earth Wall', icon: '🪨', key: '5' }
  ]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    (async () => {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        console.error("[dashboard] erro ao obter sessão", sessionError);
      }
      const userId = sessionData?.session?.user?.id;
      if (!userId) {
        router.replace("/auth/login?next=/dashboard");
        return;
      }

      // Consultar personagem em view/tabelas com fallback para suportar diferentes estados de migração
      const sources = [
        // View consolidada traz personagem + estatísticas completas
        { tbl: "v_personagens_completos", select: "id,name,user_id,village,style,element,forca,agilidade,inteligencia,resistencia,vida,chakra,nivel,pontos_treinamento" },
        // Fallback: tabela characters minimal
        { tbl: "characters", select: "id,name,village_id,style_id,element_id,created_at,user_id" }
      ];

      let loaded: any = null;
      let lastErr: any = null;
      for (const s of sources) {
        try {
          const query = supabase
            .from(s.tbl as any)
            .select(s.select as any)
            .limit(1);

          // Algumas views/tabelas podem não expor user_id diretamente; para v_personagens_completos existe user_id.
          const { data, error } = await (s.tbl === "v_personagens_completos"
            ? query.eq("user_id", userId).maybeSingle()
            : query.eq("user_id", userId).maybeSingle());
          if (!error && data) {
            loaded = data;
            break;
          }
          if (error) lastErr = error;
        } catch (e) {
          lastErr = e;
        }
      }

      if (lastErr && !loaded) {
        console.warn("[dashboard] erro ao consultar personagem", lastErr);
      }
      if (!loaded) {
        router.replace("/create-character");
        return;
      }
      // Mapear campos caso venham da view
      const base: Character = {
        id: loaded.id,
        name: loaded.name,
        village: loaded.village ?? String(loaded.village_id ?? ""),
        style: loaded.style ?? String(loaded.style_id ?? ""),
        element: loaded.element ?? String(loaded.element_id ?? ""),
        level: loaded.nivel ?? 1,
        hp: loaded.vida ?? 100,
        maxHp: loaded.vida ?? 100,
        chakra: loaded.chakra ?? 100,
        maxChakra: loaded.chakra ?? 100,
        xp: 0,
        maxXp: 100,
        avatar_url: loaded.avatar_url ?? undefined,
        // atributos detalhados se vierem da view
        forca: loaded.forca ?? undefined,
        agilidade: loaded.agilidade ?? undefined,
        inteligencia: loaded.inteligencia ?? undefined,
        resistencia: loaded.resistencia ?? undefined,
        pontos_treinamento: loaded.pontos_treinamento ?? undefined,
      };

      // Consultar apenas especializações (a view já traz atributos principais)
      try {
        const { data: specs, error: specsError } = await supabase
          .from("estatisticas_ninja")
          .select("genjutsu,ninjutsu,taijutsu,shinjutsu")
          .eq("ninja_id", base.id)
          .maybeSingle();
        if (specsError) {
          console.warn("[dashboard] erro ao carregar especializações", specsError);
        }
        const merged: Character = {
          ...base,
          genjutsu: specs?.genjutsu ?? 0,
          ninjutsu: specs?.ninjutsu ?? 0,
          taijutsu: specs?.taijutsu ?? 0,
          shinjutsu: specs?.shinjutsu ?? 0,
        };
        setCharacter(merged);
      } catch (specCatch) {
        console.warn("[dashboard] exceção ao consultar especializações", specCatch);
        setCharacter(base);
      }
      setReady(true);
    })();
  }, [router]);

  if (!ready || !character) {
    return (
      <div className="relative w-screen h-screen bg-center bg-no-repeat bg-cover" 
           style={{backgroundImage: "url('https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=forest%20background%20with%20tall%20trees%20and%20sunlight%20filtering%20through%20leaves&image_size=landscape_16_9')"}}>
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
          <div className="text-white text-xl">Carregando dashboard ninja...</div>
        </div>
      </div>
    );
  }

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (chatMessage.trim()) {
      setChatMessage('');
    }
  };

  return (
    <div className="relative w-screen h-screen bg-center bg-no-repeat bg-cover overflow-hidden" 
         style={{backgroundImage: "url('https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=forest%20background%20with%20tall%20trees%20and%20sunlight%20filtering%20through%20leaves&image_size=landscape_16_9')"}}>
      {/* Overlay for better HUD readability */}
      <div className="absolute inset-0 bg-black/10"></div>
      
      {/* HUD Container */}
      <div className="relative z-10 w-full h-full p-4 md:p-6 lg:p-8 pointer-events-none">
        <div className="grid grid-cols-3 grid-rows-3 w-full h-full">
          
          {/* Top-Left: Player Status */}
          <div className="col-start-1 row-start-1 pointer-events-auto">
            <div className="flex flex-col gap-4 max-w-sm p-4 rounded-lg bg-black/40 backdrop-blur-sm">
              {/* Profile Header */}
              <div className="flex items-center gap-4">
                <div className="bg-center bg-no-repeat aspect-square bg-cover rounded-full h-16 w-16 min-w-16" 
                     style={{backgroundImage: character.avatar_url || "url('https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=ninja%20avatar%20with%20spiky%20hair%20and%20determined%20expression&image_size=square')"}}></div>
                <div className="flex flex-col">
                  <p className="text-white text-lg font-bold leading-tight tracking-[-0.015em]">{character.name}</p>
                  <p className="text-gray-300 text-sm">Nível {character.level}</p>
                </div>
              </div>
              
              {/* Progress Bars */}
              <div className="flex flex-col gap-3">
                {/* HP Bar */}
                <div className="flex flex-col gap-2">
                  <div className="flex gap-4 justify-between items-center">
                    <p className="text-white text-sm font-medium leading-normal">HP</p>
                  <p className="text-gray-200 text-xs font-normal leading-normal">{character.hp}/{character.maxHp}</p>
                  </div>
                  <div className="rounded-full bg-black/50 h-2.5">
                    <div className="h-2.5 rounded-full bg-[#E53935]" style={{width: `${(character.hp / character.maxHp) * 100}%`}}></div>
                  </div>
                </div>
                
                {/* Chakra Bar */}
                <div className="flex flex-col gap-2">
                  <div className="flex gap-4 justify-between items-center">
                    <p className="text-white text-sm font-medium leading-normal">Chakra</p>
                    <p className="text-gray-200 text-xs font-normal leading-normal">{character.chakra}/{character.maxChakra}</p>
                  </div>
                  <div className="rounded-full bg-black/50 h-2.5">
                    <div className="h-2.5 rounded-full bg-[#1E88E5]" style={{width: `${(character.chakra / character.maxChakra) * 100}%`}}></div>
                  </div>
                </div>
                
                {/* XP Bar */}
                <div className="flex flex-col gap-2">
                  <div className="flex gap-4 justify-between items-center">
                    <p className="text-white text-sm font-medium leading-normal">XP</p>
                    <p className="text-gray-200 text-xs font-normal leading-normal">{character.xp.toLocaleString()}/{character.maxXp.toLocaleString()}</p>
                  </div>
                  <div className="rounded-full bg-black/50 h-2.5">
                    <div className="h-2.5 rounded-full bg-[#FFB300]" style={{width: `${(character.xp / character.maxXp) * 100}%`}}></div>
                  </div>
                </div>
                {/* Detailed Attributes */}
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <p className="text-gray-300 text-xs">Nível: <span className="text-white font-medium">{character.level}</span></p>
                  <p className="text-gray-300 text-xs">Vida: <span className="text-white font-medium">{character.hp}</span></p>
                  <p className="text-gray-300 text-xs">Chakra: <span className="text-white font-medium">{character.chakra}</span></p>
                  <p className="text-gray-300 text-xs">Força: <span className="text-white font-medium">{character.forca ?? '-'}</span></p>
                  <p className="text-gray-300 text-xs">Agilidade: <span className="text-white font-medium">{character.agilidade ?? '-'}</span></p>
                  <p className="text-gray-300 text-xs">Inteligência: <span className="text-white font-medium">{character.inteligencia ?? '-'}</span></p>
                  <p className="text-gray-300 text-xs">Resistência: <span className="text-white font-medium">{character.resistencia ?? '-'}</span></p>
                  <p className="text-gray-300 text-xs">Treinamento: <span className="text-white font-medium">{character.pontos_treinamento ?? '-'}</span></p>
                </div>
                {/* Specializations */}
                <div className="flex flex-col mt-3 gap-1">
                  <p className="text-white text-sm font-medium leading-normal">Especializações</p>
                  <div className="grid grid-cols-4 gap-2">
                    <div className="flex items-center justify-between bg-black/30 rounded px-2 py-1">
                      <span className="text-purple-300 text-xs">Genjutsu</span>
                      <span className="text-white text-xs font-semibold">{character.genjutsu ?? 0}</span>
                    </div>
                    <div className="flex items-center justify-between bg-black/30 rounded px-2 py-1">
                      <span className="text-blue-300 text-xs">Ninjutsu</span>
                      <span className="text-white text-xs font-semibold">{character.ninjutsu ?? 0}</span>
                    </div>
                    <div className="flex items-center justify-between bg-black/30 rounded px-2 py-1">
                      <span className="text-orange-300 text-xs">Taijutsu</span>
                      <span className="text-white text-xs font-semibold">{character.taijutsu ?? 0}</span>
                    </div>
                    <div className="flex items-center justify-between bg-black/30 rounded px-2 py-1">
                      <span className="text-pink-300 text-xs">Shinjutsu</span>
                      <span className="text-white text-xs font-semibold">{character.shinjutsu ?? 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Top-Right: Minimap & Quests */}
          <div className="col-start-3 row-start-1 flex flex-col items-end gap-4 pointer-events-auto">
            {/* Minimap */}
            <div className="w-56 h-56 bg-center bg-no-repeat aspect-square bg-cover rounded-full border-2 border-white/20 shadow-lg" 
                 style={{backgroundImage: "url('https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=circular%20minimap%20showing%20top-down%20view%20of%20forest%20area%20with%20player%20and%20quest%20markers&image_size=square')"}}
                 data-location={character.village}></div>
            
            {/* Quest Tracker */}
            <div className="flex flex-col gap-4 p-4 rounded-lg bg-black/40 backdrop-blur-sm max-w-xs w-full">
              <h3 className="text-lg font-bold text-white border-b border-white/20 pb-2">Missões Ativas</h3>
              <div className="flex flex-col gap-4 text-gray-200 text-sm">
                {missions.map((mission) => (
                  <div key={mission.id} className="flex flex-col">
                    <p className="font-semibold text-white">{mission.title}</p>
                    {mission.objectives.map((objective, idx) => {
                      const progress = mission.progress[objective];
                      const displayText = progress 
                        ? `- ${objective}: ${progress.current}/${progress.total}`
                        : `- ${objective}`;
                      return <p key={idx} className="text-gray-300">{displayText}</p>;
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {/* Bottom-Left: Chat Window */}
          <div className="col-start-1 row-start-3 self-end pointer-events-auto">
            <div className="flex flex-col max-w-md w-full h-64 bg-black/40 backdrop-blur-sm rounded-lg overflow-hidden">
              {/* Chat Tabs */}
              <div className="flex border-b border-white/10 shrink-0">
                {['geral', 'clã', 'grupo'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex flex-col items-center justify-center border-b-[3px] px-4 py-2 ${
                      activeTab === tab 
                        ? 'border-b-white/80' 
                        : 'border-b-transparent'
                    }`}
                  >
                    <p className={`text-sm font-bold leading-normal tracking-[0.015em] ${
                      activeTab === tab ? 'text-white' : 'text-gray-400'
                    }`}>
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </p>
                  </button>
                ))}
              </div>
              
              {/* Chat Messages */}
              <div className="flex-grow p-3 space-y-2 text-sm text-white overflow-y-auto">
                {chatMessages.map((msg) => (
                  <p key={msg.id}>
                    <span className={`font-bold ${msg.color}`}>[{msg.sender}]</span> {msg.message}
                  </p>
                ))}
              </div>
              
              {/* Chat Input */}
              <form onSubmit={handleChatSubmit} className="p-2 border-t border-white/10 shrink-0">
                <input 
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  placeholder="Digite sua mensagem..."
                  className="w-full bg-black/30 text-white border-0 focus:ring-1 focus:ring-white/50 rounded-md text-sm px-3 py-1.5"
                />
              </form>
            </div>
          </div>
          
          {/* Bottom-Right: Action Bar & Menus */}
          <div className="col-start-3 row-start-3 self-end flex flex-col items-end gap-4 pointer-events-auto">
            {/* Action/Shortcut Bar */}
            <div className="grid grid-cols-5 gap-2 p-2 rounded-lg bg-black/40 backdrop-blur-sm">
              {skills.map((skill, index) => (
                <div key={skill.id} className="relative">
                  <div className={`w-14 h-14 bg-black/50 rounded-md border border-white/10 flex items-center justify-center relative bg-cover bg-center ${
                    skill.cooldown ? 'opacity-50' : ''
                  }`}>
                    <span className="text-2xl">{skill.icon}</span>
                    <span className="absolute bottom-1 right-1 text-xs font-bold text-white" style={{textShadow: '1px 1px 2px black'}}>
                      {skill.key}
                    </span>
                  </div>
                </div>
              ))}
              {/* Empty slots */}
              {[...Array(4)].map((_, index) => (
                <div key={`empty-${index}`} className="w-14 h-14 bg-black/50 rounded-md border border-white/10 flex items-center justify-center relative"></div>
              ))}
            </div>
            
            {/* Menu Icons - navegação para páginas antigas */}
            <div className="flex gap-2 p-2 rounded-lg bg-black/40 backdrop-blur-sm">
              {/* Inventário */}
              <button onClick={() => go('/inventory')} title="Inventário" className="w-12 h-12 bg-black/50 rounded-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                <Package className="w-6 h-6" />
              </button>
              {/* Perfil/Personagem */}
              <button onClick={() => go('/character')} title="Personagem" className="w-12 h-12 bg-black/50 rounded-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                <User className="w-6 h-6" />
              </button>
              {/* Chat (mantém foco na aba geral) */}
              <button onClick={() => setActiveTab('geral')} title="Chat" className="w-12 h-12 bg-black/50 rounded-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                <MessageSquare className="w-6 h-6" />
              </button>
              {/* Combate */}
              <button onClick={() => go('/combat')} title="Combate" className="w-12 h-12 bg-black/50 rounded-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                <Sword className="w-6 h-6" />
              </button>
              {/* Torneios */}
              <button onClick={() => go('/tournaments')} title="Torneios" className="w-12 h-12 bg-black/50 rounded-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                <Trophy className="w-6 h-6" />
              </button>
              {/* Configurações */}
              <button onClick={() => go('/settings')} title="Configurações" className="w-12 h-12 bg-black/50 rounded-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                <Settings className="w-6 h-6" />
              </button>
              {/* Reportar Bug */}
              <button onClick={openSupport} title="Reportar Bug" className="w-12 h-12 bg-black/50 rounded-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                <Bug className="w-6 h-6" />
              </button>
              {/* Logout */}
              <button onClick={logout} title="Sair" className="w-12 h-12 bg-black/50 rounded-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                <Power className="w-6 h-6" />
              </button>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}