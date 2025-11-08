'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useCharacter } from '@/hooks/useCharacter';

interface Resource {
  id: number;
  tipo_recurso: string;
  quantidade: number;
  capacidade_maxima: number;
}

interface Building {
  id: number;
  tipo: string;
  nome: string;
  descricao: string;
  nivel: number;
  bonus: string;
}

interface ChatMessage {
  id: number;
  sender: string;
  message: string;
  color: string;
}

export default function VillagePage() {
  const { currentCharacter } = useCharacter();
  const character = currentCharacter;
  const [resources, setResources] = useState<Resource[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    // Mock data for now
    setResources([
      { id: 1, tipo_recurso: 'madeira', quantidade: 1500, capacidade_maxima: 2000 },
      { id: 2, tipo_recurso: 'pedra', quantidade: 800, capacidade_maxima: 1000 },
      { id: 3, tipo_recurso: 'ferro', quantidade: 300, capacidade_maxima: 500 },
      { id: 4, tipo_recurso: 'comida', quantidade: 1200, capacidade_maxima: 1500 },
      { id: 5, tipo_recurso: 'ouro', quantidade: 100, capacidade_maxima: 200 }
    ]);

    setBuildings([
      { id: 1, tipo: 'quartel', nome: 'Quartel Principal', descricao: 'Treina ninjas e aumenta a força militar', nivel: 3, bonus: '+15% velocidade de treino' },
      { id: 2, tipo: 'academia', nome: 'Academia Ninja', descricao: 'Aprimora habilidades e técnicas', nivel: 2, bonus: '+10% ganho de experiência' }
    ]);

    setChatMessages([
      { id: 1, sender: '[Hokage]', message: 'Bem-vindo à aldeia! Proteja nossa vila com honra.', color: 'text-yellow-400' },
      { id: 2, sender: '[Sistema]', message: 'Novas missões estão disponíveis no centro de missões.', color: 'text-green-400' }
    ]);
  }, []);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      const newMsg = {
        id: chatMessages.length + 1,
        sender: `[${character?.name || 'Player'}]`,
        message: newMessage.trim(),
        color: 'text-blue-400'
      };
      setChatMessages([...chatMessages, newMsg]);
      setNewMessage('');
    }
  };

  const getHealthPercent = () => {
    if (!character) return 80;
    return Math.round((character.health / character.max_health) * 100);
  };

  const getChakraPercent = () => {
    if (!character) return 65;
    return Math.round((character.chakra / character.max_chakra) * 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
      {/* Panoramic Background */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/40 via-teal-900/30 to-emerald-900/40"></div>
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iYSIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzA2YjZkNCIgc3RvcC1vcGFjaXR5PSIwLjEiLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMwNjQ1M2UiIHN0b3Atb3BhY2l0eT0iMC4xIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNhKSIvPjwvc3ZnPg==')] bg-cover bg-center opacity-30"></div>
      
      {/* Floating Particles */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-10 w-2 h-2 bg-emerald-400 rounded-full animate-pulse opacity-60"></div>
        <div className="absolute top-40 right-20 w-1 h-1 bg-teal-300 rounded-full animate-pulse opacity-40"></div>
        <div className="absolute bottom-40 left-20 w-1 h-1 bg-emerald-300 rounded-full animate-pulse opacity-50"></div>
        <div className="absolute top-60 left-1/3 w-1 h-1 bg-teal-400 rounded-full animate-pulse opacity-30"></div>
      </div>

      {/* Player HUD */}
      <div className="relative z-10 p-4">
        <div className="flex items-center justify-between mb-6">
          {/* Player Avatar and Stats */}
          <div className="flex items-center space-x-4 bg-slate-900/80 backdrop-blur-sm rounded-lg p-4 border border-slate-700">
            <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg">
              {character?.name.charAt(0) || 'P'}
            </div>
            <div className="space-y-2">
              <div className="text-white font-bold">{character?.name || 'Player'}</div>
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="text-red-400 text-sm">HP</span>
                  <div className="w-32 bg-slate-700 rounded-full h-2">
                    <div 
                      className="bg-red-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${getHealthPercent()}%` }}
                    ></div>
                  </div>
                  <span className="text-white text-xs">{character?.health || 0}/{character?.max_health || 0}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-blue-400 text-sm">CH</span>
                  <div className="w-32 bg-slate-700 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${getChakraPercent()}%` }}
                    ></div>
                  </div>
                  <span className="text-white text-xs">{character?.chakra || 0}/{character?.max_chakra || 0}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Village Info */}
          <div className="bg-slate-900/80 backdrop-blur-sm rounded-lg p-4 border border-slate-700 text-center">
            <div className="text-emerald-400 font-bold text-lg">Aldeia {character?.village || 'Oculta'}</div>
            <div className="text-gray-300 text-sm">Nível {character?.level || 1}</div>
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-center space-x-4 mb-6">
          <Link 
            href="/dashboard"
            className="bg-slate-800/90 hover:bg-slate-700/90 backdrop-blur-sm text-white px-6 py-3 rounded-lg border border-slate-600 transition-all duration-200 flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-emerald-400">home</span>
            <span>Início</span>
          </Link>
          <Link 
            href="/missions"
            className="bg-slate-800/90 hover:bg-slate-700/90 backdrop-blur-sm text-white px-6 py-3 rounded-lg border border-slate-600 transition-all duration-200 flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-blue-400">assignment</span>
            <span>Missões</span>
          </Link>
          <Link 
            href="/clan"
            className="bg-slate-800/90 hover:bg-slate-700/90 backdrop-blur-sm text-white px-6 py-3 rounded-lg border border-slate-600 transition-all duration-200 flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-purple-400">groups</span>
            <span>Clã</span>
          </Link>
          <Link 
            href="/shop"
            className="bg-slate-800/90 hover:bg-slate-700/90 backdrop-blur-sm text-white px-6 py-3 rounded-lg border border-slate-600 transition-all duration-200 flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-yellow-400">shopping_cart</span>
            <span>Loja</span>
          </Link>
          <Link 
            href="/tournaments"
            className="bg-slate-800/90 hover:bg-slate-700/90 backdrop-blur-sm text-white px-6 py-3 rounded-lg border border-slate-600 transition-all duration-200 flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-red-400">emoji_events</span>
            <span>Torneios</span>
          </Link>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Village Buildings and Resources */}
          <div className="lg:col-span-2 space-y-6">
            {/* Resources Section */}
            <div className="bg-slate-900/80 backdrop-blur-sm rounded-lg p-6 border border-slate-700">
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center space-x-2">
                <span className="material-symbols-outlined text-yellow-400">account_balance</span>
                <span>Recursos da Aldeia</span>
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {resources.map((resource) => (
                  <div key={resource.id} className="bg-slate-800/50 rounded-lg p-4 text-center border border-slate-600">
                    <div className="text-3xl mb-2">
                      {resource.tipo_recurso === 'madeira' && '🪵'}
                      {resource.tipo_recurso === 'pedra' && '🪨'}
                      {resource.tipo_recurso === 'ferro' && '⚙️'}
                      {resource.tipo_recurso === 'comida' && '🍚'}
                      {resource.tipo_recurso === 'ouro' && '🪙'}
                    </div>
                    <div className="text-white font-bold text-lg">
                      {resource.quantidade.toLocaleString()}
                    </div>
                    <div className="text-gray-300 text-sm capitalize">{resource.tipo_recurso}</div>
                    <div className="w-full bg-slate-700 rounded-full h-2 mt-2">
                      <div 
                        className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${(resource.quantidade / resource.capacidade_maxima) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
                {resources.length === 0 && (
                  <div className="col-span-full text-center text-gray-400 py-4">
                    <div className="text-6xl mb-4">🏘️</div>
                    <p>Nenhum recurso disponível. Construa edifícios para gerar recursos!</p>
                  </div>
                )}
              </div>
            </div>

            {/* Buildings Section */}
            <div className="bg-slate-900/80 backdrop-blur-sm rounded-lg p-6 border border-slate-700">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                  <span className="material-symbols-outlined text-emerald-400">location_city</span>
                  <span>Edifícios da Aldeia</span>
                </h3>
                <button className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors flex items-center space-x-2">
                  <span className="material-symbols-outlined text-sm">add</span>
                  <span>Construir Novo</span>
                </button>
              </div>
              
              {buildings.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  <div className="text-6xl mb-4">🏘️</div>
                  <p>Sua aldeia está vazia. Comece construindo!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {buildings.map((building) => (
                    <div key={building.id} className="bg-slate-800/50 rounded-lg p-6 border border-slate-600 hover:border-slate-500 transition-colors">
                      <div className="flex items-center justify-between mb-4">
                        <div className="text-4xl">
                          {building.tipo === 'quartel' && '🏯'}
                          {building.tipo === 'academia' && '📚'}
                          {building.tipo === 'hospital' && '🏥'}
                          {building.tipo === 'mercado' && '🏪'}
                          {building.tipo === 'armazem' && '📦'}
                          {building.tipo === 'templo' && '⛩️'}
                          {building.tipo === 'forja' && '⚒️'}
                          {building.tipo === 'muralha' && '🧱'}
                        </div>
                        <div className="text-right">
                          <div className="text-yellow-400 font-bold">Nv. {building.nivel}</div>
                          <div className="text-xs text-gray-400">{building.tipo}</div>
                        </div>
                      </div>
                      
                      <h4 className="text-white font-bold text-lg mb-2">{building.nome}</h4>
                      <p className="text-gray-300 text-sm mb-4">{building.descricao}</p>
                      
                      <div className="mb-4">
                        <div className="text-emerald-400 text-sm mb-1">Bônus:</div>
                        <div className="text-white text-sm">{building.bonus}</div>
                      </div>
                      
                      <div className="flex space-x-2">
                        <button className="flex-1 px-3 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors text-sm flex items-center justify-center space-x-1">
                          <span className="material-symbols-outlined text-xs">upgrade</span>
                          <span>Aprimorar</span>
                        </button>
                        <button className="px-3 py-2 bg-slate-600 text-white rounded hover:bg-slate-700 transition-colors text-sm flex items-center justify-center">
                          <span className="material-symbols-outlined text-xs">info</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Chat Box */}
          <div className="bg-slate-900/80 backdrop-blur-sm rounded-lg border border-slate-700 flex flex-col h-96">
            <div className="p-4 border-b border-slate-600">
              <h3 className="text-white font-bold flex items-center space-x-2">
                <span className="material-symbols-outlined text-green-400">chat</span>
                <span>Chat da Vila</span>
              </h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {chatMessages.map((msg) => (
                <div key={msg.id} className="text-sm">
                  <span className={`font-semibold ${msg.color}`}>{msg.sender}</span>
                  <span className="text-gray-300 ml-2">{msg.message}</span>
                </div>
              ))}
            </div>
            
            <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-600">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Digite sua mensagem..."
                  className="flex-1 bg-slate-800 text-white px-3 py-2 rounded border border-slate-600 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded transition-colors flex items-center space-x-1"
                >
                  <span className="material-symbols-outlined text-sm">send</span>
                  <span>Enviar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}