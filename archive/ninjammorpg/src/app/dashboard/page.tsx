'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { useNotifications } from '@/hooks/use-notifications'
import { NotificationsPanel } from '@/components/notifications-panel'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Sword, Shield, Heart, Zap, Coins, MapPin, Users, Trophy, Clock, TrendingUp, LogOut, Settings, Target, ScrollText, Handshake, ShoppingCart, Gavel, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

interface CharacterStats {
  nivel: number
  experiencia: number
  experienciaProximoNivel: number
  vida: number
  vidaMaxima: number
  chakra: number
  chakraMaximo: number
  atributos: {
    forca: number
    agilidade: number
    vitalidade: number
    inteligencia: number
    chakra: number
  }
  moedas: number
  vilarejo: string
  titulo?: string
}

interface QuickAction {
  id: string
  name: string
  icon: React.ReactNode
  href: string
  color: string
}

export default function DashboardPage() {
  const router = useRouter()
  const { user, character, logout } = useAuthStore()
  const { isConnected } = useNotifications()
  const [characterStats, setCharacterStats] = useState<CharacterStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Mock data - will be replaced with real API calls
  useEffect(() => {
    if (!user || !character) {
      router.push('/login')
      return
    }

    // Simulate loading character data
    setTimeout(() => {
      setCharacterStats({
        nivel: character.nivel || 1,
        experiencia: character.experiencia || 150,
        experienciaProximoNivel: 300,
        vida: character.vida || 100,
        vidaMaxima: character.vida_maxima || 100,
        chakra: character.chakra || 50,
        chakraMaximo: character.chakra_maximo || 50,
        atributos: {
          forca: character.forca || 10,
          agilidade: character.agilidade || 12,
          vitalidade: character.vitalidade || 8,
          inteligencia: character.inteligencia || 9,
          chakra: character.chakra_attr || 11
        },
        moedas: character.moedas || 1000,
        vilarejo: character.vilarejo || 'fogo',
        titulo: character.titulo || 'Genin'
      })
      setIsLoading(false)
    }, 1000)
  }, [user, character, router])

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' })
      const requestId = res.headers.get('x-request-id') || undefined
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        const message = data?.title || data?.detail || 'Erro ao sair'
        toast.error(`${message}${requestId ? ` (ID: ${requestId})` : ''}`)
        return
      }
      logout()
      toast.success(`Até logo, ninja!${requestId ? ` (ID: ${requestId})` : ''}`)
      router.push('/login')
    } catch (err) {
      console.error('Erro no logout:', err)
      toast.error('Erro interno ao sair')
    }
  }

  const quickActions: QuickAction[] = [
    {
      id: 'missions',
      name: 'Missões',
      icon: <Target className="w-5 h-5" />,
      href: '/missions',
      color: 'bg-green-600 hover:bg-green-700'
    },
    {
      id: 'combat',
      name: 'Combate',
      icon: <Sword className="w-5 h-5" />,
      href: '/combat',
      color: 'bg-red-600 hover:bg-red-700'
    },
    {
      id: 'jutsu',
      name: 'Jutsu',
      icon: <Zap className="w-5 h-5" />,
      href: '/jutsu',
      color: 'bg-blue-600 hover:bg-blue-700'
    },
    {
      id: 'diplomacy',
      name: 'Diplomacia',
      icon: <Handshake className="w-5 h-5" />,
      href: '/diplomacy',
      color: 'bg-purple-600 hover:bg-purple-700'
    },
    {
      id: 'tournaments',
      name: 'Torneios',
      icon: <Trophy className="w-5 h-5" />,
      href: '/tournaments',
      color: 'bg-yellow-600 hover:bg-yellow-700'
    },
    {
      id: 'guild',
      name: 'Guilda',
      icon: <Users className="w-5 h-5" />,
      href: '/guild',
      color: 'bg-indigo-600 hover:bg-indigo-700'
    },
    {
      id: 'market',
      name: 'Mercado',
      icon: <Coins className="w-5 h-5" />,
      href: '/marketplace',
      color: 'bg-orange-600 hover:bg-orange-700'
    },
    {
      id: 'auction',
      name: 'Leilão',
      icon: <Sword className="w-5 h-5" />,
      href: '/auction',
      color: 'bg-pink-600 hover:bg-pink-700'
    },
    {
      id: 'transformations',
      name: 'Transformações',
      icon: <Sparkles className="w-5 h-5" />,
      href: '/transformations',
      color: 'bg-pink-600 hover:bg-pink-700'
    }
  ]

  const getVillageColor = (vilarejo: string) => {
    const colors = {
      fogo: 'text-red-400',
      agua: 'text-blue-400',
      terra: 'text-yellow-400',
      ar: 'text-gray-300',
      raio: 'text-purple-400'
    }
    return colors[vilarejo as keyof typeof colors] || 'text-gray-400'
  }

  const getVillageName = (vilarejo: string) => {
    const names = {
      fogo: 'Vilarejo do Fogo',
      agua: 'Vilarejo da Água',
      terra: 'Vilarejo da Terra',
      ar: 'Vilarejo do Ar',
      raio: 'Vilarejo do Raio'
    }
    return names[vilarejo as keyof typeof names] || 'Vilarejo Desconhecido'
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Carregando dados do ninja...</p>
        </div>
      </div>
    )
  }

  if (!characterStats) return null

  const experienciaProgresso = (characterStats.experiencia / characterStats.experienciaProximoNivel) * 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <header className="bg-slate-800/50 border-b border-slate-700 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-white">Ninja MMORPG</h1>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${getVillageColor(characterStats.vilarejo)} bg-slate-700/50`}>
                {getVillageName(characterStats.vilarejo)}
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-yellow-400">
                <Coins className="w-4 h-4" />
                <span className="font-medium">{characterStats.moedas.toLocaleString()}</span>
              </div>
              
              <NotificationsPanel />
              
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-300 hover:text-white"
                onClick={() => router.push('/settings')}
              >
                <Settings className="w-4 h-4" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-300 hover:text-red-400"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Character Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Character Card */}
          <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white text-xl">
                  {character?.nome || 'Ninja'}
                </CardTitle>
                <p className="text-gray-400 text-sm">
                  {characterStats.titulo} - Nível {characterStats.nivel}
                </p>
              </div>
              <div className="text-right">
                <p className="text-purple-400 font-medium">{user?.nome}</p>
                <p className="text-gray-400 text-sm">{user?.email}</p>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Experience Progress */}
              <div>
                <div className="flex justify-between text-sm text-gray-400 mb-1">
                  <span>Experiência</span>
                  <span>{characterStats.experiencia}/{characterStats.experienciaProximoNivel}</span>
                </div>
                <Progress value={experienciaProgresso} className="h-2 bg-slate-700" />
              </div>

              {/* Health and Chakra */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <Heart className="w-5 h-5 text-red-400" />
                  <div className="flex-1">
                    <div className="flex justify-between text-sm text-gray-400 mb-1">
                      <span>Vida</span>
                      <span>{characterStats.vida}/{characterStats.vidaMaxima}</span>
                    </div>
                    <Progress 
                      value={(characterStats.vida / characterStats.vidaMaxima) * 100} 
                      className="h-2 bg-slate-700"
                    />
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-blue-400" />
                  <div className="flex-1">
                    <div className="flex justify-between text-sm text-gray-400 mb-1">
                      <span>Chakra</span>
                      <span>{characterStats.chakra}/{characterStats.chakraMaximo}</span>
                    </div>
                    <Progress 
                      value={(characterStats.chakra / characterStats.chakraMaximo) * 100} 
                      className="h-2 bg-slate-700"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Attributes Card */}
          <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Atributos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(characterStats.atributos).map(([key, value]) => (
                <div key={key} className="flex justify-between items-center">
                  <span className="text-gray-300 capitalize">
                    {key === 'inteligencia' ? 'Inteligência' : key}
                  </span>
                  <span className="text-white font-bold">{value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-white text-xl font-bold mb-4">Ações Rápidas</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Button
              onClick={() => router.push('/missions')}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              <ScrollText className="w-4 h-4 mr-2" />
              Missões
            </Button>
            <Button
              onClick={() => router.push('/combat')}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Sword className="w-4 h-4 mr-2" />
              Combate
            </Button>
            <Button
              onClick={() => router.push('/training')}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Target className="w-4 h-4 mr-2" />
              Treino
            </Button>
            <Button
              onClick={() => router.push('/market')}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Coins className="w-4 h-4 mr-2" />
              Mercado
            </Button>
            <Button
              onClick={() => router.push('/village')}
              className="bg-yellow-600 hover:bg-yellow-700 text-white"
            >
              <MapPin className="w-4 h-4 mr-2" />
              Vilarejo
            </Button>
            <Button
              onClick={() => router.push('/tournaments')}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              <Trophy className="w-4 h-4 mr-2" />
              Torneios
            </Button>
          </div>
        </div>

        {/* Recent Activity */}
        <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white">Atividades Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg">
                <Trophy className="w-5 h-5 text-yellow-400" />
                <div className="flex-1">
                  <p className="text-white font-medium">Missão Completa</p>
                  <p className="text-gray-400 text-sm">Você completou "Proteger a Fronteira" e ganhou 50 XP</p>
                </div>
                <span className="text-gray-500 text-sm">2h atrás</span>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg">
                <Sword className="w-5 h-5 text-red-400" />
                <div className="flex-1">
                  <p className="text-white font-medium">Vitória em Combate</p>
                  <p className="text-gray-400 text-sm">Você derrotou ShadowNinja e ganhou 25 XP</p>
                </div>
                <span className="text-gray-500 text-sm">5h atrás</span>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg">
                <Coins className="w-5 h-5 text-yellow-400" />
                <div className="flex-1">
                  <p className="text-white font-medium">Item Vendido</p>
                  <p className="text-gray-400 text-sm">Kunai de Aço vendido por 150 moedas</p>
                </div>
                <span className="text-gray-500 text-sm">1d atrás</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}