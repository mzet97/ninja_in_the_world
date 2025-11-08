'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { 
  Eye, 
  Shield, 
  Users, 
  Target, 
  Clock, 
  Coins, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Play,
  Plus,
  EyeOff,
  Zap,
  UserX
} from 'lucide-react'
import { toast } from 'sonner'

interface EspionageAgent {
  id: string
  codinome: string
  nivel: number
  experiencia: number
  especialidade: string
  status: string
  taxa_sucesso: number
  missoes_bem_sucedidas: number
  missoes_falhadas: number
  ultima_missao?: string
}

interface EspionageOperation {
  id: string
  tipo: string
  nivel_risco: string
  status: string
  objetivo: string
  chance_sucesso: number
  chance_descoberta: number
  tempo_execucao_horas: number
  custo_ouro: number
  alvo_dominio?: {
    id: string
    nome: string
    lider: {
      id: string
      nome: string
    }
  }
  alvo_personagem?: {
    id: string
    nome: string
    nivel: number
    vila: {
      id: string
      nome: string
    }
  }
  iniciada_em?: string
  concluida_em?: string
}

interface DiplomaticInfraction {
  id: string
  agressor_dominio: {
    nome: string
  }
  vitima_dominio: {
    nome: string
  }
  tipo_infracao: string
  descricao: string
  penalidade_aplicada: string
  foi_perdoado: boolean
  data_ocorrencia: string
}

const operationTypeIcons = {
  infiltracao: Eye,
  sabotagem: Zap,
  contrainteligencia: Shield,
  diplomacia_sombria: Users
}

const riskLevelColors = {
  baixo: 'bg-green-500 text-white',
  medio: 'bg-yellow-500 text-white',
  alto: 'bg-orange-500 text-white',
  extremo: 'bg-red-500 text-white'
}

const statusColors = {
  planejamento: 'bg-blue-500 text-white',
  em_execucao: 'bg-yellow-500 text-white',
  sucesso: 'bg-green-500 text-white',
  falha: 'bg-red-500 text-white',
  descoberta: 'bg-purple-500 text-white'
}

export default function EspionagePage() {
  const router = useRouter()
  const { user, character } = useAuthStore()
  const [agents, setAgents] = useState<EspionageAgent[]>([])
  const [operations, setOperations] = useState<EspionageOperation[]>([])
  const [infractions, setInfractions] = useState<DiplomaticInfraction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showNewMissionForm, setShowNewMissionForm] = useState(false)
  const [selectedAgent, setSelectedAgent] = useState('')
  const [selectedTargetType, setSelectedTargetType] = useState<'domain' | 'character'>('domain')
  const [selectedTarget, setSelectedTarget] = useState('')
  const [missionType, setMissionType] = useState('')
  const [riskLevel, setRiskLevel] = useState('')
  const [objective, setObjective] = useState('')
  const [showMissionActions, setShowMissionActions] = useState<string | null>(null)
  const [selectedAction, setSelectedAction] = useState('')
  const [actionIntensity, setActionIntensity] = useState('')
  const [actionDisguise, setActionDisguise] = useState(false)

  useEffect(() => {
    if (!user || !character) {
      router.push('/login')
      return
    }

    fetchEspionageData()
  }, [user, character, router])

  const fetchEspionageData = async () => {
    try {
      setIsLoading(true)
      
      const response = await fetch('/api/espionage')
      const data = await response.json()
      
      if (response.ok) {
        setAgents(data.agents)
        setOperations(data.operations)
        setInfractions(data.infractions)
      } else {
        toast.error(data.error || 'Failed to load espionage data')
      }

    } catch (error) {
      console.error('Error fetching espionage data:', error)
      toast.error('Failed to load espionage data')
    } finally {
      setIsLoading(false)
    }
  }

  const createAgent = async () => {
    try {
      const codinome = prompt('Enter codename for new agent:')
      if (!codinome || codinome.length < 3) {
        toast.error('Codename must be at least 3 characters')
        return
      }

      const response = await fetch('/api/espionage/agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ codinome })
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to create agent')
        return
      }

      toast.success(result.message)
      fetchEspionageData()

    } catch (error) {
      console.error('Error creating agent:', error)
      toast.error('Failed to create agent')
    }
  }

  const startMission = async () => {
    if (!selectedAgent || !missionType || !riskLevel || !objective) {
      toast.error('Please fill all required fields')
      return
    }

    if (!selectedTarget) {
      toast.error('Please select a target')
      return
    }

    try {
      const missionData = {
        agente_id: selectedAgent,
        tipo: missionType,
        nivel_risco: riskLevel,
        objetivo: objective,
        ...(selectedTargetType === 'domain' 
          ? { alvo_dominio_id: selectedTarget }
          : { alvo_personagem_id: selectedTarget }
        )
      }

      const response = await fetch('/api/espionage/start-mission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(missionData)
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to start mission')
        return
      }

      toast.success(result.message)
      setShowNewMissionForm(false)
      resetMissionForm()
      fetchEspionageData()

    } catch (error) {
      console.error('Error starting mission:', error)
      toast.error('Failed to start mission')
    }
  }

  const executeAction = async (missionId: string) => {
    if (!selectedAction || !actionIntensity) {
      toast.error('Please select action and intensity')
      return
    }

    try {
      const actionData = {
        missao_id: missionId,
        tipo_acao: selectedAction,
        intensidade: actionIntensity,
        disfarce: actionDisguise
      }

      const response = await fetch('/api/espionage/execute-action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(actionData)
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to execute action')
        return
      }

      toast.success(result.message)
      setShowMissionActions(null)
      resetActionForm()
      fetchEspionageData()

    } catch (error) {
      console.error('Error executing action:', error)
      toast.error('Failed to execute action')
    }
  }

  const viewMissionResult = async (missionId: string) => {
    try {
      const response = await fetch(`/api/espionage/mission-result/${missionId}`)
      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to load mission result')
        return
      }

      // Display mission result in a detailed view
      // This could be expanded to show a modal with full details
      toast.success(`Mission ${result.missao.status}: ${result.missao.resultado}`)

    } catch (error) {
      console.error('Error viewing mission result:', error)
      toast.error('Failed to load mission result')
    }
  }

  const resetMissionForm = () => {
    setSelectedAgent('')
    setSelectedTargetType('domain')
    setSelectedTarget('')
    setMissionType('')
    setRiskLevel('')
    setObjective('')
  }

  const resetActionForm = () => {
    setSelectedAction('')
    setActionIntensity('')
    setActionDisguise(false)
  }

  if (!user || !character) {
    return null
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading espionage center...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-purple-900 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Espionage Center</h1>
          <p className="text-gray-300">Master the shadows and manipulate the world from behind the scenes</p>
        </div>

        {/* Agents Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-white">Secret Agents</h2>
            <Button onClick={createAgent} className="bg-purple-600 hover:bg-purple-700">
              <Plus className="w-4 h-4 mr-2" />
              Recruit Agent
            </Button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents.map((agent) => (
              <Card key={agent.id} className="bg-gray-800 border-gray-700">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-white">{agent.codinome}</CardTitle>
                    <Badge className={statusColors[agent.status as keyof typeof statusColors] || 'bg-gray-500'}>
                      {agent.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">Level</span>
                      <span className="text-white font-semibold">{agent.nivel}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">Specialty</span>
                      <span className="text-white">{agent.especialidade}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">Success Rate</span>
                      <span className="text-green-400">{agent.taxa_sucesso.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-300">Missions</span>
                      <span className="text-white">
                        {agent.missoes_bem_sucedidas}/{agent.missoes_falhadas + agent.missoes_bem_sucedidas}
                      </span>
                    </div>
                    {agent.ultima_missao && (
                      <div className="text-xs text-gray-400">
                        Last mission: {new Date(agent.ultima_missao).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* New Mission Form */}
        {showNewMissionForm && (
          <div className="mb-8">
            <Card className="bg-gray-800 border-purple-500">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  New Espionage Mission
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Agent</label>
                    <select
                      value={selectedAgent}
                      onChange={(e) => setSelectedAgent(e.target.value)}
                      className="w-full bg-gray-700 text-white border border-gray-600 rounded px-3 py-2"
                    >
                      <option value="">Select Agent</option>
                      {agents.map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.codinome} (Level {agent.nivel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Mission Type</label>
                    <select
                      value={missionType}
                      onChange={(e) => setMissionType(e.target.value)}
                      className="w-full bg-gray-700 text-white border border-gray-600 rounded px-3 py-2"
                    >
                      <option value="">Select Type</option>
                      <option value="infiltracao">Infiltration</option>
                      <option value="sabotagem">Sabotage</option>
                      <option value="contrainteligencia">Counter-Intelligence</option>
                      <option value="diplomacia_sombria">Shadow Diplomacy</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Risk Level</label>
                    <select
                      value={riskLevel}
                      onChange={(e) => setRiskLevel(e.target.value)}
                      className="w-full bg-gray-700 text-white border border-gray-600 rounded px-3 py-2"
                    >
                      <option value="">Select Risk</option>
                      <option value="baixo">Low Risk</option>
                      <option value="medio">Medium Risk</option>
                      <option value="alto">High Risk</option>
                      <option value="extremo">Extreme Risk</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Target Type</label>
                    <select
                      value={selectedTargetType}
                      onChange={(e) => setSelectedTargetType(e.target.value as 'domain' | 'character')}
                      className="w-full bg-gray-700 text-white border border-gray-600 rounded px-3 py-2"
                    >
                      <option value="domain">Domain</option>
                      <option value="character">Character</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Objective</label>
                    <textarea
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                      className="w-full bg-gray-700 text-white border border-gray-600 rounded px-3 py-2"
                      rows={3}
                      placeholder="Describe the mission objective..."
                    />
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Target</label>
                    <select
                      value={selectedTarget}
                      onChange={(e) => setSelectedTarget(e.target.value)}
                      className="w-full bg-gray-700 text-white border border-gray-600 rounded px-3 py-2"
                    >
                      <option value="">Select Target</option>
                      {/* Mock targets - in real app, these would come from API */}
                      <option value="target1">Target Domain 1</option>
                      <option value="target2">Target Character 1</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-4 mt-6">
                  <Button onClick={startMission} className="bg-purple-600 hover:bg-purple-700">
                    <Play className="w-4 h-4 mr-2" />
                    Start Mission
                  </Button>
                  <Button onClick={() => setShowNewMissionForm(false)} variant="outline" className="border-gray-600 text-white hover:bg-gray-700">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Active Operations */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-white">Active Missions</h2>
            <Button onClick={() => setShowNewMissionForm(true)} className="bg-purple-600 hover:bg-purple-700">
              <Target className="w-4 h-4 mr-2" />
              New Mission
            </Button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {operations.map((operation) => {
              const IconComponent = operationTypeIcons[operation.tipo as keyof typeof operationTypeIcons] || Eye
              return (
                <Card key={operation.id} className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <IconComponent className="w-5 h-5 text-purple-400" />
                        <CardTitle className="text-white text-lg">
                          {operation.tipo.charAt(0).toUpperCase() + operation.tipo.slice(1)}
                        </CardTitle>
                      </div>
                      <Badge className={statusColors[operation.status as keyof typeof statusColors] || 'bg-gray-500'}>
                        {operation.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <p className="text-gray-300 text-sm">Objective</p>
                        <p className="text-white text-sm">{operation.objetivo}</p>
                      </div>

                      <div className="flex justify-between text-sm">
                        <span className="text-gray-300">Risk Level</span>
                        <Badge className={riskLevelColors[operation.nivel_risco as keyof typeof riskLevelColors] || 'bg-gray-500'}>
                          {operation.nivel_risco}
                        </Badge>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-300">Success Chance</span>
                          <span className="text-green-400">{operation.chance_sucesso.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-300">Discovery Chance</span>
                          <span className="text-red-400">{operation.chance_descoberta.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-300">Execution Time</span>
                          <span className="text-white">{operation.tempo_execucao_horas}h</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-300">Cost</span>
                          <span className="text-yellow-400 flex items-center gap-1">
                            <Coins className="w-3 h-3" />
                            {operation.custo_ouro}
                          </span>
                        </div>
                      </div>

                      {operation.alvo_dominio && (
                        <div className="text-sm">
                          <span className="text-gray-300">Target Domain: </span>
                          <span className="text-white">{operation.alvo_dominio.nome}</span>
                        </div>
                      )}

                      {operation.alvo_personagem && (
                        <div className="text-sm">
                          <span className="text-gray-300">Target Character: </span>
                          <span className="text-white">{operation.alvo_personagem.nome}</span>
                        </div>
                      )}

                      {operation.iniciada_em && (
                        <div className="text-xs text-gray-400">
                          Started: {new Date(operation.iniciada_em).toLocaleDateString()}
                        </div>
                      )}

                      {/* Mission Actions */}
                      {operation.status === 'em_execucao' && (
                        <div className="border-t border-gray-600 pt-3 mt-3">
                          {showMissionActions === operation.id ? (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-white text-xs font-medium mb-1">Action Type</label>
                                <select
                                  value={selectedAction}
                                  onChange={(e) => setSelectedAction(e.target.value)}
                                  className="w-full bg-gray-700 text-white border border-gray-600 rounded px-2 py-1 text-xs"
                                >
                                  <option value="">Select Action</option>
                                  <option value="coleta_inteligencia">Intelligence Gathering</option>
                                  <option value="sabotagem">Sabotage</option>
                                  <option value="manipulacao">Manipulation</option>
                                  <option value="extracao">Extraction</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-white text-xs font-medium mb-1">Intensity</label>
                                <select
                                  value={actionIntensity}
                                  onChange={(e) => setActionIntensity(e.target.value)}
                                  className="w-full bg-gray-700 text-white border border-gray-600 rounded px-2 py-1 text-xs"
                                >
                                  <option value="">Select Intensity</option>
                                  <option value="sutil">Subtle</option>
                                  <option value="moderada">Moderate</option>
                                  <option value="agressiva">Aggressive</option>
                                </select>
                              </div>

                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  id={`disguise-${operation.id}`}
                                  checked={actionDisguise}
                                  onChange={(e) => setActionDisguise(e.target.checked)}
                                  className="rounded"
                                />
                                <label htmlFor={`disguise-${operation.id}`} className="text-white text-xs">Use Disguise</label>
                              </div>

                              <div className="flex gap-2">
                                <Button
                                  onClick={() => executeAction(operation.id)}
                                  size="sm"
                                  className="bg-purple-600 hover:bg-purple-700 text-xs"
                                >
                                  Execute Action
                                </Button>
                                <Button
                                  onClick={() => setShowMissionActions(null)}
                                  size="sm"
                                  variant="outline"
                                  className="border-gray-600 text-white hover:bg-gray-700 text-xs"
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <Button
                                onClick={() => setShowMissionActions(operation.id)}
                                size="sm"
                                className="bg-purple-600 hover:bg-purple-700 text-xs"
                              >
                                <Zap className="w-3 h-3 mr-1" />
                                Execute Action
                              </Button>
                              <Button
                                onClick={() => viewMissionResult(operation.id)}
                                size="sm"
                                variant="outline"
                                className="border-gray-600 text-white hover:bg-gray-700 text-xs"
                              >
                                <Eye className="w-3 h-3 mr-1" />
                                View Result
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Diplomatic Infractions */}
        {infractions.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-4">Diplomatic Infractions</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {infractions.map((infraction) => (
                <Card key={infraction.id} className="bg-gray-800 border-red-500">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-400" />
                      <CardTitle className="text-white">Diplomatic Incident</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="text-sm">
                        <span className="text-gray-300">Aggressor: </span>
                        <span className="text-white">{infraction.agressor_dominio.nome}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-300">Victim: </span>
                        <span className="text-white">{infraction.vitima_dominio.nome}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-300">Type: </span>
                        <span className="text-white">{infraction.tipo_infracao}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-300">Penalty: </span>
                        <span className="text-yellow-400">{infraction.penalidade_aplicada}</span>
                      </div>
                      {infraction.foi_perdoado && (
                        <Badge className="bg-green-500 text-white text-xs">Forgiven</Badge>
                      )}
                      <div className="text-xs text-gray-400">
                        Date: {new Date(infraction.data_ocorrencia).toLocaleDateString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}