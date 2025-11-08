"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { Sword, Shield, Zap, Heart, Target, Trophy, User, Bot } from "lucide-react";

interface Character {
  id: string;
  name: string;
  level: number;
  health: number;
  max_health: number;
  chakra: number;
  max_chakra: number;
  attack: number;
  defense: number;
  speed: number;
  element: string;
  style: string;
}

interface BattleLog {
  id: string;
  turn: number;
  attacker: string;
  defender: string;
  action: string;
  damage: number;
  timestamp: string;
}

interface Enemy {
  id: string;
  name: string;
  level: number;
  health: number;
  max_health: number;
  attack: number;
  defense: number;
  element: string;
  reward_exp: number;
  reward_ryo: number;
  speed: number;
  character_id?: string; // PvP: referencia o personagem alvo
}

export default function CombatPage() {
  const router = useRouter();
  const [character, setCharacter] = useState<Character | null>(null);
  const [enemies, setEnemies] = useState<Enemy[]>([]);
  const [battleLog, setBattleLog] = useState<BattleLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pve' | 'pvp' | 'history'>('pve');
  const [selectedEnemy, setSelectedEnemy] = useState<Enemy | null>(null);
  const [isInBattle, setIsInBattle] = useState(false);
  const [showJutsuMenu, setShowJutsuMenu] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [isPlayerTurn, setIsPlayerTurn] = useState<boolean>(true);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadCombatData = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const uid = sessionData?.session?.user?.id;
        setUserId(uid || null);
        if (!uid) {
          router.replace("/auth/login?next=/combat");
          return;
        }

        // Carregar personagem do usuário (dados básicos)
        const { data: charData, error: charError } = await supabase
          .from('characters')
          .select('*')
          .eq('user_id', uid)
          .single();

        if (charError || !charData) {
          router.replace("/create-character");
          return;
        }

        // Carregar possíveis oponentes PvP a partir de characters (exclui o próprio usuário)
        const { data: opponents } = await supabase
          .from('characters')
          .select('id, name, level, element, style')
          .neq('user_id', uid)
          .order('level', { ascending: true })
          .limit(5);

        // Carregar histórico de combates (tabela 'combates')
        const { data: battleData } = await supabase
          .from('combates')
          .select('atacante_id, alvo_id, tipo_ataque, dano, timestamp')
          .or(`atacante_id.eq.${charData.id},alvo_id.eq.${charData.id}`)
          .order('timestamp', { ascending: false })
          .limit(10);

        // Carregar estatísticas do ninja e mapear para o personagem
        const { data: statsData } = await supabase
          .from('estatisticas_ninja')
          .select('vida, nivel, chakra, defesa, velocidade')
          .eq('ninja_id', charData.id)
          .single();

        const maxEnergy = statsData?.nivel ? 100 + statsData.nivel * 10 : (charData.max_health || 100);
        const mappedCharacter: Character = {
          id: charData.id,
          name: charData.name,
          level: statsData?.nivel ?? charData.level ?? 1,
          health: statsData?.vida ?? charData.health ?? 100,
          max_health: maxEnergy,
          chakra: statsData?.chakra ?? charData.chakra ?? 100,
          max_chakra: charData.max_chakra ?? 100,
          attack: charData.attack ?? 10,
          defense: statsData?.defesa ?? charData.defense ?? 5,
          speed: statsData?.velocidade ?? charData.speed ?? 5,
          element: charData.element ?? 'fogo',
          style: charData.style ?? 'ninjutsu',
        };

        setCharacter(mappedCharacter);
        const mappedEnemies: Enemy[] = (opponents || []).map((o) => ({
          id: o.id,
          character_id: o.id,
          name: o.name,
          level: o.level ?? 1,
          health: 100 + (o.level ?? 1) * 10,
          max_health: 100 + (o.level ?? 1) * 10,
          attack: 10 + (o.level ?? 1) * 2,
          defense: 5 + (o.level ?? 1) * 2,
          element: o.element ?? 'fogo',
          reward_exp: 20 + (o.level ?? 1) * 5,
          reward_ryo: 10 + (o.level ?? 1) * 5,
          speed: 5 + (o.level ?? 1) * 2,
        }));
        setEnemies(mappedEnemies);
        const mappedLogs: BattleLog[] = (battleData || []).map((b, idx) => ({
          id: `${b.timestamp}-${idx}`,
          turn: idx + 1,
          attacker: b.atacante_id,
          defender: b.alvo_id,
          action: b.tipo_ataque,
          damage: b.dano,
          timestamp: b.timestamp,
        }));
        setBattleLog(mappedLogs);
      } catch (error) {
        console.error("Erro ao carregar dados de combate:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCombatData();
  }, [router]);

  const getElementColor = (element: string) => {
    switch (element.toLowerCase()) {
      case 'fogo': return 'text-red-400 bg-red-900/30 border-red-700';
      case 'agua': return 'text-blue-400 bg-blue-900/30 border-blue-700';
      case 'terra': return 'text-yellow-600 bg-yellow-900/30 border-yellow-700';
      case 'ar': return 'text-green-400 bg-green-900/30 border-green-700';
      case 'raio': return 'text-yellow-400 bg-yellow-900/30 border-yellow-700';
      default: return 'text-purple-400 bg-purple-900/30 border-purple-700';
    }
  };

  const startBattle = (enemy: Enemy) => {
    setSelectedEnemy(enemy);
    setIsInBattle(true);
    const playerGoesFirst = (character?.speed ?? 5) >= (enemy.speed ?? 5);
    setIsPlayerTurn(playerGoesFirst);
    if (!playerGoesFirst) {
      setTimeout(() => enemyTurn(enemy), 600);
    }
  };

  const performAttack = async (
    attackType: 'basic' | 'special' | 'ultimate',
    opts?: { chakraCost?: number; powerOverride?: number; attackTypeOverride?: 'ninjutsu' | 'genjutsu' }
  ) => {
    if (!character || !selectedEnemy || !userId) return;
    if (!isInBattle) return;
    if (!isPlayerTurn) {
      setBattleLog(prev => [{
        id: Date.now().toString(),
        turn: prev.length + 1,
        attacker: character.name,
        defender: selectedEnemy.name,
        action: 'aguarde-turno',
        damage: 0,
        timestamp: new Date().toISOString(),
      }, ...prev]);
      return;
    }

    // Mapear tipo de ataque para API
    const typeMap: Record<typeof attackType, 'physical' | 'ninjutsu' | 'genjutsu' | 'taijutsu'> = {
      basic: 'physical',
      special: 'ninjutsu',
      ultimate: 'genjutsu',
    };
    const power = opts?.powerOverride ?? (attackType === 'basic' ? Math.max(10, character.attack) : attackType === 'special' ? 20 : 30);
    const targetId = selectedEnemy.character_id;
    if (!targetId) return;

    try {
      const res = await fetch('/api/combat/attack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
        },
        body: JSON.stringify({
          targetId,
          attackType: opts?.attackTypeOverride ?? typeMap[attackType],
          power,
          chakraCost: opts?.chakraCost,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBattleLog(prev => [{
          id: Date.now().toString(),
          turn: prev.length + 1,
          attacker: character.name,
          defender: selectedEnemy.name,
          action: `${attackType}-falha`,
          damage: 0,
          timestamp: new Date().toISOString(),
        }, ...prev]);
        return;
      }

      const damage: number = json.data.damage;
      const hit: boolean = json.data.hit;
      const critical: boolean = json.data.critical;
      // Atualizar HP do inimigo localmente
      if (hit) {
        setSelectedEnemy(prev => prev ? { ...prev, health: Math.max(0, prev.health - damage) } : prev);
      }
      // Registrar log
      setBattleLog(prev => [{
        id: json.data.attackId,
        turn: prev.length + 1,
        attacker: character.name,
        defender: selectedEnemy.name,
        action: hit ? `${(opts?.attackTypeOverride ?? typeMap[attackType])}${critical ? '-crit' : ''}` : 'miss',
        damage,
        timestamp: json.data.timestamp,
      }, ...prev]);

      // Atualizar energia/vida do jogador após ataque
      const supabase = createSupabaseBrowserClient();
      const { data: statsData } = await supabase
        .from('estatisticas_ninja')
        .select('vida, nivel, chakra')
        .eq('ninja_id', character.id)
        .single();
      if (statsData) {
        setCharacter(prev => prev ? { ...prev, health: statsData.vida, level: statsData.nivel, chakra: statsData.chakra } : prev);
      }

      // Verificar fim da batalha
      if (hit && (selectedEnemy.health - damage) <= 0) {
        setIsInBattle(false);
      } else {
        setIsPlayerTurn(false);
        setTimeout(() => enemyTurn(selectedEnemy), 600);
      }
    } catch (e) {
      console.error('Erro ao executar ataque:', e);
    }
  };

  const enemyTurn = async (enemy: Enemy) => {
    if (!character || !enemy || !userId) return;
    try {
      const enemyAttackType: 'physical' | 'ninjutsu' = Math.random() < 0.5 ? 'physical' : 'ninjutsu';
      const power = Math.max(8, enemy.attack);
      const res = await fetch('/api/combat/enemy-attack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
        },
        body: JSON.stringify({ enemyId: enemy.character_id || enemy.id, attackType: enemyAttackType, power }),
      });
      const json = await res.json();
      const damage: number = json?.data?.damage ?? 0;
      const hit: boolean = json?.data?.hit ?? false;
      const critical: boolean = json?.data?.critical ?? false;

      if (hit) {
        setCharacter(prev => prev ? { ...prev, health: Math.max(0, prev.health - damage) } : prev);
      }
      setBattleLog(prev => [{
        id: json?.data?.attackId ?? Date.now().toString(),
        turn: prev.length + 1,
        attacker: enemy.name,
        defender: character!.name,
        action: hit ? `${enemyAttackType}${critical ? '-crit' : ''}` : 'miss',
        damage,
        timestamp: json?.data?.timestamp ?? new Date().toISOString(),
      }, ...prev]);

      if (hit && (character.health - damage) <= 0) {
        setIsInBattle(false);
      } else {
        setIsPlayerTurn(true);
      }
    } catch (e) {
      console.error('Erro no turno do inimigo:', e);
      setIsPlayerTurn(true);
    }
  };

  // Integração: restaurar energia/vida via API route
  const restoreEnergy = async (type: 'natural' | 'item' | 'skill' | 'rest' = 'rest') => {
    try {
      if (!userId) return;
      const res = await fetch('/api/combat/energy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
          'x-character-id': character?.id || '',
        },
        body: JSON.stringify({ type }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setBattleLog(prev => [{
          id: Date.now().toString(),
          turn: prev.length + 1,
          attacker: 'Sistema',
          defender: character?.name || 'Jogador',
          action: 'restaurar-energia-falha',
          damage: 0,
          timestamp: new Date().toISOString(),
        }, ...prev]);
        return;
      }

      // Atualizar vida local com o valor retornado
      setCharacter(prev => prev ? { ...prev, health: json.data.newEnergy, max_health: json.data.maxEnergy } : prev);
      setBattleLog(prev => [{
        id: Date.now().toString(),
        turn: prev.length + 1,
        attacker: character?.name || 'Jogador',
        defender: 'Sistema',
        action: `descanso-${type}`,
        damage: 0,
        timestamp: new Date().toISOString(),
      }, ...prev]);
    } catch (e) {
      console.error('Erro ao restaurar energia:', e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#221410] flex items-center justify-center">
        <div className="text-[#f45925] text-xl">Carregando sistema de combate...</div>
      </div>
    );
  }

  if (!character) {
    return null;
  }

  const healthPercent = Math.min(100, Math.max(0, (character.health / Math.max(character.max_health || 1, 1)) * 100));
  const chakraPercent = Math.min(100, Math.max(0, (character.chakra / Math.max(character.max_chakra || 1, 1)) * 100));

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden">
      {/* Background Battle Scene */}
      <div className="absolute inset-0 z-0">
        <div
          className="h-full w-full bg-center bg-no-repeat bg-cover"
          style={{
            backgroundImage:
              "url('https://lh3.googleusercontent.com/aida-public/AB6AXuBr9T_GiauKTKlQv8qiUMerJMj_7ao33iJRQLoxS6Gm85O06o7ce0ZkbmYsj_zZ86L2t6AhRTwblrtUgD3gn7S8Z4II-6omBpXK_U4iqjDSa4rzT_qp1A4kAdE0Gl1oOFpd2Qs8jb0DgFc3QdKMo2bxa_yHmblpnIuCMiBhVsv8NsM72-ysiR3nY_B56laYfU3XKmhezqN_5be45SSpCBEaNDhLk2kKPFyapvApqOgsWgMaQovRPvdKRHTyd5Jz1dpSc4KGyi9ROPA')",
            filter: "brightness(0.6)",
          }}
        />
      </div>

      {/* Main UI Container */}
      <div className="relative z-10 flex h-full w-full flex-col p-4 md:p-6 lg:p-8">
        {/* Turn Order Timeline (Top) */}
        <div className="flex-shrink-0">
          <div className="mx-auto flex max-w-2xl items-center justify-center gap-2 rounded-lg bg-black/30 p-2 backdrop-blur-sm">
            <p className="text-sm font-bold text-[#f45925] mr-2 whitespace-nowrap">TURNOS:</p>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#f45925] bg-[#221410] ring-2 ring-[#f45925]/50">
                <User className="text-[#f45925] w-6 h-6" />
              </div>
              <div
                className="h-10 w-10 rounded-full bg-[#221410]/80 bg-cover bg-center"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDDu2ivE8K1devGk4z8ueG3OznLivKz79NlAHSgB-oCL-EHI5yiEADWihmIuZq9Oxu4KV1oIQBCM1stuD1hbX4LlCZ8KQSJIrFadecqjnY1PMD0LGgg42mgXSZ52t7M-mT_faWkyom9wy9xDnzchVCTao8fitbQmYr9WpBT3OwUVabFSjz_wCZeT5zsabFRrqm5C443bwn58RcWmZH5WZDF89yD1nks-KTiOjif9imh4c3Ko4DLREQiEVE_zoPSLzZbau2_2om4swg')",
                }}
              />
              <div
                className="h-10 w-10 rounded-full bg-[#221410]/80 bg-cover bg-center"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDQiljRLAYBYxmbKvFNDLyUq3k7eyVhD-R_cX5aQpPDeNOMcK8C8ALmBbXgrLWnXylWMMVOUFFqt4lqFHVdlqS6kv3N_EzV0awfVIFOAf3HV4yklHq8o0mGuNTsuax6XSNUeS3yZKnj8k_WVtFPXgw2jjA8sEfLJzRtrpRDEz-C_1C1LQmUoUDrKLX9ZQ7Vs4GdEr1DXmIOo788jWYOkinoy7D8XB1kRlV7qgyUitaBQ_O5zN0uMMhRVKTvhDoLA5XWOkUvogL700g')",
                }}
              />
            </div>
          </div>
        </div>

        {/* Main Battle Area */}
        <div className="flex flex-1 items-end justify-between px-4 sm:px-8 md:px-16">
          {/* Player & Party Side (Left) */}
          <div className="flex flex-col items-center gap-12">
            <div className="flex -space-x-16">
              {/* Ally Character */}
              <div className="flex flex-col items-center gap-2 opacity-80">
                <div
                  className="w-full bg-center bg-no-repeat bg-cover aspect-[3/4] h-64 rounded-none"
                  style={{
                    backgroundImage:
                      "url('https://lh3.googleusercontent.com/aida-public/AB6AXuA8s2mbiAKX4OkMTqBekMdFUf2dNMWXbNHe3mLD422squUgNOKNxAsE6qC-owND4SiHru589d85OAb3L1X0lgg88r0lsZ-PC05ucElohKv3uy5b3AiMIfl2PwmkEERUHoDR4fqJfV3xT1TKK41fXAelfcZJDBxlGCuel5_p9jGdqz5jWBAN2fk7w_r3XP8uSR2qlutFWZ-YtUvGk2BG9Ybg4qhnjiTqnNorMITAVIQQe_169ocoCTcslt-tpJAyC0Hl14chBEWjkt4')",
                  }}
                />
                <div className="w-48">
                  <div className="flex flex-col gap-2 p-2 rounded-lg bg-black/30 backdrop-blur-sm">
                    <div className="flex gap-4 justify-between">
                      <p className="text-white text-base font-medium leading-normal">{character.name}</p>
                      <p className="text-white text-sm font-normal leading-normal">100%</p>
                    </div>
                    <div className="rounded bg-[#54413b]">
                      <div className="h-2 rounded bg-green-500" style={{ width: '100%' }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Player Character */}
              <div className="flex flex-col items-center gap-2 z-10 scale-110">
                <div
                  className="w-full bg-center bg-no-repeat bg-cover aspect-[3/4] h-72 rounded-none"
                  style={{
                    backgroundImage:
                      "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDrspukzlafPYvsTSv0CY7beTGr7U_teWulVPal3J2M3eZx9Vx1TvIxyU31bTuV4VgDadlJZ-PpQlycBR1swCAa16nJJaN_8G5GQZBcLInq1HLy8oLaUecjC-uVYRoRUj7ECI6FYPa2M3DramzVJ06_iagS13FojoBybv85Q1Tdqw7B736Yb6DiD69Zu1yJCSVtkrPTGP_YKHCOyGWL7jzt9a0mX5p_3UfA1TeZx5Wo10VkCNTh6A5rk2wRDYK4v67YQccL6P9bSFc')",
                  }}
                />
                <div className="w-48">
                  <div className="flex flex-col gap-2 p-2 rounded-lg bg-black/30 backdrop-blur-sm">
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-4 justify-between">
                        <p className="text-white text-base font-medium leading-normal">{character.name} - HP</p>
                        <p className="text-white text-sm font-normal leading-normal">{Math.round(healthPercent)}%</p>
                      </div>
                      <div className="rounded bg-[#54413b]">
                        <div className="h-2 rounded bg-red-500" style={{ width: `${healthPercent}%` }} />
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-4 justify-between">
                        <p className="text-white text-base font-medium leading-normal">Chakra</p>
                        <p className="text-white text-sm font-normal leading-normal">{Math.round(chakraPercent)}%</p>
                      </div>
                      <div className="rounded bg-[#54413b]">
                        <div className="h-2 rounded bg-blue-500" style={{ width: `${chakraPercent}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Enemy Side (Right) */}
          <div className="flex flex-col items-center gap-12">
            <div className="flex -space-x-12">
              {/* Enemy 1 */}
              <div className="flex flex-col items-center gap-2">
                <div
                  className="w-full bg-center bg-no-repeat bg-cover aspect-[3/4] h-64 rounded-none"
                  style={{
                    backgroundImage:
                      "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAUqHcGv4fTUELWssszDCP3su0wDsbGuGE-MN6ZUrzYRGOpNM-VQSNP7rEHLVYgWRf_h-esSsdCPSaBy3lHMM4FD35DX4o8tRPACV5Os795Fl2rTUTnu5GPlUdm0iKFRHQzloqaulKqIoAMQDEz5jq04dDszXdb3JVyA7bEQA4fSceDYkUd1Kic57goOyvIUIy6AUQiUkStnMVBaatDoi0IdjG5ezQX2nDxehuhoFqEr2u86IjTYfLgVDSmLrNtRlkN1tbMSHsuVzE')",
                  }}
                />
                <div className="w-48">
                  <div className="flex flex-col gap-2 p-2 rounded-lg bg-black/30 backdrop-blur-sm">
                    <div className="flex gap-4 justify-between">
                      <p className="text-white text-base font-medium leading-normal">{selectedEnemy?.name || enemies[0]?.name || 'Rogue Ninja'}</p>
                      <p className="text-white text-sm font-normal leading-normal">{selectedEnemy ? Math.round((selectedEnemy.health / Math.max(selectedEnemy.max_health || 1, 1)) * 100) : 65}%</p>
                    </div>
                    <div className="rounded bg-[#54413b]">
                      <div
                        className="h-2 rounded bg-red-500"
                        style={{
                          width: `${selectedEnemy ? Math.min(100, (selectedEnemy.health / Math.max(selectedEnemy.max_health || 1, 1)) * 100) : 65}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Enemy 2 */}
              <div className="flex flex-col items-center gap-2 mt-12">
                <div
                  className="w-full bg-center bg-no-repeat bg-cover aspect-[3/4] h-64 rounded-none"
                  style={{
                    backgroundImage:
                      "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD_gOTmA4aiuQkXH32bYJBTs7TBd5x748QDzY_ynqrjgSSDcSXATyrq5B4W9j9qBmRQLB-UIXuK0g4ArKGCjZdrxBuYz4bImhex8D2Y2Bl_xTvKOYUF7ZpqYAIuIDSnPtZfKoFWbNn-HBtWbMq1HgpYnZvztgfmelwUpKrkYTli1qM9uvMcsWFF8SBTJYMxDouKC9LUHED0FEFdJRQs4decoCAw2yNonfudJCruWdjvVGJLrdLgDN9M1xVVaFgrH-zXNRB76XY5Qgc')",
                  }}
                />
                <div className="w-48">
                  <div className="flex flex-col gap-2 p-2 rounded-lg bg-black/30 backdrop-blur-sm">
                    <div className="flex gap-4 justify-between">
                      <p className="text-white text-base font-medium leading-normal">{enemies[1]?.name || 'Masked Assassin'}</p>
                      <p className="text-white text-sm font-normal leading-normal">70%</p>
                    </div>
                    <div className="rounded bg-[#54413b]">
                      <div className="h-2 rounded bg-red-500" style={{ width: '70%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Menu (Bottom) */}
        <div className="relative flex h-48 flex-shrink-0 items-end justify-center">
          {/* Jutsu Sub-menu (Contextual) */}
          {showJutsuMenu && (
            <div className="absolute bottom-28 flex gap-4">
              <button
                onClick={() => performAttack('special', { chakraCost: 20, powerOverride: 22, attackTypeOverride: 'ninjutsu' })}
                className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-[#f45925]/50 bg-[#221410]/70 p-3 text-center text-white backdrop-blur-sm transition hover:bg-[#f45925] hover:border-[#f45925]"
              >
                <Zap className="text-3xl" />
                <p className="text-sm font-semibold">Lightning Blade</p>
                <p className="text-xs text-blue-400">CP: 20</p>
              </button>
              <button
                onClick={() => performAttack('special', { chakraCost: 15, powerOverride: 18, attackTypeOverride: 'ninjutsu' })}
                className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-[#f45925]/50 bg-[#221410]/70 p-3 text-center text-white backdrop-blur-sm transition hover:bg-[#f45925] hover:border-[#f45925]"
              >
                <Target className="text-3xl" />
                <p className="text-sm font-semibold">Fire Ball</p>
                <p className="text-xs text-blue-400">CP: 15</p>
              </button>
              <button
                onClick={() => performAttack('ultimate', { chakraCost: 25, powerOverride: 26, attackTypeOverride: 'genjutsu' })}
                className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-[#f45925]/50 bg-[#221410]/70 p-3 text-center text-white backdrop-blur-sm transition hover:bg-[#f45925] hover:border-[#f45925]"
              >
                <Shield className="text-3xl" />
                <p className="text-sm font-semibold">Shadow Clone</p>
                <p className="text-xs text-blue-400">CP: 25</p>
              </button>
            </div>
          )}

          {/* Fan-shaped Main Menu */}
          <div className="flex items-end justify-center">
            <button
              onClick={() => performAttack('basic')}
              className="fan-menu-item relative flex -mr-4 flex-col items-center gap-2 rounded-t-lg bg-slate-800/80 px-6 py-3 backdrop-blur-sm hover:bg-[#f45925]"
              style={{ transform: 'rotate(-15deg)' }}
            >
              <Sword className="text-3xl" />
              <span className="font-bold">Ataque</span>
            </button>
            <button
              onClick={() => setShowJutsuMenu((s) => !s)}
              className="fan-menu-item relative z-[5] flex flex-col items-center gap-2 rounded-t-xl bg-[#f45925] px-8 py-4 backdrop-blur-sm"
              style={{ transform: 'translateY(-10px) scale(1.05)' }}
            >
              <Zap className="text-3xl" />
              <span className="font-bold">Jutsu</span>
            </button>
            <button
              onClick={async () => {
                try {
                  const supabase = createSupabaseBrowserClient();
                  const { data: item } = await supabase
                    .from('items')
                    .select('id')
                    .eq('icon', 'scroll_heal')
                    .single();
                  if (!item?.id || !userId || !character) return;
                  const res = await fetch('/api/inventory/use-item', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'x-user-id': userId,
                      'x-character-id': character.id,
                    },
                    body: JSON.stringify({ itemId: item.id, characterId: character.id }),
                  });
                  const json = await res.json();
                  if (json?.success) {
                    setCharacter(prev => prev ? { ...prev, health: json.data.newVida } : prev);
                    setBattleLog(prev => [{
                      id: Date.now().toString(),
                      turn: prev.length + 1,
                      attacker: character.name,
                      defender: 'Sistema',
                      action: 'usar-consumivel',
                      damage: 0,
                      timestamp: new Date().toISOString(),
                    }, ...prev]);
                  }
                } catch (err) {
                  console.error('Erro ao usar item:', err);
                }
              }}
              className="fan-menu-item relative flex -ml-4 flex-col items-center gap-2 rounded-t-lg bg-slate-800/80 px-6 py-3 backdrop-blur-sm hover:bg-[#f45925]"
              style={{ transform: 'rotate(15deg)' }}
            >
              <Heart className="text-3xl" />
              <span className="font-bold">Itens</span>
            </button>
            {/* Ação de descanso/recuperação */}
            <button
              onClick={() => restoreEnergy('rest')}
              className="ml-6 px-4 py-2 rounded-lg bg-[#54413b] text-white hover:bg-[#6a524a]"
            >
              Descansar
            </button>
          </div>

          {/* Combat Log (Bottom Right) */}
          <div className="absolute bottom-4 right-4 h-32 w-64 rounded-lg bg-black/30 p-2 text-sm text-gray-300 backdrop-blur-sm overflow-y-auto">
            {battleLog.length === 0 && (
              <>
                <p>
                  <span className="text-[#f45925]">{character.name}</span> está pronto para lutar!
                </p>
                {!isInBattle && (
                  <p>
                    Selecione um inimigo para iniciar a batalha.
                    {enemies.length > 0 && (
                      <button
                        className="ml-2 underline text-white"
                        onClick={() => startBattle(enemies[0])}
                      >
                        Batalhar agora
                      </button>
                    )}
                  </p>
                )}
              </>
            )}
            {battleLog.map((log) => (
              <p key={log.id}>
                <span className="text-[#f45925]">{log.attacker}</span> usou{' '}
                <span className="text-blue-400">{log.action}</span> contra{' '}
                <span className="text-red-500">{log.defender}</span> causando {log.damage} de dano.
              </p>
            ))}
          </div>
        </div>

        {/* Header / Navigation */}
        <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-[#f45925] text-white rounded-lg hover:bg-[#f45925]/90 transition-colors"
          >
            Voltar ao Menu
          </button>
          {!isInBattle && enemies.length > 0 && (
            <button
              onClick={() => startBattle(enemies[0])}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Iniciar Batalha
            </button>
          )}
        </div>
      </div>
    </div>
  );
}