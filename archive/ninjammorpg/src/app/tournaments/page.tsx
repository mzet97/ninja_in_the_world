'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Trophy, Users, Clock, Award, TrendingUp, Play, Eye, Crown, Medal } from 'lucide-react'
import { toast } from 'sonner'

interface Tournament {
  id: string
  nome: string
  descricao: string
  tipo: 'elimination' | 'round_robin' | 'swiss'
  status: 'registration' | 'ongoing' | 'completed'
  premiacao: {
    primeiro: number
    segundo: number
    terceiro: number
  }
  requisitos: {
    nivel_minimo: number
    nivel_maximo: number
    vilarejo?: string
  }
  inscricoes_inicio: string
  inscricoes_fim: string
  torneio_inicio: string
  participantes_max: number
  participantes_atual: number
  rodadas: number
  rodada_atual: number
}

interface TournamentParticipant {
  id: string
  personagem_id: string
  nome_personagem: string
  vilarejo: string
  nivel: number
  vitorias: number
  derrotas: number
  empates: number
  pontuacao: number
  colocacao: number
}

interface TournamentBracket {
  rodada: number
  partidas: TournamentMatch[]
}

interface TournamentMatch {
  id: string
  participante1: TournamentParticipant | null
  participante2: TournamentParticipant | null
  vencedor: TournamentParticipant | null
  rodada: number
  status: 'pending' | 'ongoing' | 'completed'
  resultado?: {
    tipo: 'victory' | 'defeat' | 'draw'
    detalhes: string
  }
}

export default function TournamentsPage() {
  const router = useRouter()
  const { user, character } = useAuthStore()
  const [tournaments, setTournaments] = useState<Tournament[]>([])
  const [activeTournament, setActiveTournament] = useState<Tournament | null>(null)
  const [participants, setParticipants] = useState<TournamentParticipant[]>([])
  const [brackets, setBrackets] = useState<TournamentBracket[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'available' | 'active' | 'history'>('available')

  useEffect(() => {
    if (!user || !character) {
      router.push('/login')
      return
    }

    fetchTournaments()
  }, [user, character, router])

  const fetchTournaments = async () => {
    try {
      setIsLoading(true)
      
      // Fetch available tournaments
      const response = await fetch('/api/tournaments')
      const data = await response.json()
      
      if (response.ok) {
        setTournaments(data.tournaments)
        
        // Check if user has active tournament
        const active = data.tournaments.find((t: Tournament) => t.status === 'ongoing')
        if (active) {
          setActiveTournament(active)
          fetchTournamentDetails(active.id)
        }
      }

    } catch (error) {
      console.error('Error fetching tournaments:', error)
      toast.error('Failed to load tournaments')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchTournamentDetails = async (tournamentId: string) => {
    try {
      // Fetch participants
      const participantsResponse = await fetch(`/api/tournaments/${tournamentId}/participants`)
      const participantsData = await participantsResponse.json()
      
      if (participantsResponse.ok) {
        setParticipants(participantsData.participants)
      }

      // Fetch brackets
      const bracketsResponse = await fetch(`/api/tournaments/${tournamentId}/brackets`)
      const bracketsData = await bracketsResponse.json()
      
      if (bracketsResponse.ok) {
        setBrackets(bracketsData.brackets)
      }

    } catch (error) {
      console.error('Error fetching tournament details:', error)
    }
  }

  const joinTournament = async (tournamentId: string) => {
    try {
      const response = await fetch(`/api/tournaments/${tournamentId}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to join tournament')
        return
      }

      toast.success(result.message)
      fetchTournaments() // Refresh tournaments list

    } catch (error) {
      console.error('Error joining tournament:', error)
      toast.error('Failed to join tournament')
    }
  }

  const startMatch = async (matchId: string) => {
    try {
      const response = await fetch(`/api/tournaments/match/${matchId}/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to start match')
        return
      }

      toast.success('Match started!')
      router.push(`/combat?tournament_match=${matchId}`)

    } catch (error) {
      console.error('Error starting match:', error)
      toast.error('Failed to start match')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'registration': return 'text-green-400 bg-green-900'
      case 'ongoing': return 'text-yellow-400 bg-yellow-900'
      case 'completed': return 'text-gray-400 bg-gray-900'
      default: return 'text-gray-400'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'registration': return 'Registration Open'
      case 'ongoing': return 'In Progress'
      case 'completed': return 'Completed'
      default: return status
    }
  }

  if (!user || !character) {
    return null
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading tournaments...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-purple-900 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <Trophy className="w-10 h-10 text-yellow-400" />
            Torneios Ninja
          </h1>
          <p className="text-gray-300">Prove seu valor nos campos de batalha</p>
        </div>

        {/* Tournament Tabs */}
        <div className="flex justify-center mb-8">
          <div className="flex bg-slate-800 rounded-lg p-1">
            {[
              { key: 'available', label: 'Disponíveis' },
              { key: 'active', label: 'Ativos' },
              { key: 'history', label: 'Histórico' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-6 py-2 rounded-md transition-colors ${
                  activeTab === tab.key
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Tournament View */}
        {activeTournament && activeTab === 'active' && (
          <div className="mb-8">
            <Card className="bg-slate-800 border-purple-500">
              <CardHeader>
                <CardTitle className="text-white flex items-center justify-between">
                  <span>{activeTournament.nome}</span>
                  <span className={`px-3 py-1 rounded-full text-sm ${getStatusColor(activeTournament.status)}`}>
                    {getStatusText(activeTournament.status)}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Tournament Info */}
                  <div>
                    <h3 className="text-white text-lg font-semibold mb-4">Informações</h3>
                    <div className="space-y-2 text-gray-300">
                      <p><strong>Rodada Atual:</strong> {activeTournament.rodada_atual}/{activeTournament.rodadas}</p>
                      <p><strong>Participantes:</strong> {activeTournament.participantes_atual}/{activeTournament.participantes_max}</p>
                      <p><strong>Tipo:</strong> {activeTournament.tipo}</p>
                    </div>

                    <h4 className="text-white text-md font-semibold mt-4 mb-2">Premiação</h4>
                    <div className="space-y-1 text-gray-300">
                      <p><Crown className="w-4 h-4 inline mr-2 text-yellow-400" />1º Lugar: {activeTournament.premiacao.primeiro} moedas</p>
                      <p><Medal className="w-4 h-4 inline mr-2 text-gray-400" />2º Lugar: {activeTournament.premiacao.segundo} moedas</p>
                      <p><Medal className="w-4 h-4 inline mr-2 text-orange-400" />3º Lugar: {activeTournament.premiacao.terceiro} moedas</p>
                    </div>
                  </div>

                  {/* Current Standings */}
                  <div>
                    <h3 className="text-white text-lg font-semibold mb-4">Classificação</h3>
                    <div className="space-y-2">
                      {participants.slice(0, 5).map((participant, index) => (
                        <div key={participant.id} className="flex items-center justify-between p-2 bg-slate-700 rounded">
                          <div className="flex items-center gap-3">
                            <span className="text-white font-bold">#{participant.colocacao}</span>
                            <div>
                              <p className="text-white font-medium">{participant.nome_personagem}</p>
                              <p className="text-gray-400 text-sm">{participant.vilarejo}</p>
                            </div>
                          </div>
                          <div className="text-right text-sm text-gray-300">
                            <p>{participant.vitorias}V {participant.derrotas}D</p>
                            <p>{participant.pontuacao} pts</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tournament Bracket */}
                {brackets.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-white text-lg font-semibold mb-4">Chaveamento</h3>
                    <div className="overflow-x-auto">
                      <div className="flex gap-8 min-w-max">
                        {brackets.map((bracket, roundIndex) => (
                          <div key={roundIndex} className="min-w-[300px]">
                            <h4 className="text-white text-center mb-4">Rodada {bracket.rodada}</h4>
                            <div className="space-y-4">
                              {bracket.partidas.map((match) => (
                                <Card key={match.id} className="bg-slate-700 border-slate-600">
                                  <CardContent className="p-4">
                                    <div className="space-y-2">
                                      <div className={`flex justify-between items-center p-2 rounded ${
                                        match.vencedor?.id === match.participante1?.id ? 'bg-green-900/30' : ''
                                      }`}>
                                        <span className="text-white">{match.participante1?.nome_personagem || 'TBD'}</span>
                                        {match.vencedor?.id === match.participante1?.id && <Crown className="w-4 h-4 text-yellow-400" />}
                                      </div>
                                      <div className="text-center text-gray-400 text-sm">VS</div>
                                      <div className={`flex justify-between items-center p-2 rounded ${
                                        match.vencedor?.id === match.participante2?.id ? 'bg-green-900/30' : ''
                                      }`}>
                                        <span className="text-white">{match.participante2?.nome_personagem || 'TBD'}</span>
                                        {match.vencedor?.id === match.participante2?.id && <Crown className="w-4 h-4 text-yellow-400" />}
                                      </div>
                                    </div>
                                    {match.status === 'pending' && match.participante1 && match.participante2 && (
                                      <Button
                                        onClick={() => startMatch(match.id)}
                                        className="w-full mt-3 bg-green-600 hover:bg-green-700"
                                        size="sm"
                                      >
                                        <Play className="w-4 h-4 mr-2" />
                                        Iniciar Partida
                                      </Button>
                                    )}
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tournaments List */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tournaments
            .filter(tournament => {
              if (activeTab === 'available') return tournament.status === 'registration'
              if (activeTab === 'active') return tournament.status === 'ongoing'
              if (activeTab === 'history') return tournament.status === 'completed'
              return false
            })
            .map((tournament) => (
              <Card key={tournament.id} className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center justify-between">
                    <span>{tournament.nome}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(tournament.status)}`}>
                      {getStatusText(tournament.status)}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 mb-4">{tournament.descricao}</p>
                  
                  <div className="space-y-2 text-sm text-gray-300 mb-4">
                    <div className="flex justify-between">
                      <span>Participants:</span>
                      <span>{tournament.participantes_atual}/{tournament.participantes_max}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Type:</span>
                      <span className="capitalize">{tournament.tipo.replace('_', ' ')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Min Level:</span>
                      <span>{tournament.requisitos.nivel_minimo}</span>
                    </div>
                    {tournament.requisitos.vilarejo && (
                      <div className="flex justify-between">
                        <span>Village:</span>
                        <span className="capitalize">{tournament.requisitos.vilarejo}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {activeTab === 'available' && (
                      <Button
                        onClick={() => joinTournament(tournament.id)}
                        className="flex-1 bg-purple-600 hover:bg-purple-700"
                        disabled={tournament.participantes_atual >= tournament.participantes_max}
                      >
                        <Users className="w-4 h-4 mr-2" />
                        Join Tournament
                      </Button>
                    )}
                    <Button
                      onClick={() => router.push(`/tournaments/${tournament.id}`)}
                      variant="outline"
                      className="flex-1 border-purple-500 text-purple-400 hover:bg-purple-500 hover:text-white"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>

        {tournaments.filter(tournament => {
          if (activeTab === 'available') return tournament.status === 'registration'
          if (activeTab === 'active') return tournament.status === 'ongoing'
          if (activeTab === 'history') return tournament.status === 'completed'
          return false
        }).length === 0 && (
          <div className="text-center py-12">
            <Trophy className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">
              {activeTab === 'available' && 'No tournaments available for registration'}
              {activeTab === 'active' && 'No active tournaments'}
              {activeTab === 'history' && 'No tournament history'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}