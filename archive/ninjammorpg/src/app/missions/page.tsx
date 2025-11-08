'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Sword, Package, Compass, Users, Clock, TrendingUp, Coins, Play, CheckCircle, XCircle } from 'lucide-react'
import { toast } from 'sonner'

interface Mission {
  id: string
  titulo: string
  descricao: string
  tipo: 'combat' | 'delivery' | 'exploration' | 'diplomacy'
  dificuldade: 'easy' | 'medium' | 'hard' | 'legendary'
  recompensa_experiencia: number
  recompensa_moedas: number
  recompensa_items: any[]
  requisitos_nivel: number
  requisitos_vila: string | null
  localizacao: string
  duracao_estimada: number
  ramificacoes: string[]
  status: 'available' | 'active' | 'completed' | 'failed'
}

interface ActiveMission {
  id: string
  missao: Mission
  progresso: number
  status: 'active' | 'completed' | 'failed'
  data_inicio: string
  data_limite: string | null
  objetivo_atual: string
  escolha_ramificacao: string | null
}

const difficultyColors = {
  easy: 'text-green-400 bg-green-900',
  medium: 'text-yellow-400 bg-yellow-900',
  hard: 'text-orange-400 bg-orange-900',
  legendary: 'text-purple-400 bg-purple-900'
}

const typeIcons = {
  combat: Sword,
  delivery: Package,
  exploration: Compass,
  diplomacy: Users
}

export default function MissionsPage() {
  const router = useRouter()
  const { user, character } = useAuthStore()
  const [availableMissions, setAvailableMissions] = useState<Mission[]>([])
  const [activeMission, setActiveMission] = useState<ActiveMission | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!user || !character) {
      router.push('/login')
      return
    }

    fetchMissions()
  }, [user, character, router])

  const fetchMissions = async () => {
    try {
      setIsLoading(true)
      
      // Fetch available missions
      const availableResponse = await fetch('/api/missions/available')
      const availableData = await availableResponse.json()
      
      if (availableResponse.ok) {
        setAvailableMissions(availableData.missions)
      }

      // Fetch active mission
      const activeResponse = await fetch('/api/missions/active')
      const activeData = await activeResponse.json()
      
      if (activeResponse.ok && activeData.mission) {
        setActiveMission(activeData.mission)
      }

    } catch (error) {
      console.error('Error fetching missions:', error)
      toast.error('Failed to load missions')
    } finally {
      setIsLoading(false)
    }
  }

  const startMission = async (missionId: string, choice?: string) => {
    try {
      const response = await fetch('/api/missions/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ missionId, choice })
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to start mission')
        return
      }

      toast.success(result.message)
      fetchMissions() // Refresh missions list

    } catch (error) {
      console.error('Error starting mission:', error)
      toast.error('Failed to start mission')
    }
  }

  const completeMission = async (missionInstanceId: string) => {
    try {
      const response = await fetch('/api/missions/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ missionInstanceId })
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to complete mission')
        return
      }

      toast.success(result.message)
      fetchMissions() // Refresh missions list

    } catch (error) {
      console.error('Error completing mission:', error)
      toast.error('Failed to complete mission')
    }
  }

  if (!user || !character) {
    return null
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading missions...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-purple-900 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Missions</h1>
          <p className="text-gray-300">Embark on epic adventures</p>
        </div>

        {/* Active Mission */}
        {activeMission && (
          <div className="mb-8">
            <Card className="bg-gray-800 border-yellow-500">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Play className="w-5 h-5 text-yellow-400" />
                  Active Mission
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-white text-lg font-semibold mb-2">{activeMission.missao.titulo}</h3>
                    <p className="text-gray-300 mb-4">{activeMission.objetivo_atual}</p>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-300 mb-4">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>Started: {new Date(activeMission.data_inicio).toLocaleDateString()}</span>
                      </div>
                      {activeMission.data_limite && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>Deadline: {new Date(activeMission.data_limite).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>

                    {activeMission.escolha_ramificacao && (
                      <div className="text-sm text-purple-300 mb-4">
                        <span className="font-semibold">Branch Choice:</span> {activeMission.escolha_ramificacao}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="mb-4">
                      <div className="flex justify-between text-sm text-gray-300 mb-1">
                        <span>Progress</span>
                        <span>{activeMission.progresso}%</span>
                      </div>
                      <Progress value={activeMission.progresso} className="h-2" />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={() => completeMission(activeMission.id)}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Complete
                      </Button>
                      <Button
                        onClick={() => {/* TODO: Add abandon mission */}}
                        variant="outline"
                        className="flex-1 border-red-600 text-red-400 hover:bg-red-900"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Abandon
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Available Missions */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {availableMissions.map((mission) => {
            const TypeIcon = typeIcons[mission.tipo]
            const difficultyColor = difficultyColors[mission.dificuldade]
            
            return (
              <Card key={mission.id} className="bg-gray-800 border-purple-500">
                <CardHeader>
                  <div className="flex justify-between items-start mb-2">
                    <TypeIcon className="w-6 h-6 text-purple-400" />
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${difficultyColor}`}>
                      {mission.dificuldade.toUpperCase()}
                    </span>
                  </div>
                  <CardTitle className="text-white text-lg">{mission.titulo}</CardTitle>
                  <p className="text-gray-300 text-sm">{mission.localizacao}</p>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 text-sm mb-4">{mission.descricao}</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-300">
                      <TrendingUp className="w-4 h-4 text-green-400" />
                      <span>Level {mission.requisitos_nivel}+ required</span>
                    </div>
                    {mission.duracao_estimada > 0 && (
                      <div className="flex items-center gap-2 text-sm text-gray-300">
                        <Clock className="w-4 h-4 text-blue-400" />
                        <span>{mission.duracao_estimada} hours</span>
                      </div>
                    )}
                  </div>

                  {/* Rewards */}
                  <div className="mb-4 p-3 bg-gray-700 rounded">
                    <h4 className="text-white text-sm font-semibold mb-2">Rewards</h4>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between text-gray-300">
                        <span>Experience:</span>
                        <span className="text-green-400">+{mission.recompensa_experiencia}</span>
                      </div>
                      <div className="flex justify-between text-gray-300">
                        <span>Coins:</span>
                        <span className="text-yellow-400">+{mission.recompensa_moedas}</span>
                      </div>
                    </div>
                  </div>

                  {/* Branching Choices */}
                  {mission.ramificacoes && mission.ramificacoes.length > 0 && (
                    <div className="mb-4">
                      <h4 className="text-white text-sm font-semibold mb-2">Story Branches</h4>
                      <div className="space-y-1">
                        {mission.ramificacoes.map((branch, index) => (
                          <div key={index} className="text-xs text-purple-300 bg-purple-900 p-2 rounded">
                            {branch}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Start Button */}
                  <Button
                    onClick={() => startMission(mission.id)}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                    disabled={activeMission !== null}
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Start Mission
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {availableMissions.length === 0 && !activeMission && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-xl mb-4">No missions available</div>
            <p className="text-gray-500">Complete more training to unlock new missions!</p>
          </div>
        )}
      </div>
    </div>
  )
}