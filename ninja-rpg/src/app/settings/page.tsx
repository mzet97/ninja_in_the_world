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
}

interface Settings {
  notifications: {
    missions: boolean;
    battles: boolean;
    messages: boolean;
    events: boolean;
  };
  privacy: {
    show_profile: boolean;
    show_stats: boolean;
    show_inventory: boolean;
  };
  gameplay: {
    auto_save: boolean;
    quick_combat: boolean;
    sound_effects: boolean;
    music: boolean;
  };
}

export default function SettingsPage() {
  const router = useRouter();
  const [character, setCharacter] = useState<Character | null>(null);
  const [settings, setSettings] = useState<Settings>({
    notifications: {
      missions: true,
      battles: true,
      messages: true,
      events: true,
    },
    privacy: {
      show_profile: true,
      show_stats: true,
      show_inventory: false,
    },
    gameplay: {
      auto_save: true,
      quick_combat: false,
      sound_effects: true,
      music: true,
    },
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'notifications' | 'privacy' | 'gameplay' | 'account'>('notifications');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    
    const loadData = async () => {
      try {
        // Verificar autenticação
        const { data: sessionData } = await supabase.auth.getSession();
        const userId = sessionData?.session?.user?.id;
        
        if (!userId) {
          router.replace("/auth/login?next=/settings");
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

    loadData();
  }, [router]);

  const handleSettingChange = (category: keyof Settings, setting: string, value: boolean) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [setting]: value,
      },
    }));
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    // Aqui você poderia salvar as configurações no Supabase
    // Por enquanto, vamos apenas simular o salvamento
    setTimeout(() => {
      setSaving(false);
      alert('Configurações salvas com sucesso!');
    }, 1000);
  };

  const handleLogout = async () => {
    if (!confirm('Tem certeza que deseja sair do jogo?')) {
      return;
    }
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('[logout] erro ao sair', error);
        alert(`Erro ao sair: ${error.message}`);
        return;
      }
    } catch (err) {
      console.error('[logout] erro inesperado', err);
      alert('Erro inesperado ao sair. Tente novamente.');
    } finally {
      router.replace('/auth/login');
    }
  };

  const handleDeleteAccount = async () => {
    if (confirm('ATENÇÃO: Esta ação é irreversível. Tem certeza que deseja excluir sua conta?')) {
      const supabase = createSupabaseBrowserClient();
      // Implementar exclusão de conta
      alert('Função de exclusão de conta em desenvolvimento.');
    }
  };

  const tabs = [
    { id: 'notifications', label: 'Notificações', icon: '🔔' },
    { id: 'privacy', label: 'Privacidade', icon: '🔒' },
    { id: 'gameplay', label: 'Jogabilidade', icon: '🎮' },
    { id: 'account', label: 'Conta', icon: '👤' },
  ];

  const notificationSettings = [
    { key: 'missions', label: 'Missões concluídas', description: 'Receber notificações quando completar missões' },
    { key: 'battles', label: 'Batalhas', description: 'Notificações sobre resultados de combates' },
    { key: 'messages', label: 'Mensagens', description: 'Alertas de novas mensagens do sistema' },
    { key: 'events', label: 'Eventos especiais', description: 'Notificações sobre eventos e torneios' },
  ];

  const privacySettings = [
    { key: 'show_profile', label: 'Perfil público', description: 'Permitir que outros jogadores vejam seu perfil' },
    { key: 'show_stats', label: 'Estatísticas visíveis', description: 'Mostrar suas estatísticas para outros jogadores' },
    { key: 'show_inventory', label: 'Inventário público', description: 'Permitir que outros vejam seus itens (desativado por segurança)' },
  ];

  const gameplaySettings = [
    { key: 'auto_save', label: 'Salvamento automático', description: 'Salvar progresso automaticamente' },
    { key: 'quick_combat', label: 'Combate rápido', description: 'Acelerar animações de batalha' },
    { key: 'sound_effects', label: 'Efeitos sonoros', description: 'Ativar sons do jogo' },
    { key: 'music', label: 'Música de fundo', description: 'Tocar música durante o jogo' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-purple-200 text-xl">Carregando configurações...</div>
      </div>
    );
  }

  if (!character) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white">Configurações</h1>
            <p className="text-purple-300 mt-1">Personalize sua experiência no mundo ninja</p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-purple-700 text-white rounded-lg hover:bg-purple-800 transition-colors"
          >
            Voltar ao Menu
          </button>
        </div>

        {/* Informações do Personagem */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 mb-8">
          <div className="flex items-center space-x-4">
            <div className="text-4xl">🥷</div>
            <div>
              <h2 className="text-xl font-bold text-white">{character.name}</h2>
              <p className="text-purple-300">
                Nível {character.level} • {character.village} • {character.element}
              </p>
            </div>
          </div>
        </div>

        {/* Abas de Navegação */}
        <div className="flex space-x-1 mb-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-3 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-purple-700 text-white'
                  : 'bg-slate-800/50 text-gray-300 hover:bg-slate-700/50'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Conteúdo das Abas */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 mb-6">
          {activeTab === 'notifications' && (
            <div>
              <h3 className="text-xl font-bold text-white mb-6">Notificações</h3>
              <div className="space-y-4">
                {notificationSettings.map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">{setting.label}</div>
                      <div className="text-gray-400 text-sm">{setting.description}</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications[setting.key as keyof typeof settings.notifications]}
                        onChange={(e) => handleSettingChange('notifications', setting.key, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div>
              <h3 className="text-xl font-bold text-white mb-6">Privacidade</h3>
              <div className="space-y-4">
                {privacySettings.map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">{setting.label}</div>
                      <div className="text-gray-400 text-sm">{setting.description}</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.privacy[setting.key as keyof typeof settings.privacy]}
                        onChange={(e) => handleSettingChange('privacy', setting.key, e.target.checked)}
                        className="sr-only peer"
                        disabled={setting.key === 'show_inventory'} // Desativado por segurança
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                ))}
              </div>
              <div className="mt-6 p-4 bg-yellow-900/30 border border-yellow-700 rounded-lg">
                <div className="text-yellow-400 font-medium mb-2">⚠️ Importante</div>
                <div className="text-yellow-300 text-sm">
                  Configurações de privacidade afetam como outros jogadores podem interagir com você no jogo.
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gameplay' && (
            <div>
              <h3 className="text-xl font-bold text-white mb-6">Jogabilidade</h3>
              <div className="space-y-4">
                {gameplaySettings.map((setting) => (
                  <div key={setting.key} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">{setting.label}</div>
                      <div className="text-gray-400 text-sm">{setting.description}</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.gameplay[setting.key as keyof typeof settings.gameplay]}
                        onChange={(e) => handleSettingChange('gameplay', setting.key, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'account' && (
            <div>
              <h3 className="text-xl font-bold text-white mb-6">Conta</h3>
              
              <div className="space-y-6">
                <div className="p-4 bg-slate-700/50 rounded-lg">
                  <h4 className="text-white font-bold mb-2">Informações da Conta</h4>
                  <div className="text-gray-300 space-y-1">
                    <div>Personagem: <span className="text-white">{character.name}</span></div>
                    <div>Aldeia: <span className="text-white">{character.village}</span></div>
                    <div>Elemento: <span className="text-white">{character.element}</span></div>
                    <div>Estilo: <span className="text-white">{character.style}</span></div>
                  </div>
                </div>

                <div className="space-y-4">
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Sair do Jogo
                  </button>
                  
                  <button
                    onClick={handleDeleteAccount}
                    className="w-full px-4 py-3 bg-red-800 text-white rounded-lg hover:bg-red-900 transition-colors"
                  >
                    Excluir Conta Permanentemente
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Botão Salvar */}
        <div className="flex justify-end">
          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>
      </div>
    </div>
  );
}