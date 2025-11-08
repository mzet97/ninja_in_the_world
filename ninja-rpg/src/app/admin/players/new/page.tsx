'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ArrowLeft,
  User,
  Mail,
  Lock,
  UserPlus,
  Save,
  AlertCircle,
  Eye,
  EyeOff,
  Shield,
  Crown,
  Star,
  TrendingUp
} from 'lucide-react';

interface FormData {
  email: string;
  username: string;
  nickname: string;
  password: string;
  confirmPassword: string;
  level: number;
  experience: number;
  coins: number;
  gems: number;
  is_active: boolean;
  character_name: string;
  character_village: string;
  character_clan: string;
}

interface FormErrors {
  email?: string;
  username?: string;
  nickname?: string;
  password?: string;
  confirmPassword?: string;
  level?: string;
  experience?: string;
  coins?: string;
  gems?: string;
  character_name?: string;
  character_village?: string;
  character_clan?: string;
  general?: string;
}

const villages = [
  { value: 'folha', label: '🍃 Vila da Folha', color: 'text-green-600' },
  { value: 'areia', label: '🏜️ Vila da Areia', color: 'text-yellow-600' },
  { value: 'névoa', label: '🌫️ Vila da Névoa', color: 'text-blue-600' },
  { value: 'pedra', label: '🗿 Vila da Pedra', color: 'text-gray-600' },
  { value: 'nuvem', label: '☁️ Vila da Nuvem', color: 'text-white bg-gray-800' },
  { value: 'som', label: '🔊 Vila do Som', color: 'text-red-600' },
  { value: 'chuva', label: '🌧️ Vila da Chuva', color: 'text-indigo-600' }
];

const clans = [
  'Uchiha', 'Hyuga', 'Uchiha', 'Senju', 'Uzumaki', 'Nara', 'Akimichi', 'Yamanaka', 
  'Inuzuka', 'Aburame', 'Lee', 'Sarutobi', 'Hatake', 'Haruno', 'Rock', 'Gaara'
];

export default function NewPlayerPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    email: '',
    username: '',
    nickname: '',
    password: '',
    confirmPassword: '',
    level: 1,
    experience: 0,
    coins: 1000,
    gems: 10,
    is_active: true,
    character_name: '',
    character_village: 'folha',
    character_clan: ''
  });
  
  const [errors, setErrors] = useState<FormErrors>({});

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    
    // Validação de email
    if (!formData.email) {
      newErrors.email = 'Email é obrigatório';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }
    
    // Validação de username
    if (!formData.username) {
      newErrors.username = 'Username é obrigatório';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username deve ter pelo menos 3 caracteres';
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = 'Username deve conter apenas letras, números e underscore';
    }
    
    // Validação de senha
    if (!formData.password) {
      newErrors.password = 'Senha é obrigatória';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Senha deve ter pelo menos 6 caracteres';
    }
    
    // Validação de confirmação de senha
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'As senhas não coincidem';
    }
    
    // Validação de nível
    if (formData.level < 1 || formData.level > 100) {
      newErrors.level = 'Nível deve estar entre 1 e 100';
    }
    
    // Validação de experiência
    if (formData.experience < 0) {
      newErrors.experience = 'Experiência não pode ser negativa';
    }
    
    // Validação de moedas
    if (formData.coins < 0) {
      newErrors.coins = 'Moedas não podem ser negativas';
    }
    
    // Validação de gemas
    if (formData.gems < 0) {
      newErrors.gems = 'Gemas não podem ser negativas';
    }
    
    // Validação do personagem
    if (!formData.character_name) {
      newErrors.character_name = 'Nome do personagem é obrigatório';
    } else if (formData.character_name.length < 2) {
      newErrors.character_name = 'Nome do personagem deve ter pelo menos 2 caracteres';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    setErrors({});
    
    try {
      const response = await fetch('/api/admin/players', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          username: formData.username,
          nickname: formData.nickname,
          password: formData.password,
          level: formData.level,
          experience: formData.experience,
          coins: formData.coins,
          gems: formData.gems,
          is_active: formData.is_active,
          character: {
            name: formData.character_name,
            village: formData.character_village,
            clan: formData.character_clan
          }
        }),
      });
      
      const result = await response.json();
      
      if (response.ok) {
        router.push('/admin/players');
        router.refresh();
      } else {
        setErrors({ general: result.error || 'Erro ao criar jogador' });
      }
    } catch (error) {
      console.error('Erro ao criar jogador:', error);
      setErrors({ general: 'Erro de conexão. Tente novamente.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      setFormData(prev => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked
      }));
    } else if (type === 'number') {
      setFormData(prev => ({
        ...prev,
        [name]: parseInt(value) || 0
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    // Limpar erro do campo ao digitar
    if (errors[name as keyof FormErrors]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined
      }));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow rounded-lg">
          {/* Cabeçalho */}
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Link
                  href="/admin/players"
                  className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar
                </Link>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Criar Novo Jogador</h1>
                  <p className="mt-1 text-sm text-gray-600">
                    Preencha os dados para criar um novo jogador no sistema
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="px-6 py-6 space-y-8">
            {/* Erro geral */}
            {errors.general && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="flex">
                  <AlertCircle className="h-5 w-5 text-red-400" />
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Erro ao criar jogador</h3>
                    <p className="text-sm text-red-700 mt-1">{errors.general}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Informações da Conta */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 flex items-center">
                  <User className="h-5 w-5 mr-2 text-blue-600" />
                  Informações da Conta
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Dados básicos para acesso do jogador
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                    Email *
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`block w-full pl-10 pr-3 py-2 border ${
                        errors.email ? 'border-red-300' : 'border-gray-300'
                      } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                      placeholder="email@exemplo.com"
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                    Username *
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      id="username"
                      name="username"
                      value={formData.username}
                      onChange={handleInputChange}
                      className={`block w-full pl-10 pr-3 py-2 border ${
                        errors.username ? 'border-red-300' : 'border-gray-300'
                      } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                      placeholder="nome_de_usuario"
                    />
                  </div>
                  {errors.username && (
                    <p className="mt-1 text-sm text-red-600">{errors.username}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="nickname" className="block text-sm font-medium text-gray-700">
                    Apelido
                  </label>
                  <input
                    type="text"
                    id="nickname"
                    name="nickname"
                    value={formData.nickname}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full px-3 py-2 border ${
                      errors.nickname ? 'border-red-300' : 'border-gray-300'
                    } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                    placeholder="Apelido do jogador"
                  />
                  {errors.nickname && (
                    <p className="mt-1 text-sm text-red-600">{errors.nickname}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                    Senha *
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      className={`block w-full pl-10 pr-10 py-2 border ${
                        errors.password ? 'border-red-300' : 'border-gray-300'
                      } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5 text-gray-400" />
                      ) : (
                        <Eye className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-sm text-red-600">{errors.password}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                    Confirmar Senha *
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="confirmPassword"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      className={`block w-full pl-10 pr-10 py-2 border ${
                        errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
                      } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-5 w-5 text-gray-400" />
                      ) : (
                        <Eye className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="is_active" className="flex items-center">
                    <input
                      type="checkbox"
                      id="is_active"
                      name="is_active"
                      checked={formData.is_active}
                      onChange={handleInputChange}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">Conta ativa</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Recursos Iniciais */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 flex items-center">
                  <Crown className="h-5 w-5 mr-2 text-yellow-600" />
                  Recursos Iniciais
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Configure os recursos iniciais do jogador
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <label htmlFor="level" className="block text-sm font-medium text-gray-700">
                    Nível *
                  </label>
                  <input
                    type="number"
                    id="level"
                    name="level"
                    min="1"
                    max="100"
                    value={formData.level}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full px-3 py-2 border ${
                      errors.level ? 'border-red-300' : 'border-gray-300'
                    } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                  />
                  {errors.level && (
                    <p className="mt-1 text-sm text-red-600">{errors.level}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="experience" className="block text-sm font-medium text-gray-700">
                    Experiência *
                  </label>
                  <input
                    type="number"
                    id="experience"
                    name="experience"
                    min="0"
                    value={formData.experience}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full px-3 py-2 border ${
                      errors.experience ? 'border-red-300' : 'border-gray-300'
                    } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                  />
                  {errors.experience && (
                    <p className="mt-1 text-sm text-red-600">{errors.experience}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="coins" className="block text-sm font-medium text-gray-700">
                    Moedas *
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-yellow-500">💰</span>
                    </div>
                    <input
                      type="number"
                      id="coins"
                      name="coins"
                      min="0"
                      value={formData.coins}
                      onChange={handleInputChange}
                      className={`block w-full pl-10 pr-3 py-2 border ${
                        errors.coins ? 'border-red-300' : 'border-gray-300'
                      } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                    />
                  </div>
                  {errors.coins && (
                    <p className="mt-1 text-sm text-red-600">{errors.coins}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="gems" className="block text-sm font-medium text-gray-700">
                    Gemas *
                  </label>
                  <div className="mt-1 relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-blue-500">💎</span>
                    </div>
                    <input
                      type="number"
                      id="gems"
                      name="gems"
                      min="0"
                      value={formData.gems}
                      onChange={handleInputChange}
                      className={`block w-full pl-10 pr-3 py-2 border ${
                        errors.gems ? 'border-red-300' : 'border-gray-300'
                      } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                    />
                  </div>
                  {errors.gems && (
                    <p className="mt-1 text-sm text-red-600">{errors.gems}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Informações do Personagem */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 flex items-center">
                  <Star className="h-5 w-5 mr-2 text-purple-600" />
                  Personagem
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Configure o personagem inicial do jogador
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label htmlFor="character_name" className="block text-sm font-medium text-gray-700">
                    Nome do Personagem *
                  </label>
                  <input
                    type="text"
                    id="character_name"
                    name="character_name"
                    value={formData.character_name}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full px-3 py-2 border ${
                      errors.character_name ? 'border-red-300' : 'border-gray-300'
                    } rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                    placeholder="Nome do ninja"
                  />
                  {errors.character_name && (
                    <p className="mt-1 text-sm text-red-600">{errors.character_name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="character_village" className="block text-sm font-medium text-gray-700">
                    Aldeia *
                  </label>
                  <select
                    id="character_village"
                    name="character_village"
                    value={formData.character_village}
                    onChange={handleInputChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    {villages.map((village) => (
                      <option key={village.value} value={village.value}>
                        {village.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="character_clan" className="block text-sm font-medium text-gray-700">
                    Clã
                  </label>
                  <select
                    id="character_clan"
                    name="character_clan"
                    value={formData.character_clan}
                    onChange={handleInputChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Selecione um clã</option>
                    {clans.map((clan) => (
                      <option key={clan} value={clan}>
                        {clan}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Botões de ação */}
            <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
              <Link
                href="/admin/players"
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="animate-spin h-4 w-4 mr-2" />
                    Criando...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Criar Jogador
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}