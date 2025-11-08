'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Eye, Save, X } from 'lucide-react';
import { toast } from 'sonner';

interface QuestObjective {
  id: string;
  description: string;
  target: number;
  current: number;
  type: 'kill' | 'collect' | 'explore' | 'social' | 'training';
}

interface QuestReward {
  experience: number;
  coins: number;
  items?: string[];
  skills?: string[];
}

interface Quest {
  id: string;
  title: string;
  description: string;
  type: 'main' | 'side' | 'daily' | 'weekly' | 'event';
  difficulty: 'easy' | 'medium' | 'hard' | 'legendary';
  levelRequirement: number;
  timeLimit?: number;
  objectives: QuestObjective[];
  rewards: QuestReward;
  prerequisites?: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AdminQuestsPage() {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [formData, setFormData] = useState<Partial<Quest>>({
    title: '',
    description: '',
    type: 'side',
    difficulty: 'easy',
    levelRequirement: 1,
    objectives: [],
    rewards: { experience: 0, coins: 0, items: [], skills: [] },
    isActive: true,
  });

  const fetchQuests = async () => {
    try {
      const response = await fetch('/api/quests');
      const data = await response.json();
      if (data.success) {
        setQuests(data.data);
      }
    } catch (error) {
      console.error('Erro ao buscar missões:', error);
      toast.error('Erro ao carregar missões');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = editingQuest ? `/api/quests/${editingQuest.id}` : '/api/quests';
      const method = editingQuest ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success(editingQuest ? 'Missão atualizada!' : 'Missão criada!');
        fetchQuests();
        setShowForm(false);
        setEditingQuest(null);
        setFormData({
          title: '',
          description: '',
          type: 'side',
          difficulty: 'easy',
          levelRequirement: 1,
          objectives: [],
          rewards: { experience: 0, coins: 0, items: [], skills: [] },
          isActive: true,
        });
      } else {
        toast.error(result.error?.detail || 'Erro ao salvar missão');
      }
    } catch (error) {
      console.error('Erro ao salvar missão:', error);
      toast.error('Erro ao salvar missão');
    }
  };

  const handleDelete = async (questId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta missão?')) return;
    
    try {
      const response = await fetch(`/api/quests/${questId}`, {
        method: 'DELETE',
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success('Missão excluída!');
        fetchQuests();
      } else {
        toast.error(result.error?.detail || 'Erro ao excluir missão');
      }
    } catch (error) {
      console.error('Erro ao excluir missão:', error);
      toast.error('Erro ao excluir missão');
    }
  };

  const addObjective = () => {
    setFormData(prev => ({
      ...prev,
      objectives: [
        ...(prev.objectives || []),
        {
          id: `obj_${Date.now()}`,
          description: '',
          target: 1,
          current: 0,
          type: 'kill',
        },
      ],
    }));
  };

  const updateObjective = (index: number, field: keyof QuestObjective, value: any) => {
    setFormData(prev => ({
      ...prev,
      objectives: prev.objectives?.map((obj, i) => 
        i === index ? { ...obj, [field]: value } : obj
      ) || [],
    }));
  };

  const removeObjective = (index: number) => {
    setFormData(prev => ({
      ...prev,
      objectives: prev.objectives?.filter((_, i) => i !== index) || [],
    }));
  };

  useEffect(() => {
    fetchQuests();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-700 rounded mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-gray-800 rounded-lg p-6">
                  <div className="h-4 bg-gray-700 rounded mb-4"></div>
                  <div className="h-3 bg-gray-700 rounded mb-2"></div>
                  <div className="h-3 bg-gray-700 rounded mb-4"></div>
                  <div className="h-8 bg-gray-700 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-white">Gerenciar Missões</h1>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Missão</span>
          </button>
        </div>

        {/* Quest List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {quests.map(quest => (
            <div key={quest.id} className="bg-gray-800 rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-semibold text-white">{quest.title}</h3>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  quest.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                  quest.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                  quest.difficulty === 'hard' ? 'bg-orange-100 text-orange-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {quest.difficulty.toUpperCase()}
                </span>
              </div>
              
              <p className="text-gray-300 text-sm mb-4">{quest.description}</p>
              
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Tipo:</span>
                  <span className="text-white capitalize">{quest.type}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Nível Mínimo:</span>
                  <span className="text-white">{quest.levelRequirement}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Recompensas:</span>
                  <span className="text-green-400">
                    {quest.rewards.experience} XP, {quest.rewards.coins} moedas
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Status:</span>
                  <span className={`font-medium ${
                    quest.isActive ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {quest.isActive ? 'Ativa' : 'Inativa'}
                  </span>
                </div>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    setEditingQuest(quest);
                    setFormData(quest);
                    setShowForm(true);
                  }}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-3 py-2 rounded text-sm flex items-center justify-center space-x-1"
                >
                  <Edit className="w-3 h-3" />
                  <span>Editar</span>
                </button>
                <button
                  onClick={() => handleDelete(quest.id)}
                  className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm flex items-center justify-center space-x-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Excluir</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {quests.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-400 text-lg mb-4">Nenhuma missão encontrada</p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg"
            >
              Criar Primeira Missão
            </button>
          </div>
        )}
      </div>

      {/* Quest Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">
                {editingQuest ? 'Editar Missão' : 'Nova Missão'}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  setEditingQuest(null);
                }}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Título</label>
                  <input
                    type="text"
                    value={formData.title || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full bg-gray-700 text-white rounded px-3 py-2"
                    required
                  />
                </div>
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Tipo</label>
                  <select
                    value={formData.type || 'side'}
                    onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as any }))}
                    className="w-full bg-gray-700 text-white rounded px-3 py-2"
                  >
                    <option value="main">Principal</option>
                    <option value="side">Secundária</option>
                    <option value="daily">Diária</option>
                    <option value="weekly">Semanal</option>
                    <option value="event">Evento</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-white text-sm font-medium mb-2">Descrição</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-gray-700 text-white rounded px-3 py-2 h-20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Dificuldade</label>
                  <select
                    value={formData.difficulty || 'easy'}
                    onChange={(e) => setFormData(prev => ({ ...prev, difficulty: e.target.value as any }))}
                    className="w-full bg-gray-700 text-white rounded px-3 py-2"
                  >
                    <option value="easy">Fácil</option>
                    <option value="medium">Média</option>
                    <option value="hard">Difícil</option>
                    <option value="legendary">Lendária</option>
                  </select>
                </div>
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Nível Mínimo</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formData.levelRequirement || 1}
                    onChange={(e) => setFormData(prev => ({ ...prev, levelRequirement: parseInt(e.target.value) }))}
                    className="w-full bg-gray-700 text-white rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Tempo Limite (minutos)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.timeLimit || 0}
                    onChange={(e) => setFormData(prev => ({ ...prev, timeLimit: parseInt(e.target.value) || undefined }))}
                    className="w-full bg-gray-700 text-white rounded px-3 py-2"
                  />
                </div>
              </div>

              {/* Objectives */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="block text-white text-sm font-medium">Objetivos</label>
                  <button
                    type="button"
                    onClick={addObjective}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm"
                  >
                    Adicionar Objetivo
                  </button>
                </div>
                
                <div className="space-y-3">
                  {formData.objectives?.map((objective, index) => (
                    <div key={objective.id} className="bg-gray-700 rounded p-3">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-2">
                        <input
                          type="text"
                          placeholder="Descrição"
                          value={objective.description}
                          onChange={(e) => updateObjective(index, 'description', e.target.value)}
                          className="bg-gray-600 text-white rounded px-2 py-1"
                        />
                        <select
                          value={objective.type}
                          onChange={(e) => updateObjective(index, 'type', e.target.value)}
                          className="bg-gray-600 text-white rounded px-2 py-1"
                        >
                          <option value="kill">Matar</option>
                          <option value="collect">Coletar</option>
                          <option value="explore">Explorar</option>
                          <option value="social">Social</option>
                          <option value="training">Treinamento</option>
                        </select>
                        <input
                          type="number"
                          min="1"
                          placeholder="Meta"
                          value={objective.target}
                          onChange={(e) => updateObjective(index, 'target', parseInt(e.target.value))}
                          className="bg-gray-600 text-white rounded px-2 py-1"
                        />
                        <button
                          type="button"
                          onClick={() => removeObjective(index)}
                          className="bg-red-600 hover:bg-red-700 text-white rounded px-2 py-1"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  )) || []}
                </div>
              </div>

              {/* Rewards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Experiência</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.rewards?.experience || 0}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      rewards: { ...prev.rewards!, experience: parseInt(e.target.value) }
                    }))}
                    className="w-full bg-gray-700 text-white rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Moedas</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.rewards?.coins || 0}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      rewards: { ...prev.rewards!, coins: parseInt(e.target.value) }
                    }))}
                    className="w-full bg-gray-700 text-white rounded px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive !== false}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                  className="mr-2"
                />
                <label htmlFor="isActive" className="text-white">Missão Ativa</label>
              </div>

              <div className="flex space-x-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded flex items-center justify-center space-x-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingQuest ? 'Atualizar' : 'Criar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingQuest(null);
                  }}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}