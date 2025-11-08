'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Package, 
  Save, 
  ArrowLeft, 
  Plus, 
  Trash2,
  DollarSign,
  Zap,
  Shield,
  Heart,
  Sword,
  Eye,
  EyeOff
} from 'lucide-react';

interface ItemStats {
  attack?: number;
  defense?: number;
  health?: number;
  chakra?: number;
  speed?: number;
}

interface ItemEffect {
  id: string;
  type: string;
  value: number;
  duration?: number;
  description: string;
}

export default function NewItemPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Dados básicos do item
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'weapon' | 'armor' | 'consumable' | 'material' | 'special'>('weapon');
  const [rarity, setRarity] = useState<'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'>('common');
  const [levelRequired, setLevelRequired] = useState(1);
  const [price, setPrice] = useState(0);
  const [currency, setCurrency] = useState<'coins' | 'gems'>('coins');
  
  // Propriedades do item
  const [stackable, setStackable] = useState(false);
  const [maxStack, setMaxStack] = useState(1);
  const [tradeable, setTradeable] = useState(true);
  const [droppable, setDroppable] = useState(true);
  
  // Estatísticas
  const [stats, setStats] = useState<ItemStats>({});
  
  // Efeitos
  const [effects, setEffects] = useState<ItemEffect[]>([]);
  const [newEffect, setNewEffect] = useState({
    type: '',
    value: 0,
    duration: 0,
    description: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/admin/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          description,
          type,
          rarity,
          level_required: levelRequired,
          price,
          currency,
          stats,
          effects,
          stackable,
          max_stack: maxStack,
          tradeable,
          droppable
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao criar item');
      }

      router.push('/admin/items');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar item');
    } finally {
      setLoading(false);
    }
  };

  const addEffect = () => {
    if (newEffect.type && newEffect.description) {
      setEffects([...effects, {
        id: Date.now().toString(),
        ...newEffect
      }]);
      setNewEffect({
        type: '',
        value: 0,
        duration: 0,
        description: ''
      });
    }
  };

  const removeEffect = (id: string) => {
    setEffects(effects.filter(effect => effect.id !== id));
  };

  const updateStat = (stat: keyof ItemStats, value: number) => {
    setStats(prev => ({
      ...prev,
      [stat]: value
    }));
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <Link
          href="/admin/items"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Voltar para Itens
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">Criar Novo Item</h1>
          <p className="text-gray-600 mt-1">
            Configure um novo item para o jogo com suas propriedades e efeitos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <div className="text-sm text-red-800">{error}</div>
              </div>
            </div>
          )}

          {/* Informações Básicas */}
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-gray-900">Informações Básicas</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                  Nome do Item *
                </label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ex: Katana do Trovão"
                />
              </div>

              <div>
                <label htmlFor="type" className="block text-sm font-medium text-gray-700">
                  Tipo *
                </label>
                <select
                  id="type"
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="weapon">Arma</option>
                  <option value="armor">Armadura</option>
                  <option value="consumable">Consumível</option>
                  <option value="material">Material</option>
                  <option value="special">Especial</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rarity" className="block text-sm font-medium text-gray-700">
                  Raridade *
                </label>
                <select
                  id="rarity"
                  value={rarity}
                  onChange={(e) => setRarity(e.target.value as any)}
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="common">Comum</option>
                  <option value="uncommon">Incomum</option>
                  <option value="rare">Raro</option>
                  <option value="epic">Épico</option>
                  <option value="legendary">Lendário</option>
                </select>
              </div>

              <div>
                <label htmlFor="levelRequired" className="block text-sm font-medium text-gray-700">
                  Nível Requerido *
                </label>
                <input
                  type="number"
                  id="levelRequired"
                  value={levelRequired}
                  onChange={(e) => setLevelRequired(parseInt(e.target.value) || 1)}
                  min="1"
                  max="100"
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Descrição *
              </label>
              <textarea
                id="description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Descreva o item e seus efeitos..."
              />
            </div>
          </div>

          {/* Preço e Moeda */}
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-gray-900">Preço e Moeda</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                  Preço *
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="price"
                    value={price}
                    onChange={(e) => setPrice(parseInt(e.target.value) || 0)}
                    min="0"
                    required
                    className="block w-full pl-10 pr-12 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="currency" className="block text-sm font-medium text-gray-700">
                  Moeda *
                </label>
                <select
                  id="currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as any)}
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="coins">Moedas (💰)</option>
                  <option value="gems">Gemas (💎)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Propriedades */}
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-gray-900">Propriedades</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center">
                <input
                  id="stackable"
                  type="checkbox"
                  checked={stackable}
                  onChange={(e) => setStackable(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="stackable" className="ml-2 block text-sm text-gray-900">
                  Pilhável
                </label>
              </div>

              <div>
                <label htmlFor="maxStack" className="block text-sm font-medium text-gray-700">
                  Máximo por Pilha
                </label>
                <input
                  type="number"
                  id="maxStack"
                  value={maxStack}
                  onChange={(e) => setMaxStack(parseInt(e.target.value) || 1)}
                  min="1"
                  disabled={!stackable}
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
                />
              </div>

              <div className="flex items-center">
                <input
                  id="tradeable"
                  type="checkbox"
                  checked={tradeable}
                  onChange={(e) => setTradeable(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="tradeable" className="ml-2 block text-sm text-gray-900">
                  Negociável
                </label>
              </div>

              <div className="flex items-center">
                <input
                  id="droppable"
                  type="checkbox"
                  checked={droppable}
                  onChange={(e) => setDroppable(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="droppable" className="ml-2 block text-sm text-gray-900">
                  Pode ser dropado
                </label>
              </div>
            </div>
          </div>

          {/* Estatísticas */}
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-gray-900">Estatísticas</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="attack" className="block text-sm font-medium text-gray-700">
                  Ataque
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Sword className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="attack"
                    value={stats.attack || 0}
                    onChange={(e) => updateStat('attack', parseInt(e.target.value) || 0)}
                    className="block w-full pl-10 pr-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="defense" className="block text-sm font-medium text-gray-700">
                  Defesa
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Shield className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="defense"
                    value={stats.defense || 0}
                    onChange={(e) => updateStat('defense', parseInt(e.target.value) || 0)}
                    className="block w-full pl-10 pr-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="health" className="block text-sm font-medium text-gray-700">
                  Vida
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Heart className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="health"
                    value={stats.health || 0}
                    onChange={(e) => updateStat('health', parseInt(e.target.value) || 0)}
                    className="block w-full pl-10 pr-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chakra" className="block text-sm font-medium text-gray-700">
                  Chakra
                </label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Zap className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="number"
                    id="chakra"
                    value={stats.chakra || 0}
                    onChange={(e) => updateStat('chakra', parseInt(e.target.value) || 0)}
                    className="block w-full pl-10 pr-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="speed" className="block text-sm font-medium text-gray-700">
                  Velocidade
                </label>
                <input
                  type="number"
                  id="speed"
                  value={stats.speed || 0}
                  onChange={(e) => updateStat('speed', parseInt(e.target.value) || 0)}
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          {/* Efeitos */}
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-gray-900">Efeitos Especiais</h2>
            
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="space-y-3">
                {effects.map((effect) => (
                  <div key={effect.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{effect.type}</div>
                      <div className="text-sm text-gray-600">{effect.description}</div>
                      <div className="text-xs text-gray-500">
                        Valor: {effect.value} {effect.duration > 0 && `• Duração: ${effect.duration}s`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeEffect(effect.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                
                {effects.length === 0 && (
                  <p className="text-gray-500 text-center py-4">Nenhum efeito adicionado</p>
                )}
              </div>
              
              <div className="mt-4 border-t pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Tipo do efeito (ex: poison, heal, buff)"
                    value={newEffect.type}
                    onChange={(e) => setNewEffect({...newEffect, type: e.target.value})}
                    className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <input
                    type="number"
                    placeholder="Valor"
                    value={newEffect.value}
                    onChange={(e) => setNewEffect({...newEffect, value: parseInt(e.target.value) || 0})}
                    className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <input
                    type="number"
                    placeholder="Duração (segundos)"
                    value={newEffect.duration}
                    onChange={(e) => setNewEffect({...newEffect, duration: parseInt(e.target.value) || 0})}
                    className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <input
                    type="text"
                    placeholder="Descrição"
                    value={newEffect.description}
                    onChange={(e) => setNewEffect({...newEffect, description: e.target.value})}
                    className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <button
                  type="button"
                  onClick={addEffect}
                  className="mt-2 inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Adicionar Efeito
                </button>
              </div>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <Link
              href="/admin/items"
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Criando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Criar Item
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}