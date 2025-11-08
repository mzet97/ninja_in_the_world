'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase';
import { 
  Home, 
  User, 
  Sword, 
  Shield, 
  Package, 
  Settings,
  LogOut,
  BookOpen,
  Map,
  Users,
  Store,
  Flame,
  Droplets,
  Bolt,
  Dumbbell,
  Activity,
  Book,
  Group
} from 'lucide-react';

interface InventoryItem {
  id: string;
  name: string;
  description: string;
  type: 'weapon' | 'armor' | 'consumable' | 'material';
  quantity: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  element?: 'fire' | 'water' | 'lightning' | 'wind' | 'earth';
  icon: string;
}

interface SkillNode {
  id: string;
  name: string;
  description: string;
  element: 'fire' | 'water' | 'lightning' | 'wind' | 'earth' | 'taijutsu';
  unlocked: boolean;
  cost: number;
  damage: number;
  cooldown: number;
  icon: string;
}

export default function InventoryPage() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<'all' | 'weapon' | 'armor' | 'consumable' | 'material'>('all');
  const [selectedSkill, setSelectedSkill] = useState<SkillNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [skillNodes, setSkillNodes] = useState<SkillNode[]>([]);
  const [characterName, setCharacterName] = useState<string>('');

  // Mappers para tipos/raridades do banco -> UI
  const mapTipo = (tipo?: string): 'weapon' | 'armor' | 'consumable' | 'material' => {
    const t = (tipo || '').toLowerCase();
    if (['arma', 'weapon'].includes(t)) return 'weapon';
    if (['armadura', 'armor'].includes(t)) return 'armor';
    if (['consumivel', 'consumível', 'consumable'].includes(t)) return 'consumable';
    return 'material';
  };

  const mapRaridade = (raridade?: string): 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' => {
    const r = (raridade || '').toLowerCase();
    if (['comum', 'common'].includes(r)) return 'common';
    if (['incomum', 'uncommon'].includes(r)) return 'uncommon';
    if (['raro', 'rare'].includes(r)) return 'rare';
    if (['epico', 'épico', 'epic'].includes(r)) return 'epic';
    if (['lendario', 'lendário', 'legendary'].includes(r)) return 'legendary';
    return 'common';
  };

  const defaultIconForType = (type: 'weapon' | 'armor' | 'consumable' | 'material') => {
    switch (type) {
      case 'weapon':
        return 'https://lh3.googleusercontent.com/aida-public/AB6AXuCGauR_gjLEy4hIoNV2CiZpF-8D9ghdb1_7wVCbsggTBrJ4tF5pjxxu_Ij3fE0hM1uZnVtZhosDctzzX6-X2ceuFbZIaKru_ISaNqGMQtTEfb2ZH4pjJIuA_rbrffgH3vVYA5zgEzMwdqrmtkOoUi8eZZ8OGpRrCqUPKCLMY3FsLSeF_U7SswNgcj2TH024pgs8lVAEr2g7UiTtuXZ3iSlVQUjN4AoLdhyeG_YkXGqH8Eg_ddPIV_Qs9oQ_-sE06REDTVjgCKnuLbY';
      case 'consumable':
        return 'https://lh3.googleusercontent.com/aida-public/AB6AXuB5kjeQt_q4WjDjgQx6rGAdD00Y6bCcMH-rXdqjOAVetHetr6WQRLvizeXizOjZHPwhZARSAwoasFqEIV0rJlroJZSGYHPkc-Ssczjxfwbk8bTdoq1OdTxk0Lljdalxx6bWPiqgZjQVcOKq1GqUDnl5-H-9j4rX4jm54cMOyoipz-4fXJ2xHtHmQRWwm35516HHBche1N2jfL7CX0pwmKPsn4xVtvoT5XV9bcbGaRLNgrHImebjimg8xAsXoyElfTVeaN-g0cLuLho';
      case 'armor':
        return 'https://lh3.googleusercontent.com/aida-public/AB6AXuB8wJd21fCvm0YuGkDqzimP9pF6ZjrMCdCfiswQxX_CHN4w10ERj_f3I6fDALSdfoj-h1b3WNZlKqHZ5G_boOkRznk94Dns0NPmo0_-rTnKqvhMeULhYV0NeM_sNZiyl7HdhSYDxIdQ618N9LazF55HsGzMON4TFuuh9t_REBsZmHC2hfeq3zs_14XP15bred0vXA9w8_T58RREpgSAUxzsL8Ifjx3ZwVPZ-20JWerCUcRTpVnS5VTzC4aThkXDD6cifLC-_bH4TN4';
      default:
        return 'https://lh3.googleusercontent.com/aida-public/AB6AXuA1K9EdV1V716PcG_JltRuvd7MkraTOk-lPOaAWL_VC9WQcoqEi8GU9aSJzIxLLPtmrbDPhFJO8fycb3CuXUCVkeH0NXRnCynZ_B3zgL2YuhYDXK3a4gkaka12MbG2QqNL9rEFUAyPJvfQYiFnDsVsM21Audg84P2HMz3WEhxeu37CR8RYidyoOGnoEB1XCVMBbaWqe_FIgRKZ2-Sq3aHT-O6HUcTG1sL0PJDQRRfdSi2Mbw9Mwuru77ZK0PUC1IheCU3POqGO9VtE';
    }
  };

  // Fallback de skills caso não existam no banco
  const fallbackSkills: SkillNode[] = [
    {
      id: '1',
      name: 'Katon: Goukakyuu no Jutsu',
      description: 'O usuário amassa seu chakra dentro do corpo e o converte em fogo, liberando-o da boca como uma esfera massiva de chamas.',
      element: 'fire',
      unlocked: true,
      cost: 50,
      damage: 120,
      cooldown: 5,
      icon: '🔥'
    },
    {
      id: '2',
      name: 'Suiton: Suigadan',
      description: 'Técnica de água que cria projéteis afiados.',
      element: 'water',
      unlocked: true,
      cost: 45,
      damage: 100,
      cooldown: 4,
      icon: '💧'
    },
    {
      id: '3',
      name: 'Raiton: Gian',
      description: 'Técnica de relâmpago poderosa.',
      element: 'lightning',
      unlocked: false,
      cost: 60,
      damage: 150,
      cooldown: 6,
      icon: '⚡'
    },
    {
      id: '4',
      name: 'Taijutsu Avançado',
      description: 'Técnicas de combate corpo a corpo.',
      element: 'taijutsu',
      unlocked: true,
      cost: 30,
      damage: 80,
      cooldown: 3,
      icon: '🥋'
    }
  ];

  // Carregar dados reais do Supabase
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const loadData = async () => {
      try {
        setLoading(true);
        setErrorMsg(null);

        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        if (!userId) {
          router.replace('/auth/login?next=/inventory');
          return;
        }

        // Carregar personagem
        const { data: charData, error: charError } = await supabase
          .from('characters')
          .select('*')
          .eq('user_id', userId)
          .single();

        if (charError || !charData) {
          setErrorMsg(charError?.message || 'Personagem não encontrado.');
          router.replace('/create-character');
          return;
        }

        setCharacterName(charData.name || 'Meu Ninja');

        // Carregar inventário do personagem com join nos items
        const { data: invData, error: invError } = await supabase
          .from('inventario')
          .select('id,item_id,quantidade,items (nome,descricao,tipo,raridade,icon)')
          .eq('character_id', charData.id);

        if (invError) {
          throw invError;
        }

        const mappedItems: InventoryItem[] = (invData || []).map((row: any) => {
          const type = mapTipo(row?.items?.tipo);
          const rarity = mapRaridade(row?.items?.raridade);
          const icon = row?.items?.icon || defaultIconForType(type);
          return {
            id: String(row.id),
            name: row?.items?.nome || 'Item',
            description: row?.items?.descricao || '',
            type,
            quantity: Number(row?.quantidade || 1),
            rarity,
            element: undefined,
            icon,
          };
        });
        setItems(mappedItems);

        // Tentar carregar skills do banco
        let loadedSkills: SkillNode[] = [];
        const { data: skillsData, error: skillsError } = await supabase
          .from('skills')
          .select('*')
          .limit(10);

        if (!skillsError && Array.isArray(skillsData) && skillsData.length > 0) {
          loadedSkills = skillsData.map((s: any) => {
            const tipo = (s?.tipo || '').toLowerCase();
            const elemento = (s?.elemento || '').toLowerCase();
            const toElement = () => {
              if (['fogo', 'fire'].includes(elemento)) return 'fire';
              if (['agua', 'água', 'water'].includes(elemento)) return 'water';
              if (['raio', 'lightning'].includes(elemento)) return 'lightning';
              if (['vento', 'wind'].includes(elemento)) return 'wind';
              if (['terra', 'earth'].includes(elemento)) return 'earth';
              if (['taijutsu'].includes(tipo)) return 'taijutsu';
              return 'fire';
            };

            return {
              id: String(s.id),
              name: s.nome || 'Habilidade',
              description: s.descricao || '',
              element: toElement() as SkillNode['element'],
              unlocked: Boolean(s?.desbloqueado ?? true),
              cost: Number(s?.custo ?? 30),
              damage: Number(s?.dano ?? 80),
              cooldown: Number(s?.cooldown ?? 3),
              icon: '🔥',
            } as SkillNode;
          });
        } else {
          // Fallback seguro
          loadedSkills = fallbackSkills;
        }
        setSkillNodes(loadedSkills);

        // Selecionar um jutsu padrão
        setSelectedSkill((prev) => prev || loadedSkills[0] || null);
      } catch (err) {
        console.error('Erro ao carregar inventário/jutsus:', err);
        setErrorMsg((err as Error)?.message || 'Falha ao carregar dados do inventário/jutsus.');
        // Fallback mínimo para não quebrar a UI
        if (items.length === 0) {
          setItems([]);
        }
        if (skillNodes.length === 0) {
          setSkillNodes(fallbackSkills);
          setSelectedSkill(fallbackSkills[0]);
        }
      } finally {
        setLoading(false);
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const filteredItems = items.filter(item => 
    activeFilter === 'all' || item.type === activeFilter
  );

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'border-gray-400';
      case 'uncommon': return 'border-green-400';
      case 'rare': return 'border-blue-400';
      case 'epic': return 'border-purple-400';
      case 'legendary': return 'border-yellow-400';
      default: return 'border-gray-400';
    }
  };

  const getElementColor = (element: string) => {
    switch (element) {
      case 'fire': return 'text-red-400';
      case 'water': return 'text-blue-400';
      case 'lightning': return 'text-yellow-400';
      case 'wind': return 'text-green-400';
      case 'earth': return 'text-amber-600';
      case 'taijutsu': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  const getSkillIcon = (element: string) => {
    switch (element) {
      case 'fire': return <Flame className="w-8 h-8 text-red-400" />;
      case 'water': return <Droplets className="w-8 h-8 text-blue-400" />;
      case 'lightning': return <Bolt className="w-8 h-8 text-yellow-400" />;
      case 'taijutsu': return <Dumbbell className="w-8 h-8 text-green-400" />;
      default: return <Flame className="w-8 h-8 text-gray-400" />;
    }
  };

  const emptySlots = Array(32).fill(null);

  return (
    <div className="flex h-screen w-full bg-background-light dark:bg-background-dark">
      {/* SideNavBar */}
      <aside className="flex-shrink-0 w-64 bg-surface-dark/50 border-r border-border-dark">
        <div className="flex h-full flex-col justify-between p-4">
          <div className="flex flex-col gap-4">
            {/* User Profile */}
            <div className="flex items-center gap-3 p-2">
              <div className="relative">
                <div
                  className="w-12 h-12 rounded-full bg-center bg-no-repeat bg-cover"
                  style={{
                    backgroundImage:
                      'url("https://lh3.googleusercontent.com/aida-public/AB6AXuAIC_3nyz3ONNSLPsqxk3gPp6HVgh1ZommLNrAoi23qmsV2DWvwPobThPBm1T5uWtmuyHumYpWf04yvHUSIXj41iv9_o7JjTFzNKZhwTaV3iN14a_RYh-Dnvj3g-FJwcg9QcmFsJwNVv_P7AjejgCvUherjkwVFhs7mQIWpwxWA8TGR8G7Ar7uEkZZzYG7wL5Fyxiws8yrr9xDgSdKIdHDnYxivG62IzSD5a40TTZ-xavxQccd16izgXpe35z7U7ngyr16DVEK-MJc")',
                  }}
                  data-alt="Avatar of a ninja character"
                ></div>
                <span className="absolute bottom-0 right-0 block h-3.5 w-3.5 rounded-full border-2 border-surface-dark bg-green-500"></span>
              </div>
              <div className="flex flex-col">
                <h1 className="text-white text-base font-bold leading-normal">{characterName || 'Meu Ninja'}</h1>
                <p className="text-text-muted-dark text-sm font-normal leading-normal">Inventário</p>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex flex-col gap-2 mt-4">
              <button 
                onClick={() => router.push('/inventory')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg bg-border-dark text-white transition-colors duration-200"
              >
                <Package className="w-5 h-5" />
                <p className="text-sm font-medium leading-normal">Inventário</p>
              </button>
              <button 
                onClick={() => router.push('/skills')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-border-dark/50 text-text-muted-dark hover:text-white transition-colors duration-200"
              >
                <Book className="w-5 h-5" />
                <p className="text-sm font-medium leading-normal">Habilidades</p>
              </button>
              <button 
                onClick={() => router.push('/missions')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-border-dark/50 text-text-muted-dark hover:text-white transition-colors duration-200"
              >
                <Map className="w-5 h-5" />
                <p className="text-sm font-medium leading-normal">Missões</p>
              </button>
              <button 
                onClick={() => router.push('/clan')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-border-dark/50 text-text-muted-dark hover:text-white transition-colors duration-200"
              >
                <Group className="w-5 h-5" />
                <p className="text-sm font-medium leading-normal">Clã</p>
              </button>
              <button 
                onClick={() => router.push('/shop')}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-border-dark/50 text-text-muted-dark hover:text-white transition-colors duration-200"
              >
                <Store className="w-5 h-5" />
                <p className="text-sm font-medium leading-normal">Loja</p>
              </button>
            </nav>
          </div>

          {/* Bottom Navigation */}
          <div className="flex flex-col gap-1">
            <button 
              onClick={() => router.push('/settings')}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-border-dark/50 text-text-muted-dark hover:text-white transition-colors duration-200"
            >
              <Settings className="w-5 h-5" />
              <p className="text-sm font-medium leading-normal">Configurações</p>
            </button>
            <button 
              onClick={() => router.push('/logout')}
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-border-dark/50 text-text-muted-dark hover:text-white transition-colors duration-200"
            >
              <LogOut className="w-5 h-5" />
              <p className="text-sm font-medium leading-normal">Sair</p>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="flex flex-col h-full">
          {/* Page Heading */}
          <header className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <h1 className="text-white text-4xl font-black leading-tight tracking-[-0.033em]">Inventário &amp; Jutsus</h1>
            {errorMsg && (
              <div className="w-full mt-2 p-3 rounded bg-red-900/30 border border-red-700 text-red-200 text-sm">
                {errorMsg}
              </div>
            )}
          </header>

          {/* Main Grid Layout */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 flex-1">
            {/* Left Panel: Inventory & Equipment */}
            <div className="flex flex-col gap-6">
              {/* Inventory Panel */}
              <div className="bg-surface-dark border border-border-dark rounded-xl p-4">
                {loading && (
                  <div className="mb-4 p-2 text-sm text-purple-200">Carregando itens...</div>
                )}
                {/* Filters */}
                <div className="flex gap-2 p-1 mb-4 border-b border-border-dark pb-4">
                  <button 
                    onClick={() => setActiveFilter('all')}
                    className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg pl-4 pr-4 text-sm font-semibold transition-colors ${
                      activeFilter === 'all' 
                        ? 'bg-primary text-white' 
                        : 'bg-border-dark hover:bg-border-dark/70 text-text-muted-dark'
                    }`}
                  >
                    Todos
                  </button>
                  <button 
                    onClick={() => setActiveFilter('weapon')}
                    className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg pl-4 pr-4 text-sm font-medium transition-colors ${
                      activeFilter === 'weapon' 
                        ? 'bg-primary text-white' 
                        : 'bg-border-dark hover:bg-border-dark/70 text-text-muted-dark'
                    }`}
                  >
                    Armas
                  </button>
                  <button 
                    onClick={() => setActiveFilter('armor')}
                    className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg pl-4 pr-4 text-sm font-medium transition-colors ${
                      activeFilter === 'armor' 
                        ? 'bg-primary text-white' 
                        : 'bg-border-dark hover:bg-border-dark/70 text-text-muted-dark'
                    }`}
                  >
                    Armaduras
                  </button>
                  <button 
                    onClick={() => setActiveFilter('consumable')}
                    className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg pl-4 pr-4 text-sm font-medium transition-colors ${
                      activeFilter === 'consumable' 
                        ? 'bg-primary text-white' 
                        : 'bg-border-dark hover:bg-border-dark/70 text-text-muted-dark'
                    }`}
                  >
                    Consumíveis
                  </button>
                  <button 
                    onClick={() => setActiveFilter('material')}
                    className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg pl-4 pr-4 text-sm font-medium transition-colors ${
                      activeFilter === 'material' 
                        ? 'bg-primary text-white' 
                        : 'bg-border-dark hover:bg-border-dark/70 text-text-muted-dark'
                    }`}
                  >
                    Materiais
                  </button>
                </div>

                {/* Inventory Grid */}
                <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
                  {/* Filtered Items */}
                  {filteredItems.map((item) => (
                    <div 
                      key={item.id}
                      className={`relative w-full aspect-square bg-border-dark rounded-lg bg-center bg-no-repeat bg-contain p-1 border-2 ${getRarityColor(item.rarity)} hover:scale-105 transition-transform cursor-pointer`}
                      title={`${item.name} - ${item.description}`}
                      style={{ backgroundImage: `url(${item.icon})` }}
                    >
                      {item.quantity > 1 && (
                        <span className="absolute bottom-1 right-1 text-xs bg-black/70 text-white px-1 rounded">
                          {item.quantity}
                        </span>
                      )}
                    </div>
                  ))}
                  
                  {/* Empty Slots */}
                  {emptySlots.slice(0, Math.max(0, 32 - filteredItems.length)).map((_, index) => (
                    <div key={`empty-${index}`} className="w-full aspect-square bg-border-dark/50 rounded-lg"></div>
                  ))}
                </div>
              </div>

              {/* Equipment Panel */}
              <div className="bg-surface-dark border border-border-dark rounded-xl p-6 flex-1 flex items-center justify-center">
                <div className="grid grid-cols-3 grid-rows-4 gap-4 items-center w-full max-w-md">
                  <div className="w-16 h-16 bg-border-dark/50 rounded-lg justify-self-end"></div> {/* Head */}
                  <div className="w-16 h-16 bg-border-dark rounded-lg justify-self-center self-start flex items-center justify-center text-2xl">👓</div> {/* Headband */}
                  <div className="w-16 h-16 bg-border-dark/50 rounded-lg justify-self-start"></div> {/* Accessory 1 */}
                  <div className="w-16 h-16 bg-border-dark rounded-lg justify-self-end flex items-center justify-center text-2xl">⚔️</div> {/* Main Weapon */}
                  <div
                    className="row-span-2 bg-center bg-no-repeat bg-contain h-48 w-full rounded-lg"
                    style={{
                      backgroundImage:
                        "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCxyqBiwqej7_uUmAVzFT_zxqDJhVRGQWPntGJBt47kSWk7mek48WSlfk_NqI7q7joR3FxhJJPj2Bbp5kLougd4gRpyepxwNf3Lb7nHXEQibs22qaRDW-_iInxOJa-AKyFGKxyIGQ96gxpWdnIsb3SASBSfEQIzOcR_MZxqOlqVldQHhIualWDClBPWxlDpRmCVg8fEix0dNTU94bp0QttGY2OJFNd0Sp7XJkxg9q-AOu6I9SK2PdL9MEhyA1UP89KWJ3aYmecxPjc')",
                    }}
                    data-alt="Ninja character silhouette"
                  ></div>
                  <div className="w-16 h-16 bg-border-dark/50 rounded-lg justify-self-start"></div> {/* Chest */}
                  <div className="w-16 h-16 bg-border-dark/50 rounded-lg justify-self-end"></div> {/* Secondary Weapon */}
                  <div className="w-16 h-16 bg-border-dark/50 rounded-lg justify-self-start"></div> {/* Hands */}
                  <div className="w-16 h-16 bg-border-dark/50 rounded-lg justify-self-end"></div> {/* Legs */}
                  <div className="w-16 h-16 bg-border-dark/50 rounded-lg justify-self-center self-end"></div> {/* Feet */}
                  <div className="w-16 h-16 bg-border-dark/50 rounded-lg justify-self-start"></div> {/* Accessory 2 */}
                </div>
              </div>
            </div>

            {/* Right Panel: Skill Tree */}
            <div className="bg-surface-dark border border-border-dark rounded-xl p-6 flex flex-col">
              <div className="flex justify-between items-center mb-4 pb-4 border-b border-border-dark">
                <h2 className="text-2xl font-bold text-white">Árvore de Jutsus</h2>
                <div className="flex items-center gap-2">
                  <span className="text-text-muted-dark text-sm">Pontos Disponíveis:</span>
                  <span className="text-highlight-gold font-bold text-lg">3</span>
                </div>
              </div>

              {/* Skill Tree Visualization */}
              <div className="flex-1 flex flex-col items-center justify-center relative bg-gradient-to-br from-border-dark/30 via-transparent to-border-dark/10 rounded-lg p-4">
                <div className="flex flex-col items-center gap-12">
                  {/* Ninjutsu Branch */}
                  <div className="flex flex-col items-center">
                    <div 
                      className="skill-node w-16 h-16 bg-border-dark border-2 border-highlight-gold rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 hover:shadow-lg transition-all"
                      onClick={() => setSelectedSkill(skillNodes[0])}
                    >
                      {getSkillIcon('fire')}
                    </div>
                    <div className="h-8 w-px bg-text-muted-dark/50"></div>
                    <div className="flex gap-16">
                      <div 
                        className="skill-node w-16 h-16 bg-border-dark border-2 border-blue-400 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-all"
                        onClick={() => setSelectedSkill(skillNodes[1])}
                      >
                        {getSkillIcon('water')}
                      </div>
                      <div className="skill-node w-16 h-16 bg-border-dark border-2 border-gray-500 rounded-full flex items-center justify-center cursor-not-allowed opacity-50">
                        {getSkillIcon('lightning')}
                      </div>
                    </div>
                  </div>

                  {/* Taijutsu Branch */}
                  <div className="flex flex-col items-center">
                    <div 
                      className="skill-node w-16 h-16 bg-border-dark border-2 border-green-400 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-all"
                      onClick={() => setSelectedSkill(skillNodes[3])}
                    >
                      {getSkillIcon('taijutsu')}
                    </div>
                    <div className="h-8 w-px bg-text-muted-dark/50"></div>
                    <div className="skill-node w-16 h-16 bg-border-dark border-2 border-gray-500 rounded-full flex items-center justify-center cursor-not-allowed opacity-50">
                      <Activity className="w-8 h-8 text-gray-500" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Jutsu Details Panel */}
              {selectedSkill && (
                <div className="mt-6 p-4 bg-background-dark rounded-lg border border-border-dark">
                  <h3 className="text-lg font-bold text-highlight-gold">{selectedSkill.name}</h3>
                  <p className="text-sm text-text-muted-dark mt-1">
                    {selectedSkill.element === 'fire' && 'Ninjutsu de Fogo'}
                    {selectedSkill.element === 'water' && 'Ninjutsu de Água'}
                    {selectedSkill.element === 'lightning' && 'Ninjutsu de Raio'}
                    {selectedSkill.element === 'taijutsu' && 'Taijutsu'}
                    {' '}de nível básico.
                  </p>
                  <hr className="border-border-dark my-3" />
                  <p className="text-sm text-white mb-3">{selectedSkill.description}</p>
                  <div className="flex gap-4 text-sm">
                    <span className="text-blue-400">Custo de Chakra: {selectedSkill.cost}</span>
                    <span className="text-red-400">Dano: {selectedSkill.damage}</span>
                    <span className="text-gray-400">Recarga: {selectedSkill.cooldown}s</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}