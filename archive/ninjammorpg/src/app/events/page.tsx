'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Calendar, Clock, Users, Trophy, Zap, Flame, Mountain, Wind, Droplets, Plus, RefreshCw } from 'lucide-react'

interface GlobalEvent {
  id: string
  nome: string
  descricao: string
  tipo: 'combat' | 'collection' | 'exploration' | 'diplomatic'
  nivel_minimo: number
  data_inicio: string
  data_fim: string
  recompensas: any
  status: 'active' | 'ended' | 'upcoming'
}

interface EventParticipation {
  id: string
  evento_id: string
  pontos: number
  status: 'participating' | 'completed' | 'disqualified'
}

export default function EventsPage() {
  const [events, setEvents] = useState<GlobalEvent[]>([])
  const [participations, setParticipations] = useState<EventParticipation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    fetchEvents()
  }, [])

  const fetchEvents = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/events')
      if (!response.ok) throw new Error('Failed to fetch events')
      
      const data = await response.json()
      setEvents(data.events)
      setParticipations(data.participations)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events')
    } finally {
      setLoading(false)
    }
  }

  const handleEventAction = async (eventId: string, action: 'join' | 'leave') => {
    try {
      setActionLoading(`${action}-${eventId}`)
      
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, action })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Action failed')
      }

      const result = await response.json()
      
      // Refresh events
      await fetchEvents()
      
      setError(null)
      alert(result.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setActionLoading(null)
    }
  }

  const getEventIcon = (tipo: string) => {
    const icons = {
      combat: Trophy,
      collection: Mountain,
      exploration: Wind,
      diplomatic: Users
    }
    return icons[tipo as keyof typeof icons] || Calendar
  }

  const getEventColor = (tipo: string) => {
    const colors = {
      combat: 'text-red-600 bg-red-100',
      collection: 'text-green-600 bg-green-100',
      exploration: 'text-blue-600 bg-blue-100',
      diplomatic: 'text-purple-600 bg-purple-100'
    }
    return colors[tipo as keyof typeof colors] || 'text-gray-600 bg-gray-100'
  }

  const getTimeRemaining = (endTime: string) => {
    const end = new Date(endTime)
    const now = new Date()
    const diff = end.getTime() - now.getTime()
    
    if (diff <= 0) return 'Ended'
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
    
    if (days > 0) return `${days}d ${hours}h`
    return `${hours}h`
  }

  const isParticipating = (eventId: string) => {
    return participations.some(p => p.evento_id === eventId)
  }

  const getParticipation = (eventId: string) => {
    return participations.find(p => p.evento_id === eventId)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Global Events</CardTitle>
            <CardDescription>Loading events...</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-4">
              {[1,2,3].map(i => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold">Global Events</CardTitle>
              <CardDescription>
                Participate in server-wide events and earn rewards
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={fetchEvents}
                variant="outline"
                size="icon"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            {events.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No active events at the moment</p>
              </div>
            ) : (
              events.map((event) => {
                const Icon = getEventIcon(event.tipo)
                const participation = getParticipation(event.id)
                const isParticipating = !!participation
                
                return (
                  <Card key={event.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="text-2xl">{event.tipo === 'combat' ? <Flame /> : 
                             event.tipo === 'collection' ? <Mountain /> :
                             event.tipo === 'exploration' ? <Wind /> : <Users />}</div>
                          <div>
                            <CardTitle className="text-lg">{event.nome}</CardTitle>
                            <CardDescription>{event.descricao}</CardDescription>
                          </div>
                        </div>
                        <Badge className={getEventColor(event.tipo)}>
                          <Icon className="w-3 h-3 mr-1" />
                          {event.tipo.charAt(0).toUpperCase() + event.tipo.slice(1)}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{event.nivel_minimo}</div>
                          <div className="text-sm text-gray-600">Min Level</div>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <Clock className="w-4 h-4 text-orange-500" />
                            <span className="text-lg font-bold text-orange-600">{getTimeRemaining(event.data_fim)}</span>
                          </div>
                          <div className="text-sm text-gray-600">Time Left</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">
                            {participation ? participation.pontos : 0}
                          </div>
                          <div className="text-sm text-gray-600">Your Points</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between mb-4">
                        <div className="text-sm text-gray-600">
                          Started: {new Date(event.data_inicio).toLocaleDateString()}
                        </div>
                        <div className="text-sm text-gray-600">
                          Ends: {new Date(event.data_fim).toLocaleDateString()}
                        </div>
                      </div>

                      <div className="flex justify-center">
                        {isParticipating ? (
                          <Button
                            onClick={() => handleEventAction(event.id, 'leave')}
                            disabled={actionLoading === `leave-${event.id}`}
                            variant="outline"
                            className="text-red-600"
                          >
                            Leave Event
                          </Button>
                        ) : (
                          <Button
                            onClick={() => handleEventAction(event.id, 'join')}
                            disabled={actionLoading === `join-${event.id}`}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Join Event
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Event Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Event Statistics</CardTitle>
          <CardDescription>
            Your participation in global events
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{participations.length}</div>
              <div className="text-sm text-blue-700">Events Joined</div>
            </div>
            
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {participations.reduce((sum, p) => sum + p.pontos, 0)}
              </div>
              <div className="text-sm text-green-700">Total Points</div>
            </div>
            
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {participations.filter(p => p.status === 'completed').length}
              </div>
              <div className="text-sm text-purple-700">Completed</div>
            </div>
            
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">
                {participations.filter(p => p.status === 'participating').length}
              </div>
              <div className="text-sm text-orange-700">Active</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}